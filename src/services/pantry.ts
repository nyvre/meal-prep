import { canonicalProductId, PRODUCT_BY_ID, toCatalogQuantity } from '../data/products';
import type { MealPlan } from '../types/mealPlan';

export function plannedPantryUsage(plan: MealPlan, date: string) {
  const day = plan.days.find(candidate => candidate?.date === date);
  const usage = new Map<string, number>();
  if (!day) return usage;
  for (const meal of Object.values(day.meals)) {
    if (!meal) continue;
    for (const ingredient of meal.ingredients) {
      const product = PRODUCT_BY_ID.get(ingredient.productId);
      if (!product) continue;
      const quantity = toCatalogQuantity(ingredient.quantity, ingredient.unit, product.unit, product);
      const productId = canonicalProductId(ingredient.productId);
      if (quantity !== undefined) usage.set(productId, (usage.get(productId) ?? 0) + quantity);
    }
  }
  return usage;
}

export function quantityAfterUsage(current: number, planned: number) {
  return Math.max(0, current - planned);
}
