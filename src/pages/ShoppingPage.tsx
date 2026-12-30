import { useMemo, useState } from 'react';
import { PRODUCT_CATEGORIES, type MealPlan } from '../types/mealPlan';
import { calculateAvailability, fromBase } from '../services/shopping';
import { localDateKey } from '../services/dates';

type ShoppingPageProps = {
  plan: MealPlan;
  available: Record<string, number>;
  onQuantityChange: (productId: string, quantity: number) => void;
};

export function ShoppingPage({ plan, available, onQuantityChange }: ShoppingPageProps) {
  const today = localDateKey();
  const state = useMemo(() => calculateAvailability(plan, available, today), [plan, available, today]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const groups = PRODUCT_CATEGORIES.map(category => ({
    category,
    products: state.products.filter(product => product.category === category),
  })).filter(group => group.products.length > 0);

  function updateAvailable(productId: string, value: string) {
    setDraft(current => ({ ...current, [productId]: value }));
    const quantity = Number(value);
    if (value !== '' && Number.isFinite(quantity) && quantity >= 0) {
      const product = state.products.find(item => item.productId === productId);
      if (product && product.tracked) onQuantityChange(productId, quantity);
    }
  }

  return (
    <main>
      <h1 className="shopping-heading">Shopping list</h1>
      <p className="shopping-intro">Only today’s and upcoming meals are included. Pantry amounts are shared with the Pantry tab.</p>
      {groups.length === 0 && <p>There are no upcoming ingredients in this plan.</p>}
      {groups.map(group => <section className="shopping-category" key={group.category}>
        <h2>{group.category}</h2>
        {group.products.map(product => {
          const have = product.tracked ? available[product.productId] ?? 0 : 0;
          const complete = product.tracked && have >= product.required;
          const displayedAmount = draft[product.productId] ?? String(fromBase(have, product.unit));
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
                onBlur={() => setDraft(current => { const next = { ...current }; delete next[product.productId]; return next; })}
              />
            </label>
          </section>;
        })}
      </section>)}
    </main>
  );
}

function formatQuantity(quantity: number) {
  return Number(quantity.toFixed(2)).toLocaleString('en-US');
}
