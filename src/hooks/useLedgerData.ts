import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/database';
import { calculateCustomerSummary, isSameDay } from '../utils/balance';

export function useLedgerData() {
  const customers = useLiveQuery(() => db.customers.toArray(), [], []);
  const entries = useLiveQuery(() => db.entries.orderBy('createdAt').reverse().toArray(), [], []);
  const priceItems = useLiveQuery(() => db.priceItems.toArray(), [], []);
  const dictionary = useLiveQuery(() => db.dictionary.toArray(), [], []);

  return useMemo(() => {
    const now = Date.now();
    const entriesByCustomer = new Map<string, typeof entries>();
    for (const e of entries) {
      const list = entriesByCustomer.get(e.customerId) ?? [];
      list.push(e);
      entriesByCustomer.set(e.customerId, list);
    }

    const summaries = customers
      .map((c) => calculateCustomerSummary(c, entriesByCustomer.get(c.id) ?? [], now))
      .sort((a, b) => b.balance - a.balance || b.lastEntryAt - a.lastEntryAt);

    const customerMap = new Map(customers.map((c) => [c.id, c]));

    const totalPending = summaries.reduce((s, item) => s + item.balance, 0);
    const overdueSummaries = summaries.filter((s) => s.balance > 0 && s.overdueDays >= 1);

    let receivedToday = 0;
    let todayCreditSales = 0;
    for (const e of entries) {
      if (isSameDay(e.createdAt, now)) {
        if (e.type === 'payment') receivedToday += e.amount;
        if (e.type === 'credit') todayCreditSales += e.amount;
      }
    }

    const topDues = summaries.filter((s) => s.balance > 0).slice(0, 3);
    const recentEntries = entries.slice(0, 5).map((e) => ({
      entry: e,
      customer: customerMap.get(e.customerId),
    }));

    // Last 7 days chart data
    const last7Days = Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(now - (6 - idx) * 24 * 60 * 60 * 1000);
      const dayTs = d.getTime();
      let credit = 0;
      let received = 0;
      for (const e of entries) {
        if (isSameDay(e.createdAt, dayTs)) {
          if (e.type === 'credit') credit += e.amount;
          else received += e.amount;
        }
      }
      return {
        label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        credit,
        received,
      };
    });

    return {
      customers,
      entries,
      priceItems,
      dictionary,
      summaries,
      overdueSummaries,
      customerMap,
      totalPending,
      receivedToday,
      todayCreditSales,
      topDues,
      recentEntries,
      last7Days,
    };
  }, [customers, entries, priceItems, dictionary]);
}
