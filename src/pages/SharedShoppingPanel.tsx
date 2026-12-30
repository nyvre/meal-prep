import type { IScannerControls } from '@zxing/browser';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PRODUCT_CATEGORIES, type SharedShoppingList, type SharedShoppingProduct } from '../types/mealPlan';
import { makeSharedShoppingQrPayloads, parseSharedShoppingQrPayload } from '../services/sharedShopping';
import { planDateRangeLabel } from '../services/dates';

type SharedShoppingPanelProps = {
  ownItems: SharedShoppingProduct[];
  ownSourceId: string;
  sourceName: string;
  weekStartsOn: string;
  lists: SharedShoppingList[];
  onImport: (list: Omit<SharedShoppingList, 'importedAt' | 'updatedAt'>) => Promise<void>;
  onRemove: (listId: string) => Promise<void>;
  cloudSync: boolean;
};

type CombinedProduct = SharedShoppingProduct & { sources: string[] };
type PendingBatchSet = {
  transferId: string;
  sourceName: string;
  weekStartsOn: string;
  batchCount: number;
  batches: Record<number, SharedShoppingProduct[]>;
};

export function SharedShoppingPanel({ ownItems, ownSourceId, sourceName: currentSourceName, weekStartsOn, lists, onImport, onRemove, cloudSync }: SharedShoppingPanelProps) {
  const [sourceName, setSourceName] = useState(() => localStorage.getItem('meal-prep-share-name') ?? 'My list');
  const [qrImages, setQrImages] = useState<string[]>([]);
  const [qrIndex, setQrIndex] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState('');
  const [pendingBatches, setPendingBatches] = useState<Record<string, PendingBatchSet>>({});
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls>();
  const ownList = useMemo<SharedShoppingList>(() => ({
    listId: `${ownSourceId}:${weekStartsOn}`,
    sourceId: ownSourceId,
    sourceName: cloudSync ? currentSourceName : (sourceName.trim() || 'My list'),
    weekStartsOn,
    items: ownItems,
    importedAt: 0,
    updatedAt: Date.now(),
  }), [cloudSync, currentSourceName, ownItems, ownSourceId, sourceName, weekStartsOn]);

  const combined = useMemo(() => {
    const products = new Map<string, CombinedProduct>();
    const sources = [{ name: ownList.sourceName, items: ownList.items }, ...lists.map(list => ({ name: list.sourceName, items: list.items }))];
    for (const source of sources) for (const item of source.items) {
      const current = products.get(item.productId);
      if (current) {
        current.quantity += item.quantity;
        current.dates = [...new Set([...current.dates, ...item.dates])].sort();
        if (!current.sources.includes(source.name)) current.sources.push(source.name);
      } else products.set(item.productId, { ...item, dates: [...item.dates], sources: [source.name] });
    }
    return [...products.values()];
  }, [lists, ownList]);
  const groups = PRODUCT_CATEGORIES.map(category => ({ category, items: combined.filter(item => item.category === category) })).filter(group => group.items.length > 0);

  useEffect(() => {
    if (!scanning || !videoRef.current) return;
    let active = true;
    let localControls: IScannerControls | undefined;
    const startScanner = async () => {
      try {
        const { BrowserQRCodeReader } = await import('@zxing/browser');
        if (!active || !videoRef.current) return;
        const reader = new BrowserQRCodeReader();
        localControls = await reader.decodeFromVideoDevice(undefined, videoRef.current, (result, _error, controls) => {
          controlsRef.current = controls;
          if (!result || !active) return;
          active = false;
          controls.stop();
          setScanning(false);
          void importQr(result.getText());
        });
        controlsRef.current = localControls;
        if (!active) localControls.stop();
      } catch (error) {
        if (!active) return;
        active = false;
        setScanning(false);
        setMessage(`Camera could not start: ${error instanceof Error ? error.message : String(error)}`);
      }
    };
    void startScanner();
    return () => {
      active = false;
      localControls?.stop();
      if (controlsRef.current === localControls) controlsRef.current = undefined;
    };
  }, [scanning]);

  function changeSourceName(value: string) {
    const trimmed = value.slice(0, 60);
    setSourceName(trimmed);
    localStorage.setItem('meal-prep-share-name', trimmed);
  }

  async function showQr() {
    setMessage('');
    try {
      const { toDataURL } = await import('qrcode');
      const payloads = await makeSharedShoppingQrPayloads(ownList);
      if (payloads.some(payload => new TextEncoder().encode(payload).length > 2800)) throw new Error('One batch is still too large for a QR code. Choose a shorter date range and try again.');
      const images = await Promise.all(payloads.map(payload => toDataURL(payload, { errorCorrectionLevel: 'L', margin: 3, width: 960 })));
      setQrImages(images);
      setQrIndex(0);
    } catch (error) {
      setMessage(`Could not make a QR code: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async function importQr(text: string) {
    try {
      const batch = await parseSharedShoppingQrPayload(text);
      if (batch.sourceId === ownSourceId) {
        setMessage('This is your own shopping list QR code. Scan the other person’s code instead.');
        return;
      }
      const existing = pendingBatches[batch.listId];
      const pending = existing?.transferId === batch.transferId && existing.batchCount === batch.batchCount
        ? existing
        : { transferId: batch.transferId, sourceName: batch.sourceName, weekStartsOn: batch.weekStartsOn, batchCount: batch.batchCount, batches: {} };
      const receivedBatches = { ...pending.batches, [batch.batchIndex]: batch.items };
      const receivedCount = Object.keys(receivedBatches).length;
      if (receivedCount < batch.batchCount) {
        setPendingBatches(current => ({ ...current, [batch.listId]: { ...pending, batches: receivedBatches } }));
        setMessage(`Received batch ${batch.batchIndex + 1} of ${batch.batchCount} from ${batch.sourceName}. Scan the remaining QR codes to add the list.`);
        return;
      }
      const allItems = combineBatchItems(Array.from({ length: batch.batchCount }, (_, index) => receivedBatches[index] ?? []).flat());
      await onImport({ listId: batch.listId, sourceId: batch.sourceId, sourceName: batch.sourceName, weekStartsOn: batch.weekStartsOn, items: allItems });
      setPendingBatches(current => {
        const next = { ...current };
        delete next[batch.listId];
        return next;
      });
      setMessage(`Added or updated ${batch.sourceName}’s list from ${batch.batchCount} QR code${batch.batchCount === 1 ? '' : 's'}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    }
  }

  return <section className="shared-shopping-panel">
    <h2>Shared shopping</h2>
    <p className="shopping-intro">{cloudSync ? 'Lists sync between household members as plans, Pantry amounts, and date filters change.' : 'Each person shows their QR code and scans the other person’s. Re-scanning a list updates it instead of adding a duplicate.'}</p>
    {!cloudSync && <label className="shared-name-field">
      <span>Your list label</span>
      <input value={sourceName} maxLength={60} onChange={event => changeSourceName(event.target.value)} />
    </label>}
    {!cloudSync && <div className="shared-qr-actions">
      <button type="button" onClick={() => void showQr()}>Show my QR code</button>
      <button type="button" onClick={() => { setMessage(''); setScanning(true); }}>{Object.keys(pendingBatches).length > 0 ? 'Scan next batch' : 'Scan a list'}</button>
    </div>}
    {message && <p className="shared-message" role="status">{message}</p>}
    {Object.entries(pendingBatches).map(([listId, pending]) => <p className="shared-message" key={listId}>
      {pending.sourceName}: {Object.keys(pending.batches).length} of {pending.batchCount} QR codes received.
      <button type="button" className="discard-batches" onClick={() => setPendingBatches(current => { const next = { ...current }; delete next[listId]; return next; })}>Discard partial list</button>
    </p>)}

    <h3>Combined shopping list</h3>
    {groups.length === 0 && <p>No products are needed in these lists.</p>}
    {groups.map(group => <section className="shopping-category" key={group.category}>
      <h3>{group.category}</h3>
      {group.items.map(item => <article className="shared-product" key={item.productId}>
        <b>{item.name}</b>
        <span>{formatQuantity(item.quantity)} {item.unit}</span>
        <small>{item.sources.join(' + ')} · {item.dates.map(formatDate).join(' · ') || 'No dates'}</small>
      </article>)}
    </section>)}

    <h3>Lists included</h3>
    <article className="shared-list-entry">
      <div><b>{ownList.sourceName}</b><small>{planDateRangeLabel(weekStartsOn)} · {ownItems.length} products</small></div>
      <span>This phone</span>
    </article>
    {lists.map(list => <article className="shared-list-entry" key={list.listId}>
      <div><b>{list.sourceName}</b><small>{planDateRangeLabel(list.weekStartsOn)} · {list.items.length} products</small></div>
      {!cloudSync && <button type="button" onClick={() => void onRemove(list.listId)}>Remove list</button>}
    </article>)}

    {qrImages.length > 0 && <div className="modal shared-qr-modal" role="dialog" aria-modal="true" aria-label="Your shopping list QR code">
      <article className="shared-qr-dialog">
        <h2>Scan to add {ownList.sourceName}</h2>
        <p>{planDateRangeLabel(weekStartsOn)} · QR {qrIndex + 1} of {qrImages.length}</p>
        <img src={qrImages[qrIndex]} alt={`QR code ${qrIndex + 1} of ${qrImages.length} for ${ownList.sourceName}’s shopping list`} />
        {qrImages.length > 1 && <div className="qr-batch-controls">
          <button type="button" disabled={qrIndex === 0} onClick={() => setQrIndex(index => index - 1)}>Previous</button>
          <span>{Math.min(6, Math.max(0, ownItems.length - qrIndex * 6))} products</span>
          <button type="button" disabled={qrIndex === qrImages.length - 1} onClick={() => setQrIndex(index => index + 1)}>Next</button>
        </div>}
        <p className="qr-batch-hint">Have the other phone scan every QR code. The order does not matter.</p>
        <button type="button" onClick={() => setQrImages([])}>Done</button>
      </article>
    </div>}
    {scanning && <div className="modal" role="dialog" aria-modal="true" aria-label="Scan a shopping list QR code">
      <article className="shared-scan-dialog">
        <h2>Scan their list</h2>
        <video ref={videoRef} muted playsInline />
        <button type="button" onClick={() => { setScanning(false); controlsRef.current?.stop(); }}>Cancel</button>
      </article>
    </div>}
  </section>;
}

function combineBatchItems(items: SharedShoppingProduct[]) {
  const combined = new Map<string, SharedShoppingProduct>();
  for (const item of items) {
    const existing = combined.get(item.productId);
    if (existing) {
      existing.quantity += item.quantity;
      existing.dates = [...new Set([...existing.dates, ...item.dates])].sort();
    } else combined.set(item.productId, { ...item, dates: [...item.dates] });
  }
  return [...combined.values()];
}

function formatQuantity(quantity: number) {
  return Number(quantity.toFixed(2)).toLocaleString('en-US');
}

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}
