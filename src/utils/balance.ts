import type { Customer, CustomerSummary, LedgerEntry } from '../types/ledger';

const DAY_MS = 24 * 60 * 60 * 1000;

export function calculateCustomerSummary(
  customer: Customer,
  entries: LedgerEntry[],
  now = Date.now(),
): CustomerSummary {
  const sorted = [...entries].sort((a, b) => b.createdAt - a.createdAt);
  let totalCredit = 0;
  let totalPaid = 0;
  let oldestCreditAt: number | null = null;

  for (const e of entries) {
    if (e.type === 'credit') {
      totalCredit += e.amount;
      if (oldestCreditAt === null || e.createdAt < oldestCreditAt) {
        oldestCreditAt = e.createdAt;
      }
    } else {
      totalPaid += e.amount;
    }
  }

  const balance = Math.max(0, totalCredit - totalPaid);
  const paidPercent =
    totalCredit > 0 ? Math.min(100, Math.round((totalPaid / totalCredit) * 100)) : 100;

  // Overdue days measured from oldest credit or last activity when balance > 0
  let overdueDays = 0;
  let oldestUnpaidAt: number | null = null;
  if (balance > 0 && sorted.length > 0) {
    // Find earliest credit not yet covered by totalPaid (FIFO)
    const asc = [...entries].filter((e) => e.type === 'credit').sort((a, b) => a.createdAt - b.createdAt);
    let remainingPaid = totalPaid;
    for (const c of asc) {
      if (remainingPaid >= c.amount) {
        remainingPaid -= c.amount;
      } else {
        oldestUnpaidAt = c.createdAt;
        break;
      }
    }
    const refTs = oldestUnpaidAt ?? sorted[0].createdAt;
    overdueDays = Math.max(0, Math.floor((now - refTs) / DAY_MS));
  }

  const lastEntry = sorted[0];
  return {
    customer,
    totalCredit,
    totalPaid,
    balance,
    paidPercent,
    lastEntryAt: lastEntry?.createdAt ?? customer.updatedAt,
    oldestUnpaidAt,
    overdueDays,
    lastDescription: lastEntry?.description ?? '',
  };
}

export function isSameDay(tsA: number, tsB: number): boolean {
  const a = new Date(tsA);
  const b = new Date(tsB);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatINR(amount: number): string {
  return `₹${Math.abs(Math.round(amount)).toLocaleString('en-IN')}`;
}
