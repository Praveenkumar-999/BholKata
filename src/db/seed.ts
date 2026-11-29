import { db } from './database';
import type { AppSettings, Customer, DictionaryEntry, LedgerEntry, PriceItem } from '../types/ledger';

const DAY_MS = 24 * 60 * 60 * 1000;

export function buildSeedData(now = Date.now()) {
  const startOfToday = new Date(now);
  startOfToday.setHours(9, 30, 0, 0);
  const todayBase = startOfToday.getTime();

  const customers: Customer[] = [
    {
      id: 'cust-lakshmi',
      name: 'Lakshmi',
      phone: '+91 98480 11223',
      notes: 'Monthly groceries, prefers Telugu reminders',
      preferredLanguage: 'te',
      createdAt: now - 30 * DAY_MS,
      updatedAt: now - 12 * DAY_MS,
    },
    {
      id: 'cust-suresh',
      name: 'Suresh',
      phone: '+91 98481 22334',
      notes: 'Tea stall supplies',
      preferredLanguage: 'te',
      createdAt: now - 25 * DAY_MS,
      updatedAt: todayBase + 45 * 60 * 1000,
    },
    {
      id: 'cust-ramesh',
      name: 'Ramesh',
      phone: '+91 98482 55667',
      notes: 'Regular household account',
      preferredLanguage: 'te',
      createdAt: now - 20 * DAY_MS,
      updatedAt: todayBase + 90 * 60 * 1000,
    },
    {
      id: 'cust-fatima',
      name: 'Fatima',
      phone: '+91 98483 33445',
      notes: 'Pays weekly via cash',
      preferredLanguage: 'hi',
      createdAt: now - 18 * DAY_MS,
      updatedAt: todayBase + 60 * 60 * 1000,
    },
    {
      id: 'cust-venkat',
      name: 'Venkat',
      phone: '+91 98484 44556',
      notes: 'Construction site snacks',
      preferredLanguage: 'te',
      createdAt: now - 22 * DAY_MS,
      updatedAt: now - 15 * DAY_MS,
    },
    {
      id: 'cust-kavitha',
      name: 'Kavitha',
      phone: '+91 98485 55667',
      notes: 'Dairy and bread',
      preferredLanguage: 'te',
      createdAt: now - 14 * DAY_MS,
      updatedAt: now - 2 * DAY_MS,
    },
    {
      id: 'cust-raju',
      name: 'Raju',
      phone: '+91 98486 66778',
      notes: 'Auto driver, settles every evening',
      preferredLanguage: 'te',
      createdAt: now - 12 * DAY_MS,
      updatedAt: todayBase + 30 * 60 * 1000,
    },
    {
      id: 'cust-meena',
      name: 'Meena',
      phone: '+91 98487 77889',
      notes: 'Paid up account',
      preferredLanguage: 'en',
      createdAt: now - 16 * DAY_MS,
      updatedAt: now - 4 * DAY_MS,
    },
  ];

  // Entries are carefully balanced so totals match Stitch:
  // Lakshmi: 3450 (12d overdue), Suresh: 3120 (8d overdue), Ramesh: 2680 (5d/16d),
  // Fatima: 1950 (2d), Venkat: 1250 (15d), Kavitha: 0, Raju: 0, Meena: 0
  // Total pending = 12,450; Received today = 500 + 800 + 500 = 1,800
  const entries: LedgerEntry[] = [
    // Lakshmi -> 3,450
    {
      id: 'ent-lak-1',
      customerId: 'cust-lakshmi',
      type: 'credit',
      items: [
        { name: 'Rice', quantity: 25, unit: 'kg', price: 1500 },
        { name: 'Toor Dal', quantity: 5, unit: 'kg', price: 750 },
      ],
      description: '25 kg rice, 5 kg dal',
      amount: 2250,
      method: 'credit',
      createdAt: now - 12 * DAY_MS,
    },
    {
      id: 'ent-lak-2',
      customerId: 'cust-lakshmi',
      type: 'credit',
      items: [{ name: 'Oil', quantity: 5, unit: 'L', price: 1200 }],
      description: '5 L cooking oil',
      amount: 1200,
      method: 'credit',
      createdAt: now - 6 * DAY_MS,
    },

    // Suresh -> 3,120 (with +800 UPI today)
    {
      id: 'ent-sur-1',
      customerId: 'cust-suresh',
      type: 'credit',
      items: [
        { name: 'Sugar', quantity: 20, unit: 'kg', price: 920 },
        { name: 'Milk & Tea', quantity: 1, unit: 'pack', price: 3000 },
      ],
      description: '20 kg sugar, tea powder',
      amount: 3920,
      method: 'credit',
      createdAt: now - 8 * DAY_MS,
    },
    {
      id: 'ent-sur-2',
      customerId: 'cust-suresh',
      type: 'payment',
      items: [],
      description: 'UPI received',
      amount: 800,
      method: 'upi',
      createdAt: todayBase + 45 * 60 * 1000,
    },

    // Ramesh -> 2,680 (exact Stitch Customer Detail timeline)
    {
      id: 'ent-ram-1',
      customerId: 'cust-ramesh',
      type: 'credit',
      items: [{ name: 'Earlier balance', quantity: 1, unit: 'lot', price: 1950 }],
      description: 'Earlier balance',
      amount: 1950,
      method: 'credit',
      createdAt: now - 16 * DAY_MS,
    },
    {
      id: 'ent-ram-2',
      customerId: 'cust-ramesh',
      type: 'credit',
      items: [{ name: 'Tea, biscuits, soap', quantity: 1, unit: 'lot', price: 240 }],
      description: 'Tea, biscuits, soap',
      amount: 240,
      method: 'credit',
      createdAt: now - 14 * DAY_MS,
    },
    {
      id: 'ent-ram-3',
      customerId: 'cust-ramesh',
      type: 'credit',
      items: [{ name: '10 kg atta, dal', quantity: 1, unit: 'lot', price: 780 }],
      description: '10 kg atta, dal',
      amount: 780,
      method: 'credit',
      createdAt: now - 8 * DAY_MS,
    },
    {
      id: 'ent-ram-4',
      customerId: 'cust-ramesh',
      type: 'payment',
      items: [],
      description: 'Cash payment',
      amount: 500,
      method: 'cash',
      createdAt: now - 4 * DAY_MS,
    },
    {
      id: 'ent-ram-5',
      customerId: 'cust-ramesh',
      type: 'credit',
      items: [
        { name: 'Rice', quantity: 2, unit: 'kg', price: 120 },
        { name: 'Oil', quantity: 1, unit: 'L', price: 90 },
      ],
      description: '2 kg rice, 1 L oil',
      amount: 210,
      method: 'credit',
      createdAt: todayBase + 90 * 60 * 1000,
    },

    // Fatima -> 1,950 (paid 500 today)
    {
      id: 'ent-fat-1',
      customerId: 'cust-fatima',
      type: 'credit',
      items: [{ name: 'Monthly ration', quantity: 1, unit: 'lot', price: 2450 }],
      description: 'Rice, dal, spices',
      amount: 2450,
      method: 'credit',
      createdAt: now - 2 * DAY_MS,
    },
    {
      id: 'ent-fat-2',
      customerId: 'cust-fatima',
      type: 'payment',
      items: [],
      description: 'Cash received',
      amount: 500,
      method: 'cash',
      createdAt: todayBase + 60 * 60 * 1000,
    },

    // Venkat -> 1,250 (15d overdue)
    {
      id: 'ent-ven-1',
      customerId: 'cust-venkat',
      type: 'credit',
      items: [{ name: 'Snacks & cool drinks', quantity: 1, unit: 'lot', price: 1250 }],
      description: 'Biscuits, water, snacks',
      amount: 1250,
      method: 'credit',
      createdAt: now - 15 * DAY_MS,
    },

    // Kavitha -> 0 (paid up)
    {
      id: 'ent-kav-1',
      customerId: 'cust-kavitha',
      type: 'credit',
      items: [{ name: 'Milk & bread', quantity: 1, unit: 'lot', price: 620 }],
      description: 'Milk, bread, eggs',
      amount: 620,
      method: 'credit',
      createdAt: now - 5 * DAY_MS,
    },
    {
      id: 'ent-kav-2',
      customerId: 'cust-kavitha',
      type: 'payment',
      items: [],
      description: 'UPI received',
      amount: 620,
      method: 'upi',
      createdAt: now - 2 * DAY_MS,
    },

    // Raju -> 0 (paid 500 today)
    {
      id: 'ent-raj-1',
      customerId: 'cust-raju',
      type: 'credit',
      items: [{ name: 'Tea & snacks', quantity: 1, unit: 'lot', price: 500 }],
      description: 'Tea, cigarettes, water',
      amount: 500,
      method: 'credit',
      createdAt: now - 3 * DAY_MS,
    },
    {
      id: 'ent-raj-2',
      customerId: 'cust-raju',
      type: 'payment',
      items: [],
      description: 'Cash received',
      amount: 500,
      method: 'cash',
      createdAt: todayBase + 30 * 60 * 1000,
    },

    // Meena -> 0 (paid up)
    {
      id: 'ent-mee-1',
      customerId: 'cust-meena',
      type: 'credit',
      items: [{ name: 'Atta & sugar', quantity: 1, unit: 'lot', price: 420 }],
      description: '5 kg atta, 2 kg sugar',
      amount: 420,
      method: 'credit',
      createdAt: now - 7 * DAY_MS,
    },
    {
      id: 'ent-mee-2',
      customerId: 'cust-meena',
      type: 'payment',
      items: [],
      description: 'UPI received',
      amount: 420,
      method: 'upi',
      createdAt: now - 4 * DAY_MS,
    },
  ];

  const priceItems: PriceItem[] = [
    { id: 'item-rice', name: 'Rice', aliases: ['biyyam', 'chawal', 'arisi', 'akki', 'rice'], unit: 'kg', price: 60 },
    { id: 'item-oil', name: 'Oil', aliases: ['nune', 'tel', 'ennai', 'enne', 'oil'], unit: 'L', price: 90 },
    { id: 'item-sugar', name: 'Sugar', aliases: ['panchadara', 'cheeni', 'shakkar', 'sakkare', 'sugar'], unit: 'kg', price: 46 },
    { id: 'item-dal', name: 'Toor Dal', aliases: ['pappu', 'dal', 'paruppu', 'bele', 'toor dal'], unit: 'kg', price: 150 },
    { id: 'item-atta', name: 'Atta', aliases: ['godhuma pindi', 'atta', 'aata', 'wheat flour'], unit: 'kg', price: 45 },
    { id: 'item-milk', name: 'Milk', aliases: ['paalu', 'doodh', 'paal', 'haalu', 'milk'], unit: 'L', price: 60 },
    { id: 'item-tea', name: 'Tea Powder', aliases: ['tea', 'chai', 'chaha'], unit: 'pack', price: 110 },
    { id: 'item-soap', name: 'Soap', aliases: ['sabbu', 'sabun', 'soap'], unit: 'pc', price: 35 },
  ];

  const dictionary: DictionaryEntry[] = [
    { id: 'dict-1', spoken: 'ramesh', corrected: 'Ramesh', category: 'customer', createdAt: now },
    { id: 'dict-2', spoken: 'lakshmi', corrected: 'Lakshmi', category: 'customer', createdAt: now },
    { id: 'dict-3', spoken: 'biyyam', corrected: 'Rice', category: 'item', createdAt: now },
  ];

  const settings: AppSettings = {
    id: 'singleton',
    language: 'te',
    shopName: 'Sri Lakshmi Kirana',
    ownerName: 'Ramesh',
    ownerPhone: '+91 98482 55667',
    pin: '1234',
    isAuthenticated: false,
    ownerUpdateEnabled: true,
    ownerUpdateFrequency: 'morning_evening',
    lastOwnerUpdateAt: 0,
    voiceSpeed: 1,
    textSize: 'normal',
    onboardingDone: false,
  };

  return { customers, entries, priceItems, dictionary, settings };
}

export async function ensureSeeded(): Promise<void> {
  const count = await db.customers.count();
  if (count > 0) return;
  await resetToSampleData(false);
}

export async function resetToSampleData(keepOnboardingDone = true): Promise<void> {
  const existingSettings = await db.settings.get('singleton');
  const { customers, entries, priceItems, dictionary, settings } = buildSeedData();
  await db.transaction('rw', db.customers, db.entries, db.priceItems, db.dictionary, db.settings, async () => {
    await db.customers.clear();
    await db.entries.clear();
    await db.priceItems.clear();
    await db.dictionary.clear();
    await db.customers.bulkAdd(customers);
    await db.entries.bulkAdd(entries);
    await db.priceItems.bulkAdd(priceItems);
    await db.dictionary.bulkAdd(dictionary);
    await db.settings.put({
      ...settings,
      language: existingSettings?.language ?? settings.language,
      onboardingDone: keepOnboardingDone ? (existingSettings?.onboardingDone ?? true) : false,
    });
  });
}
