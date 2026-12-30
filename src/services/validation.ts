import { PRODUCT_CATEGORIES, type MealPlan, type ProductCategory, type Unit } from '../types/mealPlan';
import { PRODUCT_BY_ID, toCatalogQuantity } from '../data/products';
const units: Unit[] = ['g','kg','ml','l','pcs','tsp','tbsp'];
type Issue = { path: string; message: string };
export type PlanWarning = { path: string; message: string; productId: string };
const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
export function validateMealPlan(input: unknown): { data?: MealPlan; errors: Issue[]; warnings: PlanWarning[] } {
  const errors: Issue[] = [], warnings: PlanWarning[] = [];
  const add = (path: string, message: string) => errors.push({ path, message });
  if (!obj(input)) return { errors: [{ path: '$', message: 'The plan must be a JSON object.' }], warnings };
  for (const k of ['name','weekStartsOn','days']) if (!(k in input)) add(`$.${k}`, 'This field is required.');
  if (typeof input.name !== 'string' || !input.name.trim()) add('$.name', 'Enter a plan name.');
  const validDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0,10) === v;
  if (!validDate(input.weekStartsOn)) add('$.weekStartsOn', 'Use a date in YYYY-MM-DD format.');
  if (!Array.isArray(input.days) || input.days.length !== 7) add('$.days', 'The plan must contain exactly 7 days.');
  const seenProducts = new Map<string,{name:string;category?:ProductCategory}>();
  const unknownProducts = new Set<string>();
  if (Array.isArray(input.days)) input.days.forEach((day, di) => {
    const p = `$.days[${di}]`;
    if (day === null) return;
    if (!obj(day)) { add(p, 'Each day must be an object or null.'); return; }
    if (!validDate(day.date)) add(`${p}.date`, 'Use a date in YYYY-MM-DD format.');
    else if (validDate(input.weekStartsOn) && Date.parse(`${day.date}T00:00Z`) !== Date.parse(`${input.weekStartsOn}T00:00Z`) + di * 86400000) add(`${p}.date`, 'Dates must be consecutive, starting at weekStartsOn.');
    if (!obj(day.meals)) { add(`${p}.meals`, 'A meals object is required.'); return; }
    const slots = Object.keys(day.meals);
    if (slots.length < 3) add(`${p}.meals`, 'Provide at least three named meal slots.');
    const normalizedSlots = new Set<string>();
    for (const slot of slots) {
      const mp = `${p}.meals.${slot}`;
      if (!slot.trim()) add(mp, 'Meal slot names cannot be empty.');
      if (slot.includes(':')) add(mp, 'Meal slot names cannot contain a colon.');
      if (normalizedSlots.has(slot.trim().toLocaleLowerCase())) add(mp, 'Meal slot names must be unique, ignoring case and surrounding spaces.');
      normalizedSlots.add(slot.trim().toLocaleLowerCase());
      const m = day.meals[slot];
      if (m === null) continue;
      if (!obj(m)) { add(mp, 'A meal must be an object or null.'); continue; }
      if (typeof m.name !== 'string' || !m.name.trim()) add(`${mp}.name`, 'A meal name is required.');
      if (!Array.isArray(m.ingredients)) add(`${mp}.ingredients`, 'An ingredients array is required.');
      else m.ingredients.forEach((ing, ii) => {
        const ip = `${mp}.ingredients[${ii}]`;
        if (!obj(ing)) { add(ip, 'Each ingredient must be an object.'); return; }
        if (typeof ing.productId !== 'string' || !ing.productId.trim()) add(`${ip}.productId`, 'Product ID must be a non-empty string.');
        if (typeof ing.name !== 'string' || !ing.name.trim()) add(`${ip}.name`, 'A product name is required.');
        if (typeof ing.quantity !== 'number' || !Number.isFinite(ing.quantity) || ing.quantity <= 0) add(`${ip}.quantity`, 'Quantity must be a number greater than zero.');
        if (!units.includes(ing.unit as Unit)) add(`${ip}.unit`, `Allowed units: ${units.join(', ')}.`);
        if ('category' in ing && !PRODUCT_CATEGORIES.includes(ing.category as typeof PRODUCT_CATEGORIES[number])) add(`${ip}.category`, `Choose a category: ${PRODUCT_CATEGORIES.join(', ')}.`);
        if (typeof ing.productId === 'string' && typeof ing.name === 'string') {
          const product = PRODUCT_BY_ID.get(ing.productId);
          const category = PRODUCT_CATEGORIES.includes(ing.category as ProductCategory) ? ing.category as ProductCategory : undefined;
          const previous = seenProducts.get(ing.productId);
          if (previous && previous.name.trim().replace(/\s+/g, ' ').toLocaleLowerCase() !== ing.name.trim().replace(/\s+/g, ' ').toLocaleLowerCase()) {
            add(`${ip}.productId`, `This product ID is already assigned to „${previous.name}”. Reuse the same canonical product name, or give a different product a distinct productId.`);
          } else if (previous && previous.category && category && previous.category !== category) {
            add(`${ip}.category`, `This product ID is already assigned to category „${previous.category}”. Use one category consistently for this product.`);
          } else if (previous && !previous.category && category) {
            previous.category = category;
          } else if (!previous) {
            seenProducts.set(ing.productId, { name: ing.name.trim(), category });
          }
          if (product && typeof ing.quantity === 'number' && units.includes(ing.unit as Unit) && toCatalogQuantity(ing.quantity, ing.unit as Unit, product.unit, product) === undefined) {
            add(`${ip}.unit`, `${product.name} uses ${product.unit} in Pantry; this ingredient uses incompatible unit ${ing.unit}.`);
          }
          if (product && typeof ing.name === 'string') {
            const names = [product.name, ...(product.aliases ?? [])].map(name => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase());
            if (!names.includes(ing.name.trim().replace(/\s+/g, ' ').toLocaleLowerCase())) {
              add(`${ip}.name`, `Product ID ${product.id} uses the catalog name „${product.name}”. Use that name or a registered alias.`);
            }
          }
          if (product && category && category !== product.category) {
            add(`${ip}.category`, `${product.name} is categorized as „${product.category}” in the app catalog.`);
          }
          if (!product && !unknownProducts.has(ing.productId)) {
            unknownProducts.add(ing.productId);
            warnings.push({ path: `${ip}.productId`, productId: ing.productId, message: `${ing.name} is not in this app's product catalog. The plan can be imported, but Pantry cannot track it until the catalog is updated.` });
          }
        }
      });
      if (!Array.isArray(m.instructions) || m.instructions.some(s => typeof s !== 'string' || !s.trim())) add(`${mp}.instructions`, 'Provide an array of non-empty instruction strings.');
      if (!Number.isInteger(m.preparationMinutes) || (m.preparationMinutes as number) < 0) add(`${mp}.preparationMinutes`, 'Preparation time must be a non-negative integer.');
      if (!obj(m.nutrition)) add(`${mp}.nutrition`, 'Nutrition values are required.');
      else for (const n of ['calories','protein','carbohydrates','fat']) if (typeof m.nutrition[n] !== 'number' || !Number.isFinite(m.nutrition[n] as number) || (m.nutrition[n] as number) < 0) add(`${mp}.nutrition.${n}`, 'A non-negative number is required.');
    }
  });
  if (errors.length) return { errors, warnings };
  return { data: input as unknown as MealPlan, errors, warnings };
}
export function parseMealPlanJson(text: string) { try { return validateMealPlan(JSON.parse(text)); } catch (e) { return { errors: [{ path: '$', message: `Invalid JSON: ${e instanceof Error ? e.message : 'błąd składni'}` }], warnings: [] as PlanWarning[] }; } }

export function findOverlappingPlanDates(candidate: MealPlan, existing: Array<{ plan: MealPlan; id: string }>) {
  const incomingDates = new Set(candidate.days.flatMap(day => day ? [day.date] : []));
  return existing.flatMap(stored => {
    const dates = stored.plan.days.flatMap(day => day && incomingDates.has(day.date) ? [day.date] : []);
    return dates.length ? [{ planId: stored.id, planName: stored.plan.name, dates }] : [];
  });
}
