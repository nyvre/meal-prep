import { useMemo, useState } from 'react';
import { PRODUCT_CATEGORIES, type MealPlan, type Unit } from '../types/mealPlan';
import { calculateAvailability, fromBase, toBase } from '../services/shopping';

type ShoppingPageProps = {
  plan: MealPlan;
  available: Record<string, number>;
  onChange: (shopping: Record<string, number>) => void;
};

export function ShoppingPage({ plan, available, onChange }: ShoppingPageProps) {
  const state = useMemo(
    () => calculateAvailability(plan, available),
    [plan, available],
  );
  const [draft, setDraft] = useState<Record<string, string>>({});
  const groups = PRODUCT_CATEGORIES.map(category => ({
    category,
    products: state.products.filter(product => product.category === category),
  })).filter(group => group.products.length > 0);

  function updateAvailable(productId: string, value: string, unit: Unit) {
    setDraft((current) => ({ ...current, [productId]: value }));
    const quantity = Number(value);
    if (value !== '' && Number.isFinite(quantity) && quantity >= 0) {
      onChange({
        ...available,
        [productId]: toBase(quantity, unit).quantity,
      });
    }
  }

  return (
    <main>
      <h1 className="shopping-heading">Shopping list</h1>
      <p className="shopping-intro">
        Check off what you have, or enter the amount on hand.
      </p>

      {groups.map(group => <section className="shopping-category" key={group.category}>
        <h2>{group.category}</h2>
        {group.products.map((product) => {
        const have = available[product.productId] ?? 0;
        const complete = have >= product.required;
        const displayedAmount =
          draft[product.productId] ?? String(fromBase(have, product.unit));

        return (
          <section className="shopping-item" key={product.productId}>
            <input
              aria-label={`Mark ${product.name} as ${complete ? 'needed' : 'complete'}`}
              type="checkbox"
              checked={complete}
              onChange={(event) =>
                onChange({
                  ...available,
                  [product.productId]: event.target.checked
                    ? product.required
                    : 0,
                })
              }
            />
            <b>{product.name}</b>
            <span>
              Need {formatQuantity(product.required)} {product.unit}
            </span>

            <label>
              <span className="on-hand-copy">
                On hand
                <small>{complete ? 'You have enough' : `${formatQuantity(product.required - have)} ${product.unit} still needed`}</small>
              </span>
              <input
                aria-label={`${product.name} amount on hand in ${product.unit}`}
                type="number"
                min="0"
                inputMode="decimal"
                value={displayedAmount}
                onChange={(event) =>
                  updateAvailable(
                    product.productId,
                    event.target.value,
                    product.unit,
                  )
                }
                onBlur={() =>
                  setDraft((current) => {
                    const next = { ...current };
                    delete next[product.productId];
                    return next;
                  })
                }
              />
            </label>
          </section>
        );
        })}
      </section>)}
    </main>
  );
}

function formatQuantity(quantity: number) {
  return Number(quantity.toFixed(2)).toLocaleString('en-US');
}
