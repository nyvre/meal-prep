import { canonicalProductId, PRODUCT_BY_ID, toCatalogQuantity } from '../data/products';
import { PRODUCT_CATEGORIES, type SharedShoppingList, type SharedShoppingProduct, type Unit } from '../types/mealPlan';

const payloadType = 'meal-prep-shared-shopping';
const validUnits: Unit[] = ['g', 'kg', 'ml', 'l', 'pcs', 'tsp', 'tbsp'];

export type SharedShoppingQrBatch = {
  listId: string;
  sourceId: string;
  sourceName: string;
  weekStartsOn: string;
  transferId: string;
  batchIndex: number;
  batchCount: number;
  items: SharedShoppingProduct[];
};

export function getShareDeviceId() {
  const key = 'meal-prep-share-device-id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

export async function makeSharedShoppingQrPayloads(list: SharedShoppingList, itemsPerBatch = 6) {
  const { strToU8, zlibSync } = await import('fflate');
  const transferId = crypto.randomUUID();
  const chunks: SharedShoppingProduct[][] = [];
  for (let index = 0; index < list.items.length; index += itemsPerBatch) chunks.push(list.items.slice(index, index + itemsPerBatch));
  if (chunks.length === 0) chunks.push([]);

  return chunks.map((items, batchIndex) => {
    const compact = {
      t: payloadType,
      v: 2,
      l: list.listId,
      s: list.sourceId,
      n: list.sourceName,
      w: list.weekStartsOn,
      x: transferId,
      b: batchIndex,
      c: chunks.length,
      i: items.map(item => [
        item.productId,
        item.quantity,
        item.unit,
        item.dates,
        PRODUCT_BY_ID.has(item.productId) ? undefined : item.name,
        PRODUCT_BY_ID.has(item.productId) ? undefined : item.category,
      ]),
    };
    const compressed = zlibSync(strToU8(JSON.stringify(compact)), { level: 9 });
    return `MPZ1.${toBase64Url(compressed)}`;
  });
}

export async function parseSharedShoppingQrPayload(text: string): Promise<SharedShoppingQrBatch> {
  let json = text;
  if (text.startsWith('MPZ1.')) {
    const { strFromU8, unzlibSync } = await import('fflate');
    json = strFromU8(unzlibSync(fromBase64Url(text.slice(5))));
  }
  const value: unknown = JSON.parse(json);
  if (!isRecord(value) || (value.type ?? value.t) !== payloadType || (value.version !== 1 && value.v !== 1 && value.v !== 2)) throw new Error('This QR code is not a supported Meal Prep shopping list.');
  const listId = value.listId ?? value.l;
  const sourceId = value.sourceId ?? value.s;
  const sourceName = value.sourceName ?? value.n;
  const weekStartsOn = value.weekStartsOn ?? value.w;
  const rawItems = value.items ?? value.i;
  const batchIndex = value.b ?? 0;
  const batchCount = value.c ?? 1;
  const transferId = value.x ?? listId;
  if (typeof listId !== 'string' || typeof sourceId !== 'string' || typeof sourceName !== 'string') throw new Error('The shopping list QR code is missing its source details.');
  if (typeof weekStartsOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(weekStartsOn)) throw new Error('The shopping list QR code has an invalid week date.');
  if (listId !== `${sourceId}:${weekStartsOn}` || typeof transferId !== 'string') throw new Error('The QR code has an invalid list identity.');
  if (!Number.isInteger(batchIndex) || !Number.isInteger(batchCount) || (batchIndex as number) < 0 || (batchCount as number) < 1 || (batchIndex as number) >= (batchCount as number) || (batchCount as number) > 100) throw new Error('The QR code has invalid batch numbers.');
  if (!Array.isArray(rawItems)) throw new Error('The shopping list QR code has no product list.');

  const products = new Map<string, SharedShoppingProduct>();
  for (const item of rawItems) {
    const raw = Array.isArray(item)
      ? { productId: item[0], quantity: item[1], unit: item[2], dates: item[3], name: item[4], category: item[5] }
      : item;
    if (!isRecord(raw) || typeof raw.productId !== 'string' || typeof raw.quantity !== 'number' || !Number.isFinite(raw.quantity) || raw.quantity <= 0 || !validUnits.includes(raw.unit as Unit)) {
      throw new Error('The QR code includes an invalid product row.');
    }
    const catalogProduct = PRODUCT_BY_ID.get(raw.productId);
    if (typeof raw.name !== 'string' && !catalogProduct) throw new Error('The QR code includes an unnamed product.');
    const canonicalId = canonicalProductId(raw.productId);
    const converted = catalogProduct ? toCatalogQuantity(raw.quantity, raw.unit as Unit, catalogProduct.unit, catalogProduct) : undefined;
    if (catalogProduct && converted === undefined) throw new Error(`${catalogProduct.name} uses an incompatible unit in this QR code.`);
    const category = catalogProduct?.category ?? (PRODUCT_CATEGORIES.includes(raw.category as typeof PRODUCT_CATEGORIES[number]) ? raw.category as typeof PRODUCT_CATEGORIES[number] : 'Other');
    const product: SharedShoppingProduct = {
      productId: canonicalId,
      name: catalogProduct?.name ?? raw.name as string,
      quantity: converted ?? raw.quantity,
      unit: catalogProduct?.unit ?? raw.unit as Unit,
      category,
      dates: Array.isArray(raw.dates) ? raw.dates.filter(date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) : [],
    };
    const existing = products.get(canonicalId);
    if (existing) {
      existing.quantity += product.quantity;
      existing.dates = [...new Set([...existing.dates, ...product.dates])].sort();
    } else products.set(canonicalId, product);
  }

  return {
    listId,
    sourceId,
    sourceName: sourceName.slice(0, 60),
    weekStartsOn,
    transferId,
    batchIndex: batchIndex as number,
    batchCount: batchCount as number,
    items: [...products.values()],
  };
}

function toBase64Url(bytes: Uint8Array) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value: string) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
