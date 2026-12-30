import { openDB } from 'idb';
import { canonicalProductId, PRODUCT_BY_ID } from '../data/products';
import type { ConsumedDay, PantryItem, Settings, SharedShoppingList, StoredPlan } from '../types/mealPlan';
import { localDateKey } from '../services/dates';
import { plannedPantryUsage, quantityAfterUsage } from '../services/pantry';

const database = openDB('meal-planner', 3, {
  upgrade(db, oldVersion) {
    if (oldVersion < 1) {
      db.createObjectStore('plans', { keyPath: 'id' });
      db.createObjectStore('settings');
    }
    if (oldVersion < 2) {
      db.createObjectStore('pantry', { keyPath: 'productId' });
      db.createObjectStore('deductions', { keyPath: 'date' });
    }
    if (oldVersion < 3) db.createObjectStore('shared-shopping-lists', { keyPath: 'listId' });
  },
});

export const listPlans = async () => (await database).getAll('plans') as Promise<StoredPlan[]>;
export const savePlan = async (plan: StoredPlan) => (await database).put('plans', plan);
export const deletePlan = async (id: string) => (await database).delete('plans', id);

export async function getSettings(): Promise<Settings> {
  const settings = await (await database).get('settings', 'app') as Settings | undefined;
  return settings ?? { activePlanId: null, language: 'en' };
}

export async function saveSettings(patch: Partial<Settings>) {
  const db = await database;
  const current = await getSettings();
  return db.put('settings', { ...current, ...patch }, 'app');
}

export const listPantry = async () => (await database).getAll('pantry') as Promise<PantryItem[]>;
export async function replacePantry(items: PantryItem[]) {
  const db = await database;
  const tx = db.transaction('pantry', 'readwrite');
  await tx.store.clear();
  for (const item of items) await tx.store.put(item);
  await tx.done;
}
export const listSharedShoppingLists = async () => (await database).getAll('shared-shopping-lists') as Promise<SharedShoppingList[]>;
export const saveSharedShoppingList = async (list: SharedShoppingList) => (await database).put('shared-shopping-lists', list);
export const deleteSharedShoppingList = async (listId: string) => (await database).delete('shared-shopping-lists', listId);
export const deletePantryItem = async (productId: string) => (await database).delete('pantry', canonicalProductId(productId));

export async function setPantryQuantity(productId: string, quantity: number) {
  const db = await database;
  const item: PantryItem = { productId: canonicalProductId(productId), quantity: Math.max(0, quantity), updatedAt: Date.now() };
  await db.put('pantry', item);
  return item;
}


export async function initializePantry(today = localDateKey()) {
  const db = await database;
  const tx = db.transaction(['settings', 'plans', 'pantry'], 'readwrite');
  const settingsStore = tx.objectStore('settings');
  const settings = (await settingsStore.get('app') as Settings | undefined) ?? { activePlanId: null, language: 'en' as const };
  const plans = await tx.objectStore('plans').getAll() as StoredPlan[];
  const activePlan = plans.find(plan => plan.id === settings.activePlanId) ?? plans[0];
  let unsupportedIds = settings.pantryLegacyUnsupportedIds ?? [];

  if (!settings.pantryInitializedOn) {
    unsupportedIds = [];
    if (activePlan) {
      for (const [productId, quantity] of Object.entries(activePlan.shopping ?? {})) {
        if (!PRODUCT_BY_ID.has(productId)) {
          unsupportedIds.push(productId);
          continue;
        }
        if (typeof quantity === 'number' && Number.isFinite(quantity) && quantity >= 0) {
          const canonicalId = canonicalProductId(productId);
          const existing = await tx.objectStore('pantry').get(canonicalId) as PantryItem | undefined;
          await tx.objectStore('pantry').put({ productId: canonicalId, quantity: (existing?.quantity ?? 0) + quantity, updatedAt: Date.now() } satisfies PantryItem);
        }
      }
    }
    await settingsStore.put({ ...settings, pantryInitializedOn: today, pantryLegacyUnsupportedIds: unsupportedIds, pantryLegacySourcePlanId: activePlan?.id }, 'app');
  } else {
    const sourcePlan = plans.find(plan => plan.id === settings.pantryLegacySourcePlanId);
    const remainingUnsupported: string[] = [];
    for (const productId of unsupportedIds) {
      if (!PRODUCT_BY_ID.has(productId)) {
        remainingUnsupported.push(productId);
        continue;
      }
      const canonicalId = canonicalProductId(productId);
      const existing = await tx.objectStore('pantry').get(canonicalId);
      const quantity = sourcePlan?.shopping?.[productId];
      if (!existing && typeof quantity === 'number' && Number.isFinite(quantity) && quantity >= 0) {
        await tx.objectStore('pantry').put({ productId: canonicalId, quantity, updatedAt: Date.now() } satisfies PantryItem);
      }
    }
    unsupportedIds = remainingUnsupported;
    if (unsupportedIds.length !== (settings.pantryLegacyUnsupportedIds ?? []).length) {
      await settingsStore.put({ ...settings, pantryLegacyUnsupportedIds: unsupportedIds }, 'app');
    }
  }
  const pantryStore = tx.objectStore('pantry');
  for (const item of await pantryStore.getAll() as PantryItem[]) {
    const canonicalId = canonicalProductId(item.productId);
    if (canonicalId === item.productId) continue;
    const existing = await pantryStore.get(canonicalId) as PantryItem | undefined;
    await pantryStore.put({ ...item, productId: canonicalId, quantity: item.quantity + (existing?.quantity ?? 0) });
    await pantryStore.delete(item.productId);
  }
  await tx.done;
  return { settings: await getSettings(), unsupportedIds };
}

export async function processElapsedDays(now = new Date()) {
  const today = localDateKey(now);
  const db = await database;
  const tx = db.transaction(['settings', 'plans', 'pantry', 'deductions'], 'readwrite');
  const settings = await tx.objectStore('settings').get('app') as Settings | undefined;
  const plans = await tx.objectStore('plans').getAll() as StoredPlan[];
  if (!settings?.pantryInitializedOn) {
    await tx.done;
    return [] as ConsumedDay[];
  }

  const allDates = [...new Set(plans.flatMap(plan => plan.plan.days.flatMap(day => day ? [day.date] : [])))].sort();
  const processed: ConsumedDay[] = [];
  for (const date of allDates) {
    if (date < settings.pantryInitializedOn || date >= today) continue;
    if (await tx.objectStore('deductions').get(date)) continue;

    const candidates = plans
      .filter(plan => plan.importedAt <= new Date(`${date}T23:59:59`).getTime())
      .filter(plan => plan.plan.days.some(day => day?.date === date))
      .sort((a, b) => b.importedAt - a.importedAt);
    if (candidates.length === 0) continue;
    const plan = candidates.find(candidate => candidate.id === settings.activePlanId) ?? candidates[0];
    const day = plan.plan.days.find(candidate => candidate?.date === date);
    if (!day) continue;

    const planned = plannedPantryUsage(plan.plan, date);
    const deductions: Record<string, number> = {};
    for (const [productId, required] of planned) {
      const pantry = await tx.objectStore('pantry').get(productId) as PantryItem | undefined;
      if (!pantry) continue;
      const used = Math.min(pantry.quantity, required);
      deductions[productId] = used;
      await tx.objectStore('pantry').put({ ...pantry, quantity: quantityAfterUsage(pantry.quantity, required), updatedAt: Date.now() });
    }
    const entry: ConsumedDay = { date, planId: plan.id, deductions, processedAt: Date.now() };
    await tx.objectStore('deductions').put(entry);
    processed.push(entry);
  }
  await tx.done;
  return processed;
}
