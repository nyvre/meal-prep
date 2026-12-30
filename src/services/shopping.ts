import { PRODUCT_BY_ID, toCatalogQuantity } from '../data/products';
import type { MealPlan, MealSlot, ProductCategory, Unit } from '../types/mealPlan';
export type AvailabilityStatus = 'complete' | 'partial' | 'missing' | 'unplanned' | 'past';
const factors: Partial<Record<Unit, [string,number]>> = { g:['mass',1],kg:['mass',1000],ml:['volume',1],l:['volume',1000],tsp:['volume',5],tbsp:['volume',15] };
export function toBase(quantity: number, unit: Unit) { const f = factors[unit]; return f ? { kind:f[0], quantity:quantity*f[1], unit:f[0]==='mass'?'g' as Unit:'ml' as Unit } : { kind:unit, quantity, unit }; }
export function fromBase(quantity: number, unit: Unit) { const f = factors[unit]; return f ? quantity/f[1] : quantity; }
export function aggregateIngredients(plan: MealPlan, fromDate?: string, toDate?: string) {
  const map = new Map<string,{ productId:string; name:string; unit:Unit; category:ProductCategory; tracked:boolean; required:number; allocations:{date:string;slot:MealSlot;quantity:number;mealName:string}[] }>();
  for (const day of plan.days.filter((d): d is NonNullable<typeof d> => d !== null).sort((a,b)=>a.date.localeCompare(b.date))) {
    if (fromDate && day.date < fromDate) continue;
    if (toDate && day.date > toDate) continue;
    for (const slot of Object.keys(day.meals)) {
      const meal = day.meals[slot]; if (!meal) continue;
      for (const ingredient of meal.ingredients) {
        const product = PRODUCT_BY_ID.get(ingredient.productId);
        const base = toBase(ingredient.quantity, ingredient.unit);
        const catalogQuantity = product ? toCatalogQuantity(ingredient.quantity, ingredient.unit, product.unit, product) : undefined;
        const tracked = !!product && catalogQuantity !== undefined;
        const quantity = catalogQuantity ?? base.quantity;
        const unit = tracked && product ? product.unit : base.unit;
        const productId = product?.id ?? ingredient.productId;
        const found = map.get(productId);
        const name = product?.name ?? ingredient.name;
        const category = product?.category ?? ingredient.category ?? 'Other';
        const row = found ?? { productId, name, unit, category, tracked, required: 0, allocations: [] };
        if (found && (found.unit !== unit || found.name.toLocaleLowerCase() !== name.toLocaleLowerCase() || found.category !== category)) row.tracked = false;
        row.tracked = row.tracked && tracked;
        row.required += quantity;
        row.allocations.push({ date: day.date, slot, quantity, mealName: meal.name });
        map.set(productId, row);
      }
    }
  }
  return [...map.values()];
}
export function calculateAvailability(plan: MealPlan, available: Record<string,number>, fromDate?: string, toDate?: string) {
  const products = aggregateIngredients(plan, fromDate, toDate), meals: Record<string,{total:number;available:number}> = {};
  for (const day of plan.days) if(day && (!fromDate || day.date >= fromDate) && (!toDate || day.date <= toDate)) for (const slot of Object.keys(day.meals)) { const meal=day.meals[slot]; if(meal) meals[`${day.date}:${slot}`]={total:meal.ingredients.length,available:0}; }
  for (const product of products) {
    if (!product.tracked) continue;
    let remaining = Math.max(0,available[product.productId] ?? 0);
    for (const use of product.allocations) { const key=`${use.date}:${use.slot}`; if(remaining + 1e-8 >= use.quantity) { meals[key].available++; remaining-=use.quantity; } }
  }
  const mealStatus = (date:string, slot:MealSlot):AvailabilityStatus => {
    const meal = meals[`${date}:${slot}`];
    if (!meal) return 'unplanned';
    if (meal.total === 0 || meal.available >= meal.total) return 'complete';
    return meal.available === 0 ? 'missing' : 'partial';
  };
  const dayStatus = (date:string):AvailabilityStatus => {
    const dayMeals=Object.entries(meals).filter(([key])=>key.startsWith(`${date}:`)).map(([,value])=>value);
    if (dayMeals.length === 0) return 'unplanned';
    const total=dayMeals.reduce((sum,meal)=>sum+meal.total,0);
    const count=dayMeals.reduce((sum,meal)=>sum+meal.available,0);
    if (total === 0 || count >= total) return 'complete';
    return count === 0 ? 'missing' : 'partial';
  };
  return { products, meals, mealStatus, dayStatus, dayAvailable:(date:string)=>dayStatus(date)==='complete' };
}
