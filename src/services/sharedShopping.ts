import { canonicalProductId, PRODUCT_BY_ID, toCatalogQuantity } from '../data/products';
import { PRODUCT_CATEGORIES, type SharedShoppingList, type SharedShoppingProduct, type Unit } from '../types/mealPlan';

const payloadType = 'meal-prep-shared-shopping';
const validUnits: Unit[] = ['g', 'kg', 'ml', 'l', 'pcs', 'tsp', 'tbsp'];

export function getShareDeviceId() {
  const key = 'meal-prep-share-device-id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

export function makeSharedShoppingQrPayload(list: SharedShoppingList) {
  return JSON.stringify({
    type: payloadType,
    version: 1,
    listId: list.listId,
    sourceId: list.sourceId,
    sourceName: list.sourceName,
    weekStartsOn: list.weekStartsOn,
    items: list.items,
  });
}

export function parseSharedShoppingQrPayload(text: string): Omit<SharedShoppingList, 'importedAt' | 'updatedAt'> {
  const value: unknown = JSON.parse(text);
  if (!isRecord(value) || value.type !== payloadType || value.version !== 1) throw new Error('This QR code is not a supported Meal Prep shopping list.');
  if (typeof value.listId !== 'string' || typeof value.sourceId !== 'string' || typeof value.sourceName !== 'string') throw new Error('The shopping list QR code is missing its source details.');
  if (typeof value.weekStartsOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value.weekStartsOn)) throw new Error('The shopping list QR code has an invalid week date.');
  if (value.listId !== `${value.sourceId}:${value.weekStartsOn}`) throw new Error('The QR code has an invalid list identity.');
  if (!Array.isArray(value.items)) throw new Error('The shopping list QR code has no product list.');

  const products = new Map<string, SharedShoppingProduct>();
  for (const raw of value.items) {
    if (!isRecord(raw) || typeof raw.productId !== 'string' || typeof raw.name !== 'string' || typeof raw.quantity !== 'number' || !Number.isFinite(raw.quantity) || raw.quantity <= 0 || !validUnits.includes(raw.unit as Unit)) {
      throw new Error('The QR code includes an invalid product row.');
    }
    const catalogProduct = PRODUCT_BY_ID.get(raw.productId);
    const canonicalId = canonicalProductId(raw.productId);
    const converted = catalogProduct ? toCatalogQuantity(raw.quantity, raw.unit as Unit, catalogProduct.unit, catalogProduct) : undefined;
    if (catalogProduct && converted === undefined) throw new Error(`${catalogProduct.name} uses an incompatible unit in this QR code.`);
    const category = catalogProduct?.category ?? (PRODUCT_CATEGORIES.includes(raw.category as typeof PRODUCT_CATEGORIES[number]) ? raw.category as typeof PRODUCT_CATEGORIES[number] : 'Other');
    const product: SharedShoppingProduct = {
      productId: canonicalId,
      name: catalogProduct?.name ?? raw.name,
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
    listId: value.listId,
    sourceId: value.sourceId,
    sourceName: value.sourceName.slice(0, 60),
    weekStartsOn: value.weekStartsOn,
    items: [...products.values()],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
