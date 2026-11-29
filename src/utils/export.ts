import { db } from '../db/database';
import type { Customer, LedgerEntry, PriceItem } from '../types/ledger';

export async function exportLedgerCSV(): Promise<string> {
  const [customers, entries] = await Promise.all([
    db.customers.toArray(),
    db.entries.orderBy('createdAt').reverse().toArray(),
  ]);
  const map = new Map(customers.map((c) => [c.id, c.name]));
  const rows = [['Date', 'Customer', 'Type', 'Description', 'Amount (INR)', 'Method']];
  for (const e of entries) {
    rows.push([
      new Date(e.createdAt).toISOString(),
      map.get(e.customerId) ?? 'Unknown',
      e.type,
      `"${(e.description || '').replace(/"/g, '""')}"`,
      String(e.amount),
      e.method ?? '',
    ]);
  }
  return rows.map((r) => r.join(',')).join('\n');
}

export async function exportBackupJSON(): Promise<string> {
  const [customers, entries, priceItems, dictionary, settings] = await Promise.all([
    db.customers.toArray(),
    db.entries.toArray(),
    db.priceItems.toArray(),
    db.dictionary.toArray(),
    db.settings.toArray(),
  ]);
  return JSON.stringify({ version: 1, exportedAt: Date.now(), customers, entries, priceItems, dictionary, settings }, null, 2);
}

export async function restoreBackupJSON(jsonText: string): Promise<void> {
  const data = JSON.parse(jsonText) as {
    customers?: Customer[];
    entries?: LedgerEntry[];
    priceItems?: PriceItem[];
  };
  if (!Array.isArray(data.customers) || !Array.isArray(data.entries)) {
    throw new Error('Invalid backup file');
  }
  await db.transaction('rw', db.customers, db.entries, db.priceItems, async () => {
    await db.customers.clear();
    await db.entries.clear();
    await db.customers.bulkAdd(data.customers!);
    await db.entries.bulkAdd(data.entries!);
    if (Array.isArray(data.priceItems) && data.priceItems.length > 0) {
      await db.priceItems.clear();
      await db.priceItems.bulkAdd(data.priceItems);
    }
  });
}

export function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
