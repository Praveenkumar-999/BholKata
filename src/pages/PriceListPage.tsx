import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { FlowField } from '../components/FlowField';
import { useLedgerData } from '../hooks/useLedgerData';
import { getTranslations } from '../i18n';
import { useAppStore } from '../store/useAppStore';
import { formatINR } from '../utils/balance';

export default function PriceListPage() {
  const navigate = useNavigate();
  const { settings, upsertPriceItem, deletePriceItem, showToast } = useAppStore();
  const t = getTranslations(settings.language);
  const { priceItems } = useLedgerData();

  const [name, setName] = useState('');
  const [unit, setUnit] = useState('kg');
  const [price, setPrice] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const numPrice = Math.round(Number(price) || 0);
    if (!name.trim() || numPrice <= 0) return;
    await upsertPriceItem({
      id: `item-${Date.now()}`,
      name: name.trim(),
      aliases: [name.trim().toLowerCase()],
      unit,
      price: numPrice,
    });
    showToast(`Added ${name.trim()} (${formatINR(numPrice)}/${unit})`);
    setName('');
    setPrice('');
  };

  return (
    <AppShell>
      <div className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
      <header className="flex items-center gap-gutter-md">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Back"
          className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center shadow"
        >
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            arrow_back
          </span>
        </button>
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">{t.priceList}</h1>
          <p className="font-label text-label-md text-on-surface-variant">Used when amount is not spoken</p>
        </div>
      </header>

      <form onSubmit={(e) => void handleAdd(e)} className="bg-surface-container rounded-lg p-gutter-md shadow flex flex-col gap-gutter-sm">
        <FlowField value={name} onChange={setName} placeholder="Item name (Flow Mode)" ariaLabel="Item name" />
        <div className="grid grid-cols-2 gap-gutter-sm">
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            aria-label="Unit"
            className="rounded-sm border border-outline-variant bg-surface px-gutter-sm py-3 text-body-md"
          >
            <option value="kg">kg</option>
            <option value="L">L</option>
            <option value="pack">pack</option>
            <option value="pc">pc</option>
          </select>
          <input
            type="number"
            min={1}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Price ₹"
            aria-label="Price"
            className="rounded-sm border border-outline-variant bg-surface px-gutter-sm py-3 text-body-md tabular-nums"
          />
        </div>
        <button type="submit" className="min-h-[56px] rounded-lg bg-primary text-on-primary font-label text-label-lg">
          Add / Update Item
        </button>
      </form>

      <ul className="flex flex-col gap-gutter-sm">
        {priceItems.map((item) => (
          <li
            key={item.id}
            className="bg-surface-container rounded-lg p-gutter-md shadow-[0_4px_14px_rgba(31,41,55,0.05)] flex items-center justify-between gap-gutter-md"
          >
            <div>
              <p className="font-title text-title-md text-on-surface">{item.name}</p>
              <p className="font-label text-label-md text-on-surface-variant">per {item.unit}</p>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <span className="font-title text-title-lg text-primary tabular-nums">{formatINR(item.price)}</span>
              <button
                type="button"
                onClick={() => void deletePriceItem(item.id)}
                aria-label={`Delete ${item.name}`}
                className="w-9 h-9 rounded-full text-outline hover:text-error flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  delete
                </span>
              </button>
            </div>
          </li>
        ))}
      </ul>
      </div>
    </AppShell>
  );
}
