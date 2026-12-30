import { useEffect, useMemo, useState } from 'react';
import { PRODUCT_CATEGORIES, type MealPlan, type SharedShoppingList } from '../types/mealPlan';
import { calculateAvailability, fromBase } from '../services/shopping';
import { localDateKey } from '../services/dates';
import { getShareDeviceId } from '../services/sharedShopping';
import { SharedShoppingPanel } from './SharedShoppingPanel';

type ShoppingPageProps = {
  plan: MealPlan;
  available: Record<string, number>;
  sharedLists: SharedShoppingList[];
  householdLists?: SharedShoppingList[];
  householdId?: string;
  sourceName: string;
  onPublishHouseholdList: (weekStartsOn: string, items: SharedShoppingList['items']) => Promise<void>;
  onQuantityChange: (productId: string, quantity: number) => void;
  onImportSharedList: (list: Omit<SharedShoppingList, 'importedAt' | 'updatedAt'>) => Promise<void>;
  onRemoveSharedList: (listId: string) => Promise<void>;
};

export function ShoppingPage({ plan, available, sharedLists, householdLists, householdId, sourceName, onPublishHouseholdList, onQuantityChange, onImportSharedList, onRemoveSharedList }: ShoppingPageProps) {
  const today = localDateKey();
  const ranges = useMemo(() => makeDateRanges(plan, today), [plan, today]);
  const [rangeId, setRangeId] = useState('whole');
  const [section, setSection] = useState<'mine' | 'shared'>('mine');
  const selectedRange = ranges.find(range => range.id === rangeId) ?? ranges[0];
  const state = useMemo(() => calculateAvailability(plan, available, selectedRange.startDate, selectedRange.endDate), [plan, available, selectedRange]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const groups = PRODUCT_CATEGORIES.map(category => ({
    category,
    products: state.products.filter(product => product.category === category),
  })).filter(group => group.products.length > 0);
  const shareDeviceId = useMemo(() => getShareDeviceId(), []);
  const ownItems = useMemo(() => state.products.flatMap(product => {
    const have = product.tracked ? available[product.productId] ?? 0 : 0;
    const quantity = Math.max(0, product.required - have);
    return quantity > 0 ? [{
      productId: product.productId,
      name: product.name,
      quantity,
      unit: product.unit,
      category: product.category,
      dates: [...new Set(product.allocations.map(allocation => allocation.date))].sort(),
    }] : [];
  }), [available, state]);

  useEffect(() => {
    if (!householdId) return;
    void onPublishHouseholdList(plan.weekStartsOn, ownItems).catch(() => undefined);
  }, [householdId, onPublishHouseholdList, ownItems, plan.weekStartsOn]);

  function updateAvailable(productId: string, value: string) {
    setDraft(current => ({ ...current, [productId]: value }));
  }

  return (
    <main>
      <h1 className="shopping-heading">Shopping list</h1>
      <p className="shopping-intro">Only today’s and upcoming meals are included. Pantry amounts are shared with the Pantry tab.</p>
      <div className="shopping-subtabs" role="tablist" aria-label="Shopping lists">
        <button type="button" role="tab" aria-selected={section === 'mine'} className={section === 'mine' ? 'selected' : ''} onClick={() => setSection('mine')}>My shopping</button>
        <button type="button" role="tab" aria-selected={section === 'shared'} className={section === 'shared' ? 'selected' : ''} onClick={() => setSection('shared')}>Shared shopping</button>
      </div>
      {section === 'shared' && <>
        <label className="shopping-date-filter">
          <span>Show meals</span>
          <select aria-label="Choose shared shopping date range" value={selectedRange.id} onChange={event => setRangeId(event.target.value)}>
            {ranges.map(range => <option key={range.id} value={range.id}>{range.label}</option>)}
          </select>
        </label>
        <SharedShoppingPanel
          ownItems={ownItems}
          ownSourceId={shareDeviceId}
          sourceName={sourceName}
          weekStartsOn={plan.weekStartsOn}
          lists={householdLists ?? sharedLists}
          cloudSync={Boolean(householdId)}
          onImport={onImportSharedList}
          onRemove={onRemoveSharedList}
        />
      </>}
      {section === 'mine' && <>
      <label className="shopping-date-filter">
        <span>Show meals</span>
        <select aria-label="Choose shopping list date range" value={selectedRange.id} onChange={event => setRangeId(event.target.value)}>
          {ranges.map(range => <option key={range.id} value={range.id}>{range.label}</option>)}
        </select>
      </label>
      {groups.length === 0 && <p>There are no upcoming ingredients in this plan.</p>}
      {groups.map(group => <section className="shopping-category" key={group.category}>
        <h2>{group.category}</h2>
        {group.products.map(product => {
          const have = product.tracked ? available[product.productId] ?? 0 : 0;
          const complete = product.tracked && have >= product.required;
          const displayedAmount = draft[product.productId] ?? String(fromBase(have, product.unit));
          const plannedDates = [...new Set(product.allocations.map(allocation => allocation.date))].map(formatDate);
          return <section className="shopping-item" key={product.productId}>
            <input
              aria-label={`Mark ${product.name} as ${complete ? 'needed' : 'complete'}`}
              type="checkbox"
              checked={complete}
              disabled={!product.tracked}
              onChange={event => onQuantityChange(product.productId, event.target.checked ? product.required : 0)}
            />
            <b>{product.name}</b>
            <span>Need {formatQuantity(product.required)} {product.unit}</span>
            <small className="shopping-dates">For {plannedDates.join(' · ')}</small>
            <label>
              <span className="on-hand-copy">
                On hand
                <small>{!product.tracked ? 'Not tracked: update app catalog' : complete ? 'You have enough' : `${formatQuantity(product.required - have)} ${product.unit} still needed`}</small>
              </span>
              <input
                aria-label={`${product.name} amount on hand in ${product.unit}`}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                disabled={!product.tracked}
                value={displayedAmount}
                onChange={event => updateAvailable(product.productId, event.target.value)}
                onBlur={() => {
                  const value = draft[product.productId];
                  const quantity = Number(value);
                  if (value !== undefined && value !== '' && Number.isFinite(quantity) && quantity >= 0) onQuantityChange(product.productId, quantity);
                  setDraft(current => { const next = { ...current }; delete next[product.productId]; return next; });
                }}
              />
            </label>
          </section>;
        })}
      </section>)}
      </>}
    </main>
  );
}

type DateRangeOption = { id: string; label: string; startDate: string; endDate: string };

function makeDateRanges(plan: MealPlan, today: string): DateRangeOption[] {
  const dates = plan.days.flatMap(day => day && day.date >= today ? [day.date] : []).sort();
  const lastDate = dates[dates.length - 1] ?? today;
  const tomorrow = addDays(today, 1);
  const candidates: DateRangeOption[] = [
    { id: 'whole', label: 'Whole week', startDate: today, endDate: lastDate },
    { id: 'today', label: 'Today only', startDate: today, endDate: today },
  ];
  if (tomorrow <= lastDate) {
    candidates.push({ id: 'tomorrow', label: 'Tomorrow only', startDate: tomorrow, endDate: tomorrow });
  }
  for (const [days, label] of [[3, 'Next 3 days'], [7, 'Next 7 days']] as const) {
    const endDate = addDays(today, days - 1) < lastDate ? addDays(today, days - 1) : lastDate;
    candidates.push({ id: `next-${days}`, label, startDate: today, endDate });
  }
  for (const date of dates.filter(date => date > today)) {
    candidates.push({ id: `today-${date}`, label: `Today through ${formatDate(date)}`, startDate: today, endDate: date });
  }
  if (tomorrow <= lastDate) {
    for (const date of dates.filter(date => date > tomorrow)) {
      candidates.push({ id: `tomorrow-${date}`, label: `Tomorrow through ${formatDate(date)}`, startDate: tomorrow, endDate: date });
    }
  }

  const seenRanges = new Set<string>();
  return candidates.filter(range => {
    const key = `${range.startDate}:${range.endDate}`;
    if (seenRanges.has(key)) return false;
    seenRanges.add(key);
    return true;
  });
}

function addDays(date: string, amount: number) {
  const value = new Date(`${date}T12:00:00`);
  value.setDate(value.getDate() + amount);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatQuantity(quantity: number) {
  return Number(quantity.toFixed(2)).toLocaleString('en-US');
}
