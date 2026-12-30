import type { User } from 'firebase/auth';
import {
  arrayUnion, collection, deleteDoc, doc, getDoc, onSnapshot, runTransaction, serverTimestamp,
  setDoc, writeBatch, type Unsubscribe,
} from 'firebase/firestore';
import { auth, firestore } from '../firebase';
import { PRODUCT_BY_ID, canonicalProductId, toCatalogQuantity } from '../data/products';
import { PRODUCT_CATEGORIES, type PantryItem, type SharedShoppingList, type SharedShoppingProduct, type StoredPlan, type Unit } from '../types/mealPlan';
import { plannedPantryUsage, quantityAfterUsage } from './pantry';
import { localDateKey } from './dates';

export type HouseholdRef = { id: string; name: string; memberCount: number; nickname: string };

export async function getUserHousehold(user: User): Promise<HouseholdRef | undefined> {
  const identity = await getDoc(doc(firestore, 'users', user.uid));
  const householdId = identity.data()?.householdId;
  return typeof householdId === 'string' ? getHousehold(householdId, user) : undefined;
}

export async function getHousehold(id: string, user: User): Promise<HouseholdRef | undefined> {
  if (!/^[A-Za-z0-9]{20}$/.test(id)) return undefined;
  const snapshot = await getDoc(doc(firestore, 'households', id));
  if (!snapshot.exists()) return undefined;
  const data = snapshot.data();
  if (!isRecord(data) || typeof data.name !== 'string' || data.name.length > 60 || !Array.isArray(data.memberUids)
    || data.memberUids.length < 1 || data.memberUids.length > 2 || data.memberUids.some(uid => typeof uid !== 'string')
    || !data.memberUids.includes(user.uid)) return undefined;
  const member = await getDoc(doc(firestore, 'households', id, 'members', user.uid));
  if (!member.exists()) return undefined;
  const memberData = member.data();
  if (memberData.uid !== user.uid || typeof memberData.nickname !== 'string' || memberData.nickname.length < 1 || memberData.nickname.length > 32) return undefined;
  return { id, name: data.name, memberCount: data.memberUids.length, nickname: memberData.nickname };
}

export async function createHousehold(name: string, nickname: string, pantry: PantryItem[]): Promise<HouseholdRef> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in before creating a household.');
  const householdRef = doc(collection(firestore, 'households'));
  const identityRef = doc(firestore, 'users', user.uid);
  if ((await getDoc(identityRef)).exists()) throw new Error('This account is already linked to a household. Reopen that household or use a different account.');
  const cleanName = name.trim().slice(0, 60) || 'Our household';
  const cleanNickname = nickname.trim().slice(0, 32) || 'Me';
  const batch = writeBatch(firestore);
  batch.set(householdRef, { name: cleanName, ownerUid: user.uid, memberUids: [user.uid], createdAt: serverTimestamp() });
  batch.set(doc(firestore, 'households', householdRef.id, 'members', user.uid), { uid: user.uid, nickname: cleanNickname, joinedAt: serverTimestamp() });
  batch.set(identityRef, { householdId: householdRef.id, createdAt: serverTimestamp() });
  for (const item of pantry) {
    if (!PRODUCT_BY_ID.has(item.productId) || !Number.isFinite(item.quantity) || item.quantity < 0 || item.quantity > 100000000) continue;
    batch.set(doc(firestore, 'households', householdRef.id, 'pantry', item.productId), {
      productId: item.productId,
      quantity: item.quantity,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  return { id: householdRef.id, name: cleanName, memberCount: 1, nickname: cleanNickname };
}

export async function createHouseholdInvite(householdId: string): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in before inviting someone.');
  const householdRef = doc(firestore, 'households', householdId);
  const household = await getDoc(householdRef);
  const currentToken = household.data()?.activeInviteToken;
  if (typeof currentToken === 'string' && /^[a-f0-9]{32}$/i.test(currentToken)) return `mealprep-household://${householdId}.${currentToken}`;
  const token = crypto.randomUUID().replace(/-/g, '');
  const batch = writeBatch(firestore);
  batch.set(doc(firestore, 'households', householdId, 'invites', token), {
    householdId, createdBy: user.uid, active: true, used: false, createdAt: serverTimestamp(),
  });
  batch.update(householdRef, { activeInviteToken: token });
  await batch.commit();
  return `mealprep-household://${householdId}.${token}`;
}

export async function joinHousehold(invitation: string, nickname: string): Promise<HouseholdRef> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in before joining a household.');
  const cleanInvite = invitation.trim().replace(/^mealprep-household:\/\//, '');
  const separator = cleanInvite.indexOf('.');
  const householdId = cleanInvite.slice(0, separator);
  const token = cleanInvite.slice(separator + 1);
  if (!/^[A-Za-z0-9]{20}$/.test(householdId) || separator <= 0 || !/^[a-f0-9]{32}$/i.test(token)) throw new Error('That invite code is not valid.');
  const householdRef = doc(firestore, 'households', householdId);
  const inviteRef = doc(firestore, 'households', householdId, 'invites', token);
  const memberRef = doc(firestore, 'households', householdId, 'members', user.uid);
  const identityRef = doc(firestore, 'users', user.uid);
  const cleanNickname = nickname.trim().slice(0, 32) || 'Member';
  const [inviteSnapshot, identitySnapshot] = await Promise.all([getDoc(inviteRef), getDoc(identityRef)]);
  if (!inviteSnapshot.exists()) throw new Error('That invite code was not found.');
  const invite = inviteSnapshot.data();
  if (invite.active !== true || invite.used !== false || invite.householdId !== householdId) throw new Error('That invite code has already been used or disabled.');
  if (identitySnapshot.exists()) {
    if (identitySnapshot.data().householdId === householdId) {
      const alreadyJoined = await getHousehold(householdId, user);
      if (alreadyJoined) return alreadyJoined;
    }
    throw new Error('This account is already linked to a household.');
  }
  const batch = writeBatch(firestore);
  batch.update(householdRef, { memberUids: arrayUnion(user.uid), lastJoinInvite: token, activeInviteToken: null });
  batch.update(inviteRef, { used: true, active: false, usedBy: user.uid });
  batch.set(memberRef, { uid: user.uid, nickname: cleanNickname, joinedAt: serverTimestamp() });
  batch.set(identityRef, { householdId, createdAt: serverTimestamp() });
  await batch.commit();
  const result = await getHousehold(householdId, user);
  if (!result) throw new Error('The household could not be opened after joining.');
  return result;
}

export async function updateHouseholdNickname(householdId: string, nickname: string): Promise<HouseholdRef> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in before changing your nickname.');
  const cleanNickname = nickname.trim().slice(0, 32) || 'Member';
  await setDoc(doc(firestore, 'households', householdId, 'members', user.uid), { uid: user.uid, nickname: cleanNickname }, { merge: true });
  const household = await getHousehold(householdId, user);
  if (!household) throw new Error('The household could not be opened.');
  return household;
}

export function watchPantry(householdId: string, onItems: (items: PantryItem[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(firestore, 'households', householdId, 'pantry'), { includeMetadataChanges: true }, snapshot => {
    if (snapshot.metadata.fromCache && snapshot.empty) return;
    onItems(snapshot.docs.flatMap(item => {
      const data = item.data();
      const quantity = data.quantity;
      if (!/^[a-z0-9_]{1,80}$/.test(item.id) || !PRODUCT_BY_ID.has(item.id) || typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity < 0 || quantity > 100000000) return [];
      return [{ productId: item.id, quantity, updatedAt: Date.now() }];
    }));
  }, onError);
}

export async function saveHouseholdPantryItem(householdId: string, productId: string, quantity: number) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in to update shared Pantry.');
  const canonicalId = canonicalProductId(productId);
  if (!PRODUCT_BY_ID.has(canonicalId) || !Number.isFinite(quantity) || quantity < 0 || quantity > 100000000) throw new Error('This Pantry product or quantity is not valid.');
  await setDoc(doc(firestore, 'households', householdId, 'pantry', canonicalId), {
    productId: canonicalId, quantity, updatedBy: user.uid, updatedAt: serverTimestamp(),
  });
}

export async function deleteHouseholdPantryItem(householdId: string, productId: string) {
  const canonicalId = canonicalProductId(productId);
  if (!PRODUCT_BY_ID.has(canonicalId)) throw new Error('This Pantry product is not valid.');
  await deleteDoc(doc(firestore, 'households', householdId, 'pantry', canonicalId));
}

export function watchHouseholdShopping(householdId: string, weekStartsOn: string, onLists: (lists: SharedShoppingList[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(firestore, 'households', householdId, 'shopping', weekStartsOn, 'members'), snapshot => {
    onLists(snapshot.docs.map(item => {
      const data = item.data();
      return {
        listId: item.id,
        sourceId: item.id,
        sourceName: typeof data.sourceName === 'string' ? data.sourceName.slice(0, 60) : 'Household member',
        weekStartsOn,
        items: sanitizeShoppingItems(data.items),
        importedAt: 0,
        updatedAt: Date.now(),
      };
    }).filter(list => list.sourceId !== auth.currentUser?.uid));
  }, onError);
}

export async function publishHouseholdShopping(householdId: string, weekStartsOn: string, sourceName: string, items: SharedShoppingProduct[]) {
  const user = auth.currentUser;
  if (!user) return;
  const ref = doc(firestore, 'households', householdId, 'shopping', weekStartsOn, 'members', user.uid);
  await setDoc(ref, { sourceName: sourceName.slice(0, 60), items: items.slice(0, 100), updatedAt: serverTimestamp() });
}

export async function processHouseholdElapsedDays(householdId: string, plans: StoredPlan[], activePlanId: string | null, pantryInitializedOn?: string) {
  const user = auth.currentUser;
  if (!user || !pantryInitializedOn) return;
  const today = localDateKey();
  const dates = [...new Set(plans.flatMap(plan => plan.plan.days.flatMap(day => day ? [day.date] : [])))].filter(date => date >= pantryInitializedOn && date < today).sort();
  for (const date of dates) {
    const candidates = plans
      .filter(plan => plan.importedAt <= new Date(`${date}T23:59:59`).getTime())
      .filter(plan => plan.plan.days.some(day => day?.date === date))
      .sort((a, b) => b.importedAt - a.importedAt);
    const selected = candidates.find(plan => plan.id === activePlanId) ?? candidates[0];
    if (!selected) continue;
    const usage = plannedPantryUsage(selected.plan, date);
    if (usage.size === 0) continue;
    const ledgerRef = doc(firestore, 'households', householdId, 'consumedDays', date);
    await runTransaction(firestore, async transaction => {
      const ledger = await transaction.get(ledgerRef);
      if (ledger.exists()) return;
      const rows = await Promise.all([...usage].map(async ([productId, planned]) => {
        const pantryRef = doc(firestore, 'households', householdId, 'pantry', productId);
        const snapshot = await transaction.get(pantryRef);
        return { productId, planned, pantryRef, quantity: snapshot.exists() && typeof snapshot.data().quantity === 'number' ? snapshot.data().quantity as number : undefined };
      }));
      const deductions: Record<string, number> = {};
      for (const row of rows) {
        if (row.quantity === undefined || !Number.isFinite(row.quantity) || row.quantity < 0 || row.quantity > 100000000) continue;
        deductions[row.productId] = Math.min(row.quantity, row.planned);
        transaction.update(row.pantryRef, {
          productId: row.productId,
          quantity: quantityAfterUsage(row.quantity, row.planned),
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });
      }
      transaction.set(ledgerRef, { date, planId: selected.id, deductions, processedBy: user.uid, processedAt: serverTimestamp() });
    });
  }
}

function sanitizeShoppingItems(value: unknown): SharedShoppingProduct[] {
  if (!Array.isArray(value) || value.length > 100) return [];
  const clean: SharedShoppingProduct[] = [];
  for (const raw of value) {
    if (!isRecord(raw) || typeof raw.productId !== 'string' || raw.productId.length > 80 || !/^[a-z0-9_-]+$/i.test(raw.productId)
      || typeof raw.name !== 'string' || raw.name.length < 1 || raw.name.length > 120
      || typeof raw.quantity !== 'number' || !Number.isFinite(raw.quantity) || raw.quantity < 0 || raw.quantity > 100000000
      || typeof raw.unit !== 'string' || !['g', 'kg', 'ml', 'l', 'pcs', 'tsp', 'tbsp'].includes(raw.unit)
      || typeof raw.category !== 'string' || !PRODUCT_CATEGORIES.includes(raw.category as typeof PRODUCT_CATEGORIES[number])
      || !Array.isArray(raw.dates) || raw.dates.length > 7 || raw.dates.some(date => typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date))) continue;
    const productId = canonicalProductId(raw.productId);
    const product = PRODUCT_BY_ID.get(productId);
    if (product && toCatalogQuantity(raw.quantity, raw.unit as Unit, product.unit, product) === undefined) continue;
    clean.push({
      productId,
      name: product?.name ?? raw.name,
      quantity: product ? toCatalogQuantity(raw.quantity, raw.unit as Unit, product.unit, product)! : raw.quantity,
      unit: product?.unit ?? raw.unit as Unit,
      category: product?.category ?? raw.category as SharedShoppingProduct['category'],
      dates: [...new Set(raw.dates as string[])],
    });
  }
  return clean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
