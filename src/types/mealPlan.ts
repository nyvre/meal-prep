export type Unit = 'g' | 'kg' | 'ml' | 'l' | 'pcs' | 'tsp' | 'tbsp';
export interface Ingredient { productId: string; name: string; quantity: number; unit: Unit }
export interface Meal { name: string; ingredients: Ingredient[]; instructions: string[]; preparationMinutes: number; nutrition: { calories: number; protein: number; carbohydrates: number; fat: number } }
export type MealSlot = 'breakfast' | 'lunch' | 'dinner';
export interface Day { date: string; meals: Record<MealSlot, Meal | null> }
export interface MealPlan { name: string; weekStartsOn: string; days: (Day | null)[] }
export interface StoredPlan { id: string; plan: MealPlan; shopping: Record<string, number>; importedAt: number }
export interface Settings { activePlanId: string | null; language: 'en' }
export const MEAL_SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner'];
