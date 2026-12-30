import { useEffect, useMemo, useState } from 'react';
import packageJson from '../package.json';
import { deletePantryItem, deletePlan, deleteSharedShoppingList, getSettings, initializePantry, listPantry, listPlans, listSharedShoppingLists, processElapsedDays, savePlan, saveSettings, saveSharedShoppingList, setPantryQuantity } from './database/db';
import type { MealPlan, PantryItem, SharedShoppingList, StoredPlan } from './types/mealPlan';
import type { PlanWarning } from './services/validation';
import { findOverlappingPlanDates, parseMealPlanJson } from './services/validation';
import { MealPlanPage } from './pages/MealPlanPage';
import { PantryPage } from './pages/PantryPage';
import { ShoppingPage } from './pages/ShoppingPage';
import { planDateRangeLabel } from './services/dates';

export function App() {
  const [plans, setPlans] = useState<StoredPlan[]>([]);
  const [active, setActive] = useState<StoredPlan>();
  const [pantry, setPantry] = useState<PantryItem[]>([]);
  const [sharedLists, setSharedLists] = useState<SharedShoppingList[]>([]);
  const [legacyUnsupportedIds, setLegacyUnsupportedIds] = useState<string[]>([]);
  const [tab, setTab] = useState<'plan' | 'shop' | 'pantry' | 'settings'>('plan');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<MealPlan>();
  const [previewWarnings, setPreviewWarnings] = useState<PlanWarning[]>([]);
  const available = useMemo(() => Object.fromEntries(pantry.map(item => [item.productId, item.quantity])), [pantry]);
  const datedPlans = useMemo(() => [...plans].sort((a, b) => a.plan.weekStartsOn.localeCompare(b.plan.weekStartsOn)), [plans]);
  const activePlanIndex = active ? datedPlans.findIndex(plan => plan.id === active.id) : -1;

  useEffect(() => {
    let mounted = true;
    let timer: number | undefined;

    const refresh = async () => {
      await processElapsedDays();
      if (!mounted) return;
      setPlans(await listPlans());
      setPantry(await listPantry());
      setSharedLists(await listSharedShoppingLists());
    };

    const load = async () => {
      const existingPlans = await listPlans();
      const settings = await getSettings();
      const selection = existingPlans.find(plan => plan.id === settings.activePlanId) ?? existingPlans[0];
      if (selection && selection.id !== settings.activePlanId) await saveSettings({ activePlanId: selection.id });
      await initializePantry();
      await processElapsedDays();
      if (!mounted) return;
      setPlans(await listPlans());
      setActive(selection);
      setPantry(await listPantry());
      setSharedLists(await listSharedShoppingLists());
      const updatedSettings = await getSettings();
      setLegacyUnsupportedIds(updatedSettings.pantryLegacyUnsupportedIds ?? []);
    };

    const scheduleMidnight = () => {
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 25);
      timer = window.setTimeout(() => {
        void refresh().finally(() => { if (mounted) scheduleMidnight(); });
      }, Math.max(100, next.getTime() - now.getTime()));
    };

    const onResume = () => {
      if (document.visibilityState === 'visible') void refresh();
    };

    void load().then(scheduleMidnight).catch(reason => setError(`Pantry could not be loaded: ${String(reason)}`));
    window.addEventListener('focus', onResume);
    document.addEventListener('visibilitychange', onResume);
    return () => {
      mounted = false;
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener('focus', onResume);
      document.removeEventListener('visibilitychange', onResume);
    };
  }, []);

  async function choose(plan: StoredPlan) {
    setActive(plan);
    setTab('plan');
    await saveSettings({ activePlanId: plan.id, language: 'en' });
  }

  function navigatePlan(direction: -1 | 1) {
    const destination = datedPlans[activePlanIndex + direction];
    if (destination) void choose(destination);
  }

  async function importFile(file: File) {
    const result = parseMealPlanJson(await file.text());
    if (!result.data) {
      setError(result.errors.map(issue => `${issue.path}: ${issue.message}`).join('\n'));
      setPreview(undefined);
      setPreviewWarnings([]);
      return;
    }
    const storedPlans = await listPlans();
    const overlaps = findOverlappingPlanDates(result.data, storedPlans);
    if (overlaps.length) {
      setError(overlaps.map(overlap => `This plan overlaps “${overlap.planName}” on ${overlap.dates.join(', ')}. Delete the existing plan before importing another plan for those dates.`).join('\n'));
      setPreview(undefined);
      setPreviewWarnings([]);
      return;
    }
    setPreview(result.data);
    setPreviewWarnings(result.warnings);
    setError('');
  }

  async function confirmImport() {
    if (!preview) return;
    const stored: StoredPlan = { id: crypto.randomUUID(), plan: preview, shopping: {}, importedAt: Date.now() };
    await savePlan(stored);
    setPlans(await listPlans());
    await choose(stored);
    setPreview(undefined);
    setPreviewWarnings([]);
  }

  async function updatePantry(productId: string, quantity: number) {
    await setPantryQuantity(productId, quantity);
    setPantry(await listPantry());
  }

  async function importSharedList(incoming: Omit<SharedShoppingList, 'importedAt' | 'updatedAt'>) {
    const existing = sharedLists.find(list => list.listId === incoming.listId);
    const stored: SharedShoppingList = { ...incoming, importedAt: existing?.importedAt ?? Date.now(), updatedAt: Date.now() };
    await saveSharedShoppingList(stored);
    setSharedLists(await listSharedShoppingLists());
  }

  async function removeSharedList(listId: string) {
    await deleteSharedShoppingList(listId);
    setSharedLists(await listSharedShoppingLists());
  }

  async function addPantryProduct(productId: string) {
    if (pantry.some(item => item.productId === productId)) return;
    await setPantryQuantity(productId, 0);
    setPantry(await listPantry());
  }

  async function removePantryProduct(productId: string) {
    await deletePantryItem(productId);
    setPantry(await listPantry());
  }

  async function removePlan(plan: StoredPlan) {
    if (!window.confirm('Delete this meal plan? Pantry stock will stay.')) return;
    await deletePlan(plan.id);
    const remaining = await listPlans();
    setPlans(remaining);
    if (active?.id === plan.id) {
      const next = remaining[0];
      setActive(next);
      await saveSettings({ activePlanId: next?.id ?? null });
    }
  }

  async function renamePlan(plan: StoredPlan, name: string) {
    const updated = { ...plan, plan: { ...plan.plan, name } };
    await savePlan(updated);
    setPlans(await listPlans());
    if (active?.id === plan.id) setActive(updated);
  }

  return <>
    <header className="top">
      <b className="brand"><span className="brand-mark">◒</span>Meal Prep</b>
      <button className="icon-button" aria-label="Open settings" onClick={() => setTab('settings')}>⚙</button>
    </header>
    {tab === 'plan' && (active
      ? <MealPlanPage plan={active.plan} available={available} canGoPrevious={activePlanIndex > 0} canGoNext={activePlanIndex >= 0 && activePlanIndex < datedPlans.length - 1} onPrevious={() => navigatePlan(-1)} onNext={() => navigatePlan(1)} />
      : <EmptyState onImport={() => setTab('settings')} />)}
    {tab === 'shop' && (active
      ? <ShoppingPage plan={active.plan} available={available} sharedLists={sharedLists} onQuantityChange={updatePantry} onImportSharedList={importSharedList} onRemoveSharedList={removeSharedList} />
      : <EmptyState onImport={() => setTab('settings')} />)}
    {tab === 'pantry' && <PantryPage items={pantry} legacyUnsupportedIds={legacyUnsupportedIds} onAdd={addPantryProduct} onQuantityChange={updatePantry} onRemove={removePantryProduct} />}
    {tab === 'settings' && <Settings plans={plans} choose={choose} remove={removePlan} rename={renamePlan} importFile={importFile} />}
    <nav className="bottom-nav" aria-label="Main navigation">
      <NavButton label="Plan" icon="▦" active={tab === 'plan'} onClick={() => setTab('plan')} />
      <NavButton label="Shopping" icon="⌑" active={tab === 'shop'} onClick={() => setTab('shop')} />
      <NavButton label="Pantry" icon="▤" active={tab === 'pantry'} onClick={() => setTab('pantry')} />
      <NavButton label="Settings" icon="⚙" active={tab === 'settings'} onClick={() => setTab('settings')} />
    </nav>
    {error && <pre className="error" role="alert">{error}</pre>}
    {preview && <div className="modal"><article>
      <h2>Import plan for {planDateRangeLabel(preview.weekStartsOn)}?</h2>
      <p>{preview.days.length} days in this plan.</p>
      {previewWarnings.length > 0 && <div className="import-warnings"><b>Pantry tracking warnings</b><ul>{previewWarnings.map(warning => <li key={warning.productId}>{warning.message}</li>)}</ul></div>}
      <button onClick={() => { setPreview(undefined); setPreviewWarnings([]); }}>Cancel</button>
      <button onClick={confirmImport}>Save plan</button>
    </article></div>}
  </>;
}

function NavButton({ label, icon, active, onClick }: { label: string; icon: string; active: boolean; onClick: () => void }) {
  return <button className={active ? 'active' : ''} aria-current={active ? 'page' : undefined} onClick={onClick}><span>{icon}</span><small>{label}</small></button>;
}

function EmptyState({ onImport }: { onImport: () => void }) {
  return <main><h1>No meal plan selected</h1><p>Import a meal plan in Settings to see weekly meals and shopping needs.</p><button className="upload" onClick={onImport}>Open Settings</button></main>;
}

function Settings({ plans, choose, remove, rename, importFile }: {
  plans: StoredPlan[];
  choose: (plan: StoredPlan) => void;
  remove: (plan: StoredPlan) => void;
  rename: (plan: StoredPlan, name: string) => void;
  importFile: (file: File) => void;
}) {
  return <main>
    <h1>Settings</h1>
    <label className="upload">＋ Import JSON file<input type="file" accept="application/json,.json" onChange={event => event.target.files?.[0] && importFile(event.target.files[0])} /></label>
    <h2>Your meal plans</h2>
    {plans.length === 0 && <p>No plans imported yet.</p>}
    {plans.map(plan => <section className="row" key={plan.id}>
      <button onClick={() => choose(plan)}>{planDateRangeLabel(plan.plan.weekStartsOn)}</button>
      <button onClick={() => rename(plan, window.prompt('Plan note', plan.plan.name) ?? plan.plan.name)}>Edit note</button>
      <button onClick={() => remove(plan)}>Delete</button>
    </section>)}
    <p className="app-version">Version {packageJson.version}</p>
  </main>;
}
