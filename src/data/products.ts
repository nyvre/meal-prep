import type { ProductCategory, Unit } from '../types/mealPlan';

export interface ProductDefinition {
  id: string;
  aliasIds?: string[];
  name: string;
  aliases?: string[];
  category: ProductCategory;
  unit: 'g' | 'ml' | 'pcs';
  gramsPerPiece?: number;
  gramsPerMl?: number;
  gramsPerTsp?: number;
}

export const PRODUCT_CATALOG: ProductDefinition[] = [
  { id: 'almonds', name: 'Migdały', aliases: ['Almonds'], category: 'Pantry', unit: 'g' },
  { id: 'apple', name: 'Jabłko', aliases: ['Apple'], category: 'Fruit & vegetables', unit: 'g', gramsPerPiece: 180 },
  { id: 'banana', name: 'Banan', aliases: ['Banana'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'basmati_rice', name: 'Ryż basmati', aliases: ['Basmati rice'], category: 'Grains & bakery', unit: 'g' },
  { id: 'beef', name: 'Wołowina', aliases: ['Beef'], category: 'Meat & dairy', unit: 'g' },
  { id: 'bell_pepper', name: 'Papryka', aliases: ['Bell pepper'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'beans', name: 'Fasola', aliases: ['Beans'], category: 'Pantry', unit: 'g' },
  { id: 'bread', name: 'Pieczywo', aliases: ['Bread'], category: 'Grains & bakery', unit: 'g' },
  { id: 'broccoli', name: 'Brokuł', aliases: ['Broccoli', 'Brokuły'], category: 'Frozen', unit: 'g' },
  { id: 'blueberries', name: 'Borówki', aliases: ['Blueberries'], category: 'Frozen', unit: 'g' },
  { id: 'buckwheat', name: 'Kasza gryczana', aliases: ['Buckwheat'], category: 'Grains & bakery', unit: 'g' },
  { id: 'butter', name: 'Masło', aliases: ['Butter'], category: 'Meat & dairy', unit: 'g' },
  { id: 'canned_sardines', aliasIds: ['sardines'], name: 'Sardynki, po odsączeniu', aliases: ['Canned sardines', 'Sardynki z ośćmi, po odsączeniu'], category: 'Meat & dairy', unit: 'g' },
  { id: 'canned_tuna', aliasIds: ['tuna'], name: 'Tuńczyk w sosie własnym, odsączony', aliases: ['Canned tuna', 'Tuna', 'Tuńczyk w sosie własnym, po odsączeniu'], category: 'Meat & dairy', unit: 'g' },
  { id: 'carrot', name: 'Marchew', aliases: ['Carrot'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'cherries', name: 'Wiśnie mrożone', aliases: ['Frozen cherries'], category: 'Frozen', unit: 'g' },
  { id: 'chia_seeds', aliasIds: ['chia'], name: 'Nasiona chia', aliases: ['Chia seeds'], category: 'Pantry', unit: 'g' },
  { id: 'chicken', aliasIds: ['chicken_breast'], name: 'Pierś z kurczaka', aliases: ['Chicken breast', 'Pierś kurczaka'], category: 'Meat & dairy', unit: 'g' },
  { id: 'chicken_stock', name: 'Bulion drobiowy', aliases: ['Chicken stock'], category: 'Pantry', unit: 'ml' },
  { id: 'chickpeas', name: 'Ciecierzyca', aliases: ['Chickpeas', 'Ciecierzyca konserwowa, odsączona', 'Ciecierzyca po odsączeniu'], category: 'Pantry', unit: 'g' },
  { id: 'chives', name: 'Szczypiorek', aliases: ['Chives'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'cinnamon', name: 'Cynamon', aliases: ['Cinnamon'], category: 'Pantry', unit: 'g', gramsPerTsp: 2.6 },
  { id: 'cocoa', name: 'Kakao', aliases: ['Cocoa powder'], category: 'Pantry', unit: 'g' },
  { id: 'coconut_milk', aliasIds: ['light_coconut_milk'], name: 'Mleczko kokosowe', aliases: ['Coconut milk', 'Mleczko kokosowe light'], category: 'Pantry', unit: 'ml' },
  { id: 'cod', name: 'Dorsz', aliases: ['Cod'], category: 'Frozen', unit: 'g' },
  { id: 'corn', name: 'Kukurydza konserwowa, po odsączeniu', aliases: ['Corn', 'Kukurydza'], category: 'Pantry', unit: 'g' },
  { id: 'couscous', name: 'Kuskus', aliases: ['Couscous'], category: 'Grains & bakery', unit: 'g' },
  { id: 'cream_cheese_light', name: 'Serek kremowy lekki', aliases: ['Light cream cheese'], category: 'Meat & dairy', unit: 'g' },
  { id: 'crispbread', name: 'Pieczywo chrupkie żytnie', aliases: ['Rye crispbread'], category: 'Grains & bakery', unit: 'g' },
  { id: 'cottage_cheese', aliasIds: ['quark'], name: 'Twaróg półtłusty', aliases: ['Cottage cheese', 'Twaróg', 'Serek wiejski lekki'], category: 'Meat & dairy', unit: 'g' },
  { id: 'cottage_cheese_granular', name: 'Serek wiejski', aliases: ['Cottage cheese, granular'], category: 'Meat & dairy', unit: 'g' },
  { id: 'cucumber', name: 'Ogórek', aliases: ['Cucumber'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'curry', name: 'Pasta curry łagodna', aliases: ['Mild curry paste'], category: 'Pantry', unit: 'g' },
  { id: 'curry_powder', name: 'Przyprawa curry', aliases: ['Curry powder'], category: 'Pantry', unit: 'g' },
  { id: 'dill', name: 'Koperek', aliases: ['Dill'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'egg_whites', name: 'Białka jaj', aliases: ['Egg whites'], category: 'Meat & dairy', unit: 'g' },
  { id: 'eggs', aliasIds: ['egg'], name: 'Jajka', aliases: ['Eggs', 'Egg', 'Jajko'], category: 'Meat & dairy', unit: 'pcs' },
  { id: 'feta', name: 'Feta', aliases: ['Feta cheese'], category: 'Meat & dairy', unit: 'g' },
  { id: 'fish_sauce', name: 'Sos rybny', aliases: ['Fish sauce'], category: 'Pantry', unit: 'ml' },
  { id: 'garlic', name: 'Czosnek', aliases: ['Garlic'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'ginger', name: 'Imbir', aliases: ['Ginger'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'gochujang', name: 'Pasta gochujang', aliases: ['Gochujang'], category: 'Pantry', unit: 'g' },
  { id: 'green_beans', name: 'Fasolka szparagowa', aliases: ['Green beans'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'green_lentils', name: 'Soczewica zielona, sucha', aliases: ['Green lentils'], category: 'Pantry', unit: 'g' },
  { id: 'ground_flaxseed', name: 'Siemię lniane mielone', aliases: ['Ground flaxseed'], category: 'Pantry', unit: 'g' },
  { id: 'high_protein_yogurt', name: 'Jogurt wysokobiałkowy naturalny', aliases: ['High-protein plain yogurt'], category: 'Meat & dairy', unit: 'g' },
  { id: 'honey', name: 'Miód', aliases: ['Honey'], category: 'Pantry', unit: 'g' },
  { id: 'kefir', name: 'Kefir', aliases: ['Kefir'], category: 'Meat & dairy', unit: 'ml' },
  { id: 'lentils', name: 'Soczewica', aliases: ['Lentils'], category: 'Pantry', unit: 'g' },
  { id: 'lemon', name: 'Cytryna', aliases: ['Lemon'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'lettuce', name: 'Sałata', aliases: ['Lettuce'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'milk', name: 'Mleko', aliases: ['Milk', 'Mleko 2%'], category: 'Meat & dairy', unit: 'ml' },
  { id: 'mixed_berries', name: 'Owoce jagodowe', aliases: ['Mixed berries'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'mushrooms', name: 'Pieczarki', aliases: ['Mushrooms'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'mozzarella', name: 'Mozzarella light', aliases: ['Light mozzarella'], category: 'Meat & dairy', unit: 'g' },
  { id: 'oats', name: 'Płatki owsiane', aliases: ['Rolled oats'], category: 'Grains & bakery', unit: 'g' },
  { id: 'olive_oil', name: 'Oliwa z oliwek', aliases: ['Olive oil', 'Oliwa'], category: 'Pantry', unit: 'ml', gramsPerMl: 0.91 },
  { id: 'onion', name: 'Cebula', aliases: ['Onion'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'orange', name: 'Pomarańcza', aliases: ['Orange'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'parmesan', name: 'Parmezan', aliases: ['Parmesan'], category: 'Meat & dairy', unit: 'g' },
  { id: 'pasta', name: 'Makaron', aliases: ['Pasta'], category: 'Grains & bakery', unit: 'g' },
  { id: 'passata', name: 'Passata pomidorowa', aliases: ['Passata'], category: 'Pantry', unit: 'g' },
  { id: 'peanut_butter', name: 'Masło orzechowe', aliases: ['Peanut butter'], category: 'Pantry', unit: 'g' },
  { id: 'pork', name: 'Wieprzowina', aliases: ['Pork'], category: 'Meat & dairy', unit: 'g' },
  { id: 'potatoes', name: 'Ziemniaki', aliases: ['Potatoes'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'peach', name: 'Brzoskwinia', aliases: ['Peach'], category: 'Frozen', unit: 'g' },
  { id: 'pepper', name: 'Papryka', aliases: ['Pepper'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'pumpkin', name: 'Dynia', aliases: ['Pumpkin'], category: 'Frozen', unit: 'g' },
  { id: 'pumpkin_seeds', name: 'Pestki dyni', aliases: ['Pumpkin seeds'], category: 'Pantry', unit: 'g' },
  { id: 'radish', name: 'Rzodkiewka', aliases: ['Radish'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'raspberries', name: 'Maliny', aliases: ['Raspberries'], category: 'Frozen', unit: 'g' },
  { id: 'red_bell_pepper', name: 'Papryka czerwona', aliases: ['Red bell pepper'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'red_lentils', name: 'Czerwona soczewica', aliases: ['Red lentils', 'Soczewica czerwona, sucha'], category: 'Pantry', unit: 'g' },
  { id: 'rice', name: 'Ryż', aliases: ['Rice', 'Ryż suchy'], category: 'Grains & bakery', unit: 'g' },
  { id: 'rice_noodles', name: 'Makaron ryżowy', aliases: ['Rice noodles'], category: 'Grains & bakery', unit: 'g' },
  { id: 'rice_vinegar', name: 'Ocet ryżowy', aliases: ['Rice vinegar'], category: 'Pantry', unit: 'ml' },
  { id: 'roasted_almonds', name: 'Migdały prażone', aliases: ['Roasted almonds'], category: 'Pantry', unit: 'g' },
  { id: 'rye_bread', name: 'Chleb żytni', aliases: ['Rye bread'], category: 'Grains & bakery', unit: 'g' },
  { id: 'salmon', name: 'Łosoś', aliases: ['Salmon'], category: 'Meat & dairy', unit: 'g' },
  { id: 'sesame_oil', name: 'Olej sezamowy', aliases: ['Sesame oil'], category: 'Pantry', unit: 'ml' },
  { id: 'sesame_seeds', name: 'Sezam', aliases: ['Sesame seeds'], category: 'Pantry', unit: 'g' },
  { id: 'shrimp', name: 'Krewetki obrane', aliases: ['Peeled shrimp'], category: 'Frozen', unit: 'g' },
  { id: 'skyr', name: 'Skyr naturalny', aliases: ['Plain skyr'], category: 'Meat & dairy', unit: 'g' },
  { id: 'spinach', name: 'Szpinak', aliases: ['Spinach'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'stock', name: 'Bulion o obniżonej zawartości soli', aliases: ['Low-sodium stock'], category: 'Pantry', unit: 'ml' },
  { id: 'sriracha', name: 'Sriracha', aliases: ['Sriracha'], category: 'Pantry', unit: 'ml' },
  { id: 'strawberries', name: 'Truskawki', aliases: ['Strawberries'], category: 'Frozen', unit: 'g' },
  { id: 'soy_sauce', name: 'Sos sojowy', aliases: ['Soy sauce', 'Sos sojowy o obniżonej zawartości soli'], category: 'Pantry', unit: 'ml' },
  { id: 'sunflower_seeds', name: 'Pestki słonecznika', aliases: ['Sunflower seeds'], category: 'Pantry', unit: 'g' },
  { id: 'sweet_potato', name: 'Batata', aliases: ['Sweet potato'], category: 'Fruit & vegetables', unit: 'g' },
  { id: 'tofu', name: 'Tofu naturalne', aliases: ['Plain tofu'], category: 'Meat & dairy', unit: 'g' },
  { id: 'tomato', name: 'Pomidor', aliases: ['Tomato'], category: 'Fruit & vegetables', unit: 'g', gramsPerPiece: 120 },
  { id: 'tortilla', name: 'Tortilla', aliases: ['Tortilla pszenna'], category: 'Grains & bakery', unit: 'g' },
  { id: 'turkey', name: 'Indyk', aliases: ['Turkey', 'Mięso mielone z indyka'], category: 'Meat & dairy', unit: 'g' },
  { id: 'wheat_flour', name: 'Mąka pszenna', aliases: ['Wheat flour'], category: 'Grains & bakery', unit: 'g' },
  { id: 'wholegrain_bread', name: 'Chleb pełnoziarnisty', aliases: ['Wholegrain bread', 'Pieczywo pełnoziarniste'], category: 'Grains & bakery', unit: 'g' },
  { id: 'wholegrain_pasta', name: 'Makaron pełnoziarnisty', aliases: ['Wholegrain pasta', 'Makaron pełnoziarnisty, suchy'], category: 'Grains & bakery', unit: 'g' },
  { id: 'yogurt', aliasIds: ['plain_yogurt'], name: 'Jogurt naturalny', aliases: ['Plain yogurt'], category: 'Meat & dairy', unit: 'g' },
  { id: 'zucchini', name: 'Cukinia', aliases: ['Zucchini'], category: 'Fruit & vegetables', unit: 'g' },
] satisfies ProductDefinition[];

export const PRODUCT_BY_ID = new Map(PRODUCT_CATALOG.flatMap(product => [product.id, ...(product.aliasIds ?? [])].map(id => [id, product] as const)));
export const canonicalProductId = (id: string) => PRODUCT_BY_ID.get(id)?.id ?? id;

const normalized = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim();
export function searchProducts(query: string) {
  const term = normalized(query);
  return PRODUCT_CATALOG.filter(product => !term || [product.name, ...(product.aliases ?? [])].some(name => normalized(name).includes(term)));
}

export function toCatalogQuantity(quantity: number, unit: Unit, target: ProductDefinition['unit'], product?: ProductDefinition): number | undefined {
  if (target === 'ml' && unit === 'tsp') return quantity * 5;
  if (target === 'ml' && unit === 'tbsp') return quantity * 15;
  if (product?.gramsPerTsp && target === 'g' && unit === 'tsp') return quantity * product.gramsPerTsp;
  if (product?.gramsPerTsp && target === 'g' && unit === 'tbsp') return quantity * product.gramsPerTsp * 3;
  if (product?.gramsPerPiece && target === 'g' && unit === 'pcs') return quantity * product.gramsPerPiece;
  if (product?.gramsPerPiece && target === 'pcs' && unit === 'g') return quantity / product.gramsPerPiece;
  if (product?.gramsPerMl && target === 'ml' && unit === 'g') return quantity / product.gramsPerMl;
  if (product?.gramsPerMl && target === 'g' && unit === 'ml') return quantity * product.gramsPerMl;
  const baseUnit = unit === 'kg' ? 'g' : unit === 'l' ? 'ml' : unit;
  const baseQuantity = unit === 'kg' ? quantity * 1000 : unit === 'l' ? quantity * 1000 : quantity;
  return baseUnit === target ? baseQuantity : undefined;
}
