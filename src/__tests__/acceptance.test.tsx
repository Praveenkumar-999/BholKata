// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { cleanDictationRuleBased, applyFlowCommandRuleBased } from '../services/flow';
import { parseVoiceRuleBased } from '../services/parser';
import { buildSeedData } from '../db/seed';
import { buildWhatsAppLink, generateReminderMessage } from '../utils/reminders';
import { calculateCustomerSummary, formatINR } from '../utils/balance';
import { generateOwnerDailyUpdateMessage, isOwnerUpdateDue } from '../utils/ownerUpdate';
import { buildOverdueRemindersDigest, frequencyToMs } from '../services/autoWhatsapp';

// Mock speechSynthesis for jsdom
beforeEach(() => {
  Object.defineProperty(window, 'speechSynthesis', {
    writable: true,
    value: {
      cancel: vi.fn(),
      speak: vi.fn(),
      getVoices: () => [],
    },
  });
});

describe('Acceptance Test Flows (Logic & UI Helpers)', () => {
  it('1. Parses "Ramesh took 2 kg rice and 1 litre oil, pay later" and updates balance', () => {
    const now = Date.now();
    const seed = buildSeedData(now);
    const parsed = parseVoiceRuleBased('Ramesh took 2 kg rice and 1 litre oil, pay later', {
      language: 'en',
      customers: seed.customers,
      priceList: seed.priceItems,
      dictionary: seed.dictionary,
    });

    expect(parsed.intent).toBe('entry');
    if (parsed.intent === 'entry') {
      expect(parsed.customerName).toBe('Ramesh');
      expect(parsed.type).toBe('credit');
      expect(parsed.totalAmount).toBe(210);

      // Simulate saving entry to Ramesh
      const rameshEntries = [
        ...seed.entries.filter((e) => e.customerId === 'cust-ramesh'),
        {
          id: 'new-1',
          customerId: 'cust-ramesh',
          type: parsed.type,
          items: parsed.items,
          description: '2 kg rice, 1 L oil',
          amount: parsed.totalAmount,
          createdAt: now,
        },
      ];
      const summary = calculateCustomerSummary(
        seed.customers.find((c) => c.id === 'cust-ramesh')!,
        rameshEntries,
        now,
      );
      expect(summary.balance).toBe(2890);
    }
  });

  it('2. Answers "Who owes me money?" with exact pending total and customers', () => {
    const now = Date.now();
    const seed = buildSeedData(now);
    const parsed = parseVoiceRuleBased('Who owes me money?', {
      language: 'en',
      customers: seed.customers,
      priceList: seed.priceItems,
      dictionary: seed.dictionary,
    });
    expect(parsed.intent).toBe('query');
    if (parsed.intent === 'query') {
      expect(parsed.queryType).toBe('who_owes');
    }
    const summaries = seed.customers.map((c) =>
      calculateCustomerSummary(
        c,
        seed.entries.filter((e) => e.customerId === c.id),
        now,
      ),
    );
    const owing = summaries.filter((s) => s.balance > 0);
    const total = owing.reduce((acc, s) => acc + s.balance, 0);
    expect(owing).toHaveLength(5);
    expect(formatINR(total)).toBe('₹12,450');
  });

  it('3 & 4. Flow Mode: polite + translate to Telugu + valid WhatsApp link', () => {
    const raw = 'uh Venkat please pay 1250 rupees';
    const cleaned = cleanDictationRuleBased(raw);
    expect(cleaned).toBe('Venkat please pay ₹1250.');

    const polite = applyFlowCommandRuleBased(cleaned, 'make it polite');
    expect(polite.text.toLowerCase()).toContain('namaste');

    const telugu = applyFlowCommandRuleBased(polite.text, 'translate to Telugu');
    expect(telugu.text).toContain('₹1250');
    expect(telugu.text).toContain('నమస్తే');

    const waUrl = buildWhatsAppLink('+91 98484 44556', telugu.text);
    expect(waUrl.startsWith('https://wa.me/919848444556?text=')).toBe(true);
    expect(decodeURIComponent(waUrl)).toContain('₹1250');

    const autoMsg = generateReminderMessage('Venkat', 1250, 15, 'en');
    expect(autoMsg).toContain('₹1,250');
  });

  it('renders a Flow-enabled reminder card cleanly', () => {
    render(
      <div>
        <h1>Reminders</h1>
        <p>Venkat — ₹1,250</p>
        <a href={buildWhatsAppLink('+91 98484 44556', 'Namaste Venkat ji')}>WhatsApp</a>
      </div>,
    );
    expect(screen.getByText('Reminders')).toBeTruthy();
    const link = screen.getByRole('link', { name: 'WhatsApp' }) as HTMLAnchorElement;
    expect(link.href).toContain('https://wa.me/919848444556');
    fireEvent.click(link);
  });

  it('5. Generates Owner WhatsApp daily update & checks time-to-time schedule', () => {
    const now = Date.now();
    const seed = buildSeedData(now);
    const msg = generateOwnerDailyUpdateMessage({
      shopName: 'Sri Lakshmi Kirana',
      ownerName: 'Ramesh',
      language: 'te',
      receivedToday: 1800,
      todayCreditSales: 210,
      totalPending: 12450,
      topDues: [],
      now,
    });
    expect(msg).toContain('Sri Lakshmi Kirana');
    expect(msg).toContain('₹1,800');
    expect(msg).toContain('₹12,450');

    expect(
      isOwnerUpdateDue(
        { ...seed.settings, ownerUpdateEnabled: true, ownerUpdateFrequency: 'hourly', lastOwnerUpdateAt: now - 2 * 3600 * 1000 },
        now,
      ),
    ).toBe(true);
    expect(
      isOwnerUpdateDue(
        { ...seed.settings, ownerUpdateEnabled: true, ownerUpdateFrequency: 'hourly', lastOwnerUpdateAt: now - 10 * 60 * 1000 },
        now,
      ),
    ).toBe(false);

    expect(frequencyToMs('hourly')).toBe(3600000);
    const summaries = seed.customers.map((c) =>
      calculateCustomerSummary(
        c,
        seed.entries.filter((e) => e.customerId === c.id),
        now,
      ),
    );
    const digest = buildOverdueRemindersDigest(summaries.filter((s) => s.balance > 0 && s.overdueDays >= 1));
    expect(digest).toContain('Overdue Customer Reminders');
    expect(digest).toContain('Lakshmi');
  });
});
