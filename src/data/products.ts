import type { ProductCategory, Unit } from '../types/mealPlan';

export interface ProductDefinition {
  id: string;
  name: string;
  aliases?: string[];
  category: ProductCategory;
  unit: 'g' | 'ml' | 'pcs';
}

export const PRODUCT_CATALOG: ProductDefinition[] = [
  { id: 'apple', name: 'Jabłko', aliases: ['Apple'], category: 'Fruit & vegetables', unit: 'pcs' },
  { id: 'banana', name: 'Banan', aliases: ['Banana'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'beef', name: 'Wołowina', aliases: ['Beef'], category: 'Meat & dairy', unit: 'g' },
  { id: 'bell_pepper', name: 'Papryka', aliases: ['Bell pepper'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'beans', name: 'Fasola', aliases: ['Beans'], category: 'Pantry', unit: 'g' },
  { id: 'bread', name: 'Pieczywo', aliases: ['Bread'], category: 'Grains & bakery', unit: 'g' },
  { id: 'broccoli', name: 'Brokuł', aliases: ['Broccoli'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'butter', name: 'Masło', aliases: ['Butter'], category: 'Meat & dairy', unit: 'g' },
  { id: 'carrot', name: 'Marchew', aliases: ['Carrot'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'chia_seeds', name: 'Nasiona chia', aliases: ['Chia seeds'], category: 'Pantry', unit: 'g' },
  { id: 'chicken', name: 'Pierś z kurczaka', aliases: ['Chicken breast'], category: 'Meat & dairy', unit: 'g' },
  { id: 'chickpeas', name: 'Ciecierzyca', aliases: ['Chickpeas'], category: 'Pantry', unit: 'g' },
  { id: 'coconut_milk', name: 'Mleczko kokosowe', aliases: ['Coconut milk'], category: 'Pantry', unit: 'ml' },
  { id: 'cottage_cheese', name: 'Twaróg półtłusty', aliases: ['Cottage cheese', 'Twaróg'], category: 'Meat & dairy', unit: 'g' },
  { id: 'cottage_cheese_granular', name: 'Serek wiejski', aliases: ['Cottage cheese, granular'], category: 'Meat & dairy', unit: 'g' },
  { id: 'cucumber', name: 'Ogórek', aliases: ['Cucumber'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'eggs', name: 'Jajka', aliases: ['Eggs', 'Jajko'], category: 'Meat & dairy', unit: 'pcs' },
  { id: 'fish_sauce', name: 'Sos rybny', aliases: ['Fish sauce'], category: 'Pantry', unit: 'ml' },
  { id: 'garlic', name: 'Czosnek', aliases: ['Garlic'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'honey', name: 'Miód', aliases: ['Honey'], category: 'Pantry', unit: 'g' },
  { id: 'kefir', name: 'Kefir', aliases: ['Kefir'], category: 'Meat & dairy', unit: 'ml' },
  { id: 'lentils', name: 'Soczewica', aliases: ['Lentils'], category: 'Pantry', unit: 'g' },
  { id: 'lemon', name: 'Cytryna', aliases: ['Lemon'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'milk', name: 'Mleko', aliases: ['Milk'], category: 'Meat & dairy', unit: 'ml' },
  { id: 'mixed_berries', name: 'Owoce jagodowe', aliases: ['Mixed berries'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'mushrooms', name: 'Pieczarki', aliases: ['Mushrooms'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'oats', name: 'Płatki owsiane', aliases: ['Rolled oats'], category: 'Grains & bakery', unit: 'g' },
  { id: 'olive_oil', name: 'Oliwa z oliwek', aliases: ['Olive oil'], category: 'Pantry', unit: 'ml' },
  { id: 'onion', name: 'Cebula', aliases: ['Onion'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'pasta', name: 'Makaron', aliases: ['Pasta'], category: 'Grains & bakery', unit: 'g' },
  { id: 'passata', name: 'Passata pomidorowa', aliases: ['Passata'], category: 'Pantry', unit: 'g' },
  { id: 'peanut_butter', name: 'Masło orzechowe', aliases: ['Peanut butter'], category: 'Pantry', unit: 'g' },
  { id: 'pork', name: 'Wieprzowina', aliases: ['Pork'], category: 'Meat & dairy', unit: 'g' },
  { id: 'potatoes', name: 'Ziemniaki', aliases: ['Potatoes'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'pumpkin_seeds', name: 'Pestki dyni', aliases: ['Pumpkin seeds'], category: 'Pantry', unit: 'g' },
  { id: 'rice', name: 'Ryż', aliases: ['Rice'], category: 'Grains & bakery', unit: 'g' },
  { id: 'salmon', name: 'Łosoś', aliases: ['Salmon'], category: 'Meat & dairy', unit: 'g' },
  { id: 'sardines', name: 'Sardynki', aliases: ['Sardines'], category: 'Meat & dairy', unit: 'g' },
  { id: 'skyr', name: 'Skyr naturalny', aliases: ['Plain skyr'], category: 'Meat & dairy', unit: 'g' },
  { id: 'spinach', name: 'Szpinak', aliases: ['Spinach'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'sriracha', name: 'Sriracha', aliases: ['Sriracha'], category: 'Pantry', unit: 'ml' },
  { id: 'soy_sauce', name: 'Sos sojowy', aliases: ['Soy sauce'], category: 'Pantry', unit: 'ml' },
  { id: 'tomato', name: 'Pomidor', aliases: ['Tomato'], category: 'Fruit & vegetables', unit: 'pcs' },
  { id: 'tortilla', name: 'Tortilla', aliases: ['Tortilla'], category: 'Grains & bakery', unit: 'g' },
  { id: 'turkey', name: 'Indyk', aliases: ['Turkey'], category: 'Meat & dairy', unit: 'g' },
  { id: 'yogurt', name: 'Jogurt naturalny', aliases: ['Plain yogurt'], category: 'Meat & dairy', unit: 'g' },
  { id: 'zucchini', name: 'Cukinia', aliases: ['Zucchini'], category: 'Fruit & vegetables', unit: 'g' },
] satisfies ProductDefinition[];

export const PRODUCT_BY_ID = new Map(PRODUCT_CATALOG.map(product => [product.id, product]));

const normalized = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim();
export function searchProducts(query: string) {
  const term = normalized(query);
  return PRODUCT_CATALOG.filter(product => !term || [product.name, ...(product.aliases ?? [])].some(name => normalized(name).includes(term)));
}

export function toCatalogQuantity(quantity: number, unit: Unit, target: ProductDefinition['unit']): number | undefined {
  if (target === 'ml' && unit === 'tsp') return quantity * 5;
  if (target === 'ml' && unit === 'tbsp') return quantity * 15;
  const baseUnit = unit === 'kg' ? 'g' : unit === 'l' ? 'ml' : unit;
  const baseQuantity = unit === 'kg' ? quantity * 1000 : unit === 'l' ? quantity * 1000 : quantity;
  return baseUnit === target ? baseQuantity : undefined;
}
