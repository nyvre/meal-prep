import { useMemo, useState, type KeyboardEvent } from 'react';
import { PRODUCT_CATEGORIES, type PantryItem, type ProductCategory } from '../types/mealPlan';
import { PRODUCT_BY_ID, searchProducts } from '../data/products';
import { fromBase } from '../services/shopping';

type PantryPageProps = {
  items: PantryItem[];
  legacyUnsupportedIds: string[];
  onAdd: (productId: string) => void;
  onQuantityChange: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
};

export function PantryPage({ items, legacyUnsupportedIds, onAdd, onQuantityChange, onRemove }: PantryPageProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const existing = new Set(items.map(item => item.productId));
  const matches = useMemo(() => searchProducts(query).filter(product => !existing.has(product.id)), [query, items]);
  const groups = PRODUCT_CATEGORIES.map(category => ({
    category,
    items: items.map(item => ({ item, product: PRODUCT_BY_ID.get(item.productId) })).filter(({ product }) => product?.category === category),
  })).filter(group => group.items.length > 0);

  function choose(productId: string) {
    onAdd(productId);
    setQuery('');
    setOpen(false);
    setActiveIndex(0);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex(index => Math.min(index + 1, Math.max(0, matches.length - 1)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex(index => Math.max(index - 1, 0));
    } else if (event.key === 'Enter' && open && matches[activeIndex]) {
      event.preventDefault();
      choose(matches[activeIndex].id);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <main>
      <h1>Pantry</h1>
      <p className="shopping-intro">Add products you keep on hand. Units are set by the app catalog.</p>
      {legacyUnsupportedIds.length > 0 && <p className="pantry-warning">Some old on-hand amounts could not be moved because the app does not have product definitions for: {legacyUnsupportedIds.join(', ')}. Those amounts remain in the old plan data.</p>}
      <div className="product-picker">
        <label htmlFor="pantry-product-search">Add a product</label>
        <input
          id="pantry-product-search"
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls="pantry-product-options"
          autoComplete="off"
          placeholder="Type a product name, e.g. mió"
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={handleKeyDown}
          onChange={event => { setQuery(event.target.value); setOpen(true); setActiveIndex(0); }}
        />
        {open && <div className="product-options-wrap">
          <ul id="pantry-product-options" className="product-options" role="listbox">
            {matches.map((product, index) => <li key={product.id} role="presentation">
              <button type="button" role="option" aria-selected={index === activeIndex} onMouseDown={event => event.preventDefault()} onClick={() => choose(product.id)}>
                <span>{product.name}</span><small>{product.category} · {product.unit}</small>
              </button>
            </li>)}
            {matches.length === 0 && <li className="product-no-match">{searchProducts(query).some(product => existing.has(product.id)) ? 'Already in Pantry' : 'No catalog match. Ask for an app update to add this product.'}</li>}
          </ul>
        </div>}
      </div>
      {groups.length === 0 && <p className="pantry-empty">Your Pantry is empty. Search above to add a product.</p>}
      {groups.map(group => <section className="shopping-category" key={group.category as ProductCategory}>
        <h2>{group.category}</h2>
        {group.items.map(({ item, product }) => product && <section className="pantry-item" key={item.productId}>
          <div className="pantry-item-title"><b>{product.name}</b><small>{product.unit}</small></div>
          <label>
            <span>On hand</span>
            <input
              aria-label={`${product.name} amount in Pantry (${product.unit})`}
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              value={draft[item.productId] ?? String(fromBase(item.quantity, product.unit))}
              onChange={event => {
                setDraft(current => ({ ...current, [item.productId]: event.target.value }));
              }}
              onBlur={() => {
                const value = draft[item.productId];
                const quantity = Number(value);
                if (value !== undefined && value !== '' && Number.isFinite(quantity) && quantity >= 0) onQuantityChange(item.productId, quantity);
                setDraft(current => { const next = { ...current }; delete next[item.productId]; return next; });
              }}
            />
          </label>
          <button type="button" className="pantry-remove" onClick={() => onRemove(item.productId)}>Remove</button>
        </section>)}
      </section>)}
    </main>
  );
}
