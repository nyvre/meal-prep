import type { MealPlan, MealSlot, Unit } from '../types/mealPlan';
import { MEAL_SLOTS } from '../types/mealPlan';
const units: Unit[] = ['g','kg','ml','l','szt.','łyżeczka','łyżka'];
type Issue = { path: string; message: string };
const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
export function validateMealPlan(input: unknown): { data?: MealPlan; errors: Issue[] } {
  const errors: Issue[] = [];
  const add = (path: string, message: string) => errors.push({ path, message });
  if (!obj(input)) return { errors: [{ path: '$', message: 'Plan musi być obiektem JSON.' }] };
  for (const k of ['name','weekStartsOn','days']) if (!(k in input)) add(`$.${k}`, 'To pole jest wymagane.');
  if (typeof input.name !== 'string' || !input.name.trim()) add('$.name', 'Wpisz nazwę planu.');
  const validDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0,10) === v;
  if (!validDate(input.weekStartsOn)) add('$.weekStartsOn', 'Użyj daty YYYY-MM-DD.');
  if (!Array.isArray(input.days) || input.days.length !== 7) add('$.days', 'Plan musi zawierać dokładnie 7 dni.');
  const seenProducts = new Map<string,string>();
  if (Array.isArray(input.days)) input.days.forEach((day, di) => {
    const p = `$.days[${di}]`;
    if (!obj(day)) { add(p, 'Dzień musi być obiektem.'); return; }
    if (!validDate(day.date)) add(`${p}.date`, 'Użyj daty YYYY-MM-DD.');
    else if (validDate(input.weekStartsOn) && Date.parse(`${day.date}T00:00Z`) !== Date.parse(`${input.weekStartsOn}T00:00Z`) + di * 86400000) add(`${p}.date`, 'Daty muszą następować kolejno od weekStartsOn.');
    if (!obj(day.meals)) { add(`${p}.meals`, 'Wymagany obiekt posiłków.'); return; }
    for (const slot of MEAL_SLOTS as MealSlot[]) {
      const m = day.meals[slot], mp = `${p}.meals.${slot}`;
      if (m === null) continue;
      if (!obj(m)) { add(mp, 'Posiłek musi być obiektem albo null.'); continue; }
      if (typeof m.name !== 'string' || !m.name.trim()) add(`${mp}.name`, 'Wymagana nazwa.');
      if (!Array.isArray(m.ingredients)) add(`${mp}.ingredients`, 'Wymagana lista składników.');
      else m.ingredients.forEach((ing, ii) => {
        const ip = `${mp}.ingredients[${ii}]`;
        if (!obj(ing)) { add(ip, 'Składnik musi być obiektem.'); return; }
        if (typeof ing.productId !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(ing.productId)) add(`${ip}.productId`, 'ID używa małych liter, cyfr i łączników.');
        if (typeof ing.name !== 'string' || !ing.name.trim()) add(`${ip}.name`, 'Wymagana nazwa produktu.');
        if (typeof ing.quantity !== 'number' || !Number.isFinite(ing.quantity) || ing.quantity <= 0) add(`${ip}.quantity`, 'Ilość musi być liczbą większą od zera.');
        if (!units.includes(ing.unit as Unit)) add(`${ip}.unit`, `Dozwolone jednostki: ${units.join(', ')}.`);
        if (typeof ing.productId === 'string' && typeof ing.name === 'string') {
          const previous = seenProducts.get(ing.productId);
          if (previous && previous.toLocaleLowerCase() !== ing.name.trim().toLocaleLowerCase()) add(`${ip}.productId`, `ID produktu ma już nazwę „${previous}”.`);
          else seenProducts.set(ing.productId, ing.name.trim());
        }
      });
      if (!Array.isArray(m.instructions) || m.instructions.some(s => typeof s !== 'string' || !s.trim())) add(`${mp}.instructions`, 'Wymagana lista niepustych instrukcji.');
      if (!Number.isInteger(m.preparationMinutes) || (m.preparationMinutes as number) < 0) add(`${mp}.preparationMinutes`, 'Czas musi być nieujemną liczbą całkowitą.');
      if (!obj(m.nutrition)) add(`${mp}.nutrition`, 'Wymagane wartości odżywcze.');
      else for (const n of ['calories','protein','carbohydrates','fat']) if (typeof m.nutrition[n] !== 'number' || !Number.isFinite(m.nutrition[n] as number) || (m.nutrition[n] as number) < 0) add(`${mp}.nutrition.${n}`, 'Wymagana nieujemna liczba.');
    }
  });
  if (errors.length) return { errors };
  return { data: input as unknown as MealPlan, errors };
}
export function parseMealPlanJson(text: string) { try { return validateMealPlan(JSON.parse(text)); } catch (e) { return { errors: [{ path: '$', message: `Nieprawidłowy JSON: ${e instanceof Error ? e.message : 'błąd składni'}` }] }; } }
