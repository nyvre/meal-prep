export type Unit = 'g' | 'kg' | 'ml' | 'l' | 'pcs' | 'tsp' | 'tbsp';
export const PRODUCT_CATEGORIES = ['Meat & dairy', 'Fruit & vegetables', 'Grains & bakery', 'Pantry', 'Frozen', 'Other'] as const;
export type ProductCategory = typeof PRODUCT_CATEGORIES[number];
export interface Ingredient { productId: string; name: string; quantity: number; unit: Unit; category?: ProductCategory }
export interface Meal { name: string; ingredients: Ingredient[]; instructions: string[]; preparationMinutes: number; nutrition: { calories: number; protein: number; carbohydrates: number; fat: number } }
export type MealSlot = string;
export interface Day { date: string; meals: Record<MealSlot, Meal | null> }
export interface MealPlan { name: string; weekStartsOn: string; days: (Day | null)[] }
export interface StoredPlan { id: string; plan: MealPlan; shopping: Record<string, number>; importedAt: number }
export interface Settings { activePlanId: string | null; language: 'en'; pantryInitializedOn?: string; pantryLegacyUnsupportedIds?: string[]; pantryLegacySourcePlanId?: string }
export const DEFAULT_MEAL_SLOTS = ['breakfast', 'dinner', 'supper'] as const;

export interface PantryItem { productId: string; quantity: number; updatedAt: number }
export interface ConsumedDay { date: string; planId: string; deductions: Record<string, number>; processedAt: number }

export interface SharedShoppingProduct {
  productId: string;
  name: string;
  quantity: number;
  unit: Unit;
  category: ProductCategory;
  dates: string[];
}

export interface SharedShoppingList {
  listId: string;
  sourceId: string;
  sourceName: string;
  weekStartsOn: string;
  items: SharedShoppingProduct[];
  importedAt: number;
  updatedAt: number;
}
