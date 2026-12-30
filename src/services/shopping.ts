import type { MealPlan, MealSlot, ProductCategory, Unit } from '../types/mealPlan';
export type AvailabilityStatus = 'complete' | 'partial' | 'missing' | 'unplanned';
const factors: Partial<Record<Unit, [string,number]>> = { g:['mass',1],kg:['mass',1000],ml:['volume',1],l:['volume',1000] };
export function toBase(quantity: number, unit: Unit) { const f = factors[unit]; return f ? { kind:f[0], quantity:quantity*f[1], unit:f[0]==='mass'?'g' as Unit:'ml' as Unit } : { kind:unit, quantity, unit }; }
export function fromBase(quantity: number, unit: Unit) { const f = factors[unit]; return f ? quantity/f[1] : quantity; }
export function aggregateIngredients(plan: MealPlan) {
  const map = new Map<string,{ productId:string; name:string; unit:Unit; category:ProductCategory; required:number; allocations:{date:string;slot:MealSlot;quantity:number;mealName:string}[] }>();
  for (const day of plan.days.filter((d): d is NonNullable<typeof d> => d !== null).sort((a,b)=>a.date.localeCompare(b.date))) for (const slot of Object.keys(day.meals)) {
    const meal = day.meals[slot]; if (!meal) continue;
    for (const i of meal.ingredients) {
      const base = toBase(i.quantity,i.unit), found = map.get(i.productId);
      if (found && found.unit !== base.unit) throw new Error(`Produkt ${i.productId} używa niezgodnych jednostek.`);
      const category = i.category ?? 'Other';
      if (found && found.category !== category && found.category !== 'Other' && category !== 'Other') throw new Error(`Produkt ${i.productId} ma niespójną kategorię.`);
      const row = found ?? {productId:i.productId,name:i.name,unit:base.unit,category,required:0,allocations:[]};
      if (row.category === 'Other' && category !== 'Other') row.category = category;
      if (found && found.name.toLocaleLowerCase() !== i.name.toLocaleLowerCase()) throw new Error(`Produkt ${i.productId} ma niespójną nazwę.`);
      row.required += base.quantity; row.allocations.push({date:day.date,slot,quantity:base.quantity,mealName:meal.name}); map.set(i.productId,row);
    }
  }
  return [...map.values()];
}
export function calculateAvailability(plan: MealPlan, available: Record<string,number>) {
  const products = aggregateIngredients(plan), meals: Record<string,{total:number;available:number}> = {};
  for (const d of plan.days) if(d) for (const slot of Object.keys(d.meals)) { const meal=d.meals[slot]; if(meal) meals[`${d.date}:${slot}`]={total:meal.ingredients.length,available:0}; }
  for (const product of products) {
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
