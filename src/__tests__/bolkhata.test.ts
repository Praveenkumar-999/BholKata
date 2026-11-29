import { describe, expect, it } from 'vitest';
import { buildSeedData } from '../db/seed';
import { applyFlowCommandRuleBased, cleanDictationRuleBased } from '../services/flow';
import { convertSpokenNumbers } from '../services/numbers';
import { parseVoiceRuleBased } from '../services/parser';
import { calculateCustomerSummary } from '../utils/balance';

describe('Spoken number conversion', () => {
  it('converts Telugu, Hindi, and English spoken numbers and currency', () => {
    expect(convertSpokenNumbers('irwai')).toBe('20');
    expect(convertSpokenNumbers('do sau rupaye')).toBe('₹200');
    expect(convertSpokenNumbers('rendu kg rice')).toBe('2 kg rice');
    expect(convertSpokenNumbers('paanch hundred rupees')).toBe('₹500');
  });
});

describe('Voice transcript parser', () => {
  const seed = buildSeedData();
  const ctx = {
    language: 'te' as const,
    customers: seed.customers,
    priceList: seed.priceItems,
    dictionary: seed.dictionary,
  };

  it('parses mixed-language credit entry with price list estimation', () => {
    const res = parseVoiceRuleBased('Ramesh took 2 kg rice and 1 litre oil, pay later', ctx);
    expect(res.intent).toBe('entry');
    if (res.intent === 'entry') {
      expect(res.customerName).toBe('Ramesh');
      expect(res.type).toBe('credit');
      expect(res.totalAmount).toBe(210);
      expect(res.items).toHaveLength(2);
    }
  });

  it('parses Telugu-English mixed speech', () => {
    const res = parseVoiceRuleBased('Ramesh ki 2 kg rice udhaar lo rayi', ctx);
    expect(res.intent).toBe('entry');
    if (res.intent === 'entry') {
      expect(res.customerName).toBe('Ramesh');
      expect(res.type).toBe('credit');
      expect(res.totalAmount).toBe(120);
    }
  });

  it('parses payment command and voice queries', () => {
    const pay = parseVoiceRuleBased('Add payment 500 for Lakshmi', ctx);
    expect(pay.intent).toBe('entry');
    if (pay.intent === 'entry') {
      expect(pay.type).toBe('payment');
      expect(pay.customerName).toBe('Lakshmi');
      expect(pay.totalAmount).toBe(500);
    }

    const q = parseVoiceRuleBased('Who owes me money?', ctx);
    expect(q.intent).toBe('query');
    if (q.intent === 'query') {
      expect(q.queryType).toBe('who_owes');
    }

    const undo = parseVoiceRuleBased('Undo last entry', ctx);
    expect(undo.intent).toBe('command');
    if (undo.intent === 'command') {
      expect(undo.commandType).toBe('undo_last');
    }
  });
});

describe('Flow Mode cleanup and commands', () => {
  it('removes fillers, resolves self-corrections, and formats numbers', () => {
    const cleaned = cleanDictationRuleBased('uh ante 2 kg, no wait, 3 kg rice do sau rupaye');
    expect(cleaned).toBe('3 kg rice ₹200.');
  });

  it('applies polite and Telugu translation commands', () => {
    const polite = applyFlowCommandRuleBased('Pay ₹1250 soon.', 'make it polite');
    expect(polite.text.toLowerCase()).toContain('namaste');
    const te = applyFlowCommandRuleBased('Pay ₹1250 soon.', 'translate to Telugu');
    expect(te.text).toContain('₹1250');
    expect(te.text).toContain('బాకీ');
  });
});

describe('Balance calculation', () => {
  it('sums seeded entries accurately to match ₹12,450 total pending', () => {
    const now = Date.now();
    const seed = buildSeedData(now);
    const summaries = seed.customers.map((c) =>
      calculateCustomerSummary(
        c,
        seed.entries.filter((e) => e.customerId === c.id),
        now,
      ),
    );
    const totalPending = summaries.reduce((s, x) => s + x.balance, 0);
    expect(totalPending).toBe(12450);

    const ramesh = summaries.find((s) => s.customer.name === 'Ramesh')!;
    expect(ramesh.balance).toBe(2680);
    expect(ramesh.paidPercent).toBe(16);
  });
});
