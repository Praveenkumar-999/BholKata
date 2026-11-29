import { create } from 'zustand';
import { db } from '../db/database';
import { ensureSeeded, resetToSampleData } from '../db/seed';
import type {
  AppSettings,
  Customer,
  DictionaryEntry,
  LanguageCode,
  LedgerEntry,
  ParsedVoiceEntry,
  PriceItem,
  TextSizeScale,
} from '../types/ledger';

interface ToastState {
  id: string;
  message: string;
  undoEntryId?: string;
}

interface AppState {
  initialized: boolean;
  isOnline: boolean;
  settings: AppSettings;
  isListening: boolean;
  liveTranscript: string;
  uncertainWords: string[];
  pendingConfirmation: ParsedVoiceEntry | null;
  voiceAnswer: { title: string; body: string } | null;
  toast: ToastState | null;
  lastSavedFingerprint: { key: string; ts: number } | null;
  flowStatus: 'idle' | 'listening' | 'processing' | 'inserted';
  flowMessage: string;

  init: () => Promise<void>;
  setOnline: (online: boolean) => void;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  cycleLanguage: () => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  setTextSize: (size: TextSizeScale) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  signInWithPin: (phone: string, pin: string) => Promise<boolean>;
  signUpShop: (data: {
    ownerName: string;
    shopName: string;
    ownerPhone: string;
    pin: string;
    ownerUpdateEnabled: boolean;
  }) => Promise<void>;
  quickDemoSignIn: () => Promise<void>;
  signOut: () => Promise<void>;
  markOwnerUpdateSent: () => Promise<void>;
  setListening: (listening: boolean) => void;
  setLiveTranscript: (text: string, uncertainWords?: string[]) => void;
  setPendingConfirmation: (entry: ParsedVoiceEntry | null) => void;
  setVoiceAnswer: (answer: { title: string; body: string } | null) => void;
  showToast: (message: string, undoEntryId?: string) => void;
  clearToast: () => void;
  setFlowState: (status: AppState['flowStatus'], message?: string) => void;

  saveConfirmedEntry: (parsed: ParsedVoiceEntry) => Promise<{ entryId: string; duplicateBlocked: boolean }>;
  addManualEntry: (entry: Omit<LedgerEntry, 'id' | 'createdAt'> & { createdAt?: number }) => Promise<string>;
  updateEntry: (id: string, patch: Partial<LedgerEntry>) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  undoEntry: (id: string) => Promise<void>;

  addCustomer: (data: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Customer>;
  updateCustomer: (id: string, patch: Partial<Customer>) => Promise<void>;

  upsertPriceItem: (item: PriceItem) => Promise<void>;
  deletePriceItem: (id: string) => Promise<void>;
  learnDictionary: (spoken: string, corrected: string, category?: DictionaryEntry['category']) => Promise<void>;
  resetSampleData: () => Promise<void>;
}

const DEFAULT_SETTINGS: AppSettings = {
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

function applyTextScaleClass(size: TextSizeScale) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove('text-scale-large', 'text-scale-xl');
  if (size === 'large') root.classList.add('text-scale-large');
  if (size === 'xl') root.classList.add('text-scale-xl');
}

export const useAppStore = create<AppState>((set, get) => ({
  initialized: false,
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  settings: DEFAULT_SETTINGS,
  isListening: false,
  liveTranscript: '',
  uncertainWords: [],
  pendingConfirmation: null,
  voiceAnswer: null,
  toast: null,
  lastSavedFingerprint: null,
  flowStatus: 'idle',
  flowMessage: '',

  init: async () => {
    if (get().initialized) return;
    await ensureSeeded();
    const raw = await db.settings.get('singleton');
    const s: AppSettings = { ...DEFAULT_SETTINGS, ...(raw ?? {}) };
    if (raw && (raw.ownerPhone === undefined || raw.pin === undefined)) {
      await db.settings.put(s);
    }
    applyTextScaleClass(s.textSize);
    set({ settings: s, initialized: true });
  },

  setOnline: (online) => set({ isOnline: online }),

  setLanguage: async (language) => {
    const next = { ...get().settings, language };
    await db.settings.put(next);
    set({ settings: next });
  },

  cycleLanguage: async () => {
    const order: LanguageCode[] = ['te', 'hi', 'ta', 'kn', 'en'];
    const cur = get().settings.language;
    const nextLang = order[(order.indexOf(cur) + 1) % order.length];
    await get().setLanguage(nextLang);
  },

  updateSettings: async (patch) => {
    const next = { ...get().settings, ...patch, id: 'singleton' as const };
    await db.settings.put(next);
    applyTextScaleClass(next.textSize);
    set({ settings: next });
  },

  setTextSize: async (textSize) => {
    await get().updateSettings({ textSize });
  },

  completeOnboarding: async () => {
    await get().updateSettings({ onboardingDone: true });
  },

  signInWithPin: async (phone, pin) => {
    const cur = get().settings;
    const normInput = phone.replace(/[^\d]/g, '').slice(-10);
    const normSaved = (cur.ownerPhone || '').replace(/[^\d]/g, '').slice(-10);
    const phoneMatch = !normSaved || !normInput || normInput === normSaved;
    const pinMatch = !cur.pin || pin.trim() === cur.pin;
    if (phoneMatch && pinMatch) {
      await get().updateSettings({ isAuthenticated: true, onboardingDone: true });
      return true;
    }
    return false;
  },

  signUpShop: async (data) => {
    await get().updateSettings({
      ownerName: data.ownerName.trim() || 'Shopkeeper',
      shopName: data.shopName.trim() || 'My Kirana Shop',
      ownerPhone: data.ownerPhone.trim(),
      pin: data.pin.trim() || '1234',
      ownerUpdateEnabled: data.ownerUpdateEnabled,
      isAuthenticated: true,
      onboardingDone: true,
    });
  },

  quickDemoSignIn: async () => {
    await get().updateSettings({ isAuthenticated: true, onboardingDone: true });
  },

  signOut: async () => {
    await get().updateSettings({ isAuthenticated: false });
  },

  markOwnerUpdateSent: async () => {
    await get().updateSettings({ lastOwnerUpdateAt: Date.now() });
    get().showToast('Owner WhatsApp update ready!');
  },

  setListening: (isListening) => set({ isListening }),

  setLiveTranscript: (liveTranscript, uncertainWords = []) =>
    set({ liveTranscript, uncertainWords }),

  setPendingConfirmation: (pendingConfirmation) => set({ pendingConfirmation }),

  setVoiceAnswer: (voiceAnswer) => set({ voiceAnswer }),

  showToast: (message, undoEntryId) => {
    const id = `toast-${Date.now()}`;
    set({ toast: { id, message, undoEntryId } });
    setTimeout(() => {
      if (get().toast?.id === id) {
        set({ toast: null });
      }
    }, 5500);
  },

  clearToast: () => set({ toast: null }),

  setFlowState: (flowStatus, flowMessage = '') => set({ flowStatus, flowMessage }),

  saveConfirmedEntry: async (parsed) => {
    const now = Date.now();
    const fpKey = `${parsed.customerName.toLowerCase()}|${parsed.type}|${parsed.totalAmount}`;
    const last = get().lastSavedFingerprint;
    if (last && last.key === fpKey && now - last.ts < 5000) {
      get().showToast(`Duplicate skipped: ${parsed.customerName} ₹${parsed.totalAmount}`);
      return { entryId: '', duplicateBlocked: true };
    }

    let customerId = parsed.customerId;
    if (!customerId) {
      const existing = await db.customers
        .filter((c) => c.name.toLowerCase() === parsed.customerName.trim().toLowerCase())
        .first();
      if (existing) {
        customerId = existing.id;
      } else {
        const created = await get().addCustomer({
          name: parsed.customerName.trim() || 'Walk-in Customer',
          phone: '',
          preferredLanguage: get().settings.language,
        });
        customerId = created.id;
      }
    }

    const description =
      parsed.items.length > 0
        ? parsed.items.map((i) => `${i.quantity} ${i.unit} ${i.name.toLowerCase()}`).join(', ')
        : parsed.type === 'payment'
          ? 'Cash payment'
          : 'Credit entry';

    const entryId = await get().addManualEntry({
      customerId,
      type: parsed.type,
      items: parsed.items,
      description,
      amount: parsed.totalAmount,
      method: parsed.type === 'payment' ? 'cash' : 'credit',
      rawTranscript: parsed.rawTranscript,
      createdAt: now,
    });

    set({
      lastSavedFingerprint: { key: fpKey, ts: now },
      pendingConfirmation: null,
    });
    get().showToast(`Saved ${parsed.customerName} ₹${parsed.totalAmount}`, entryId);
    return { entryId, duplicateBlocked: false };
  },

  addManualEntry: async (entry) => {
    const now = entry.createdAt ?? Date.now();
    const id = `ent-${now}-${Math.random().toString(36).slice(2, 6)}`;
    await db.entries.add({ ...entry, id, createdAt: now });
    await db.customers.update(entry.customerId, { updatedAt: now });
    return id;
  },

  updateEntry: async (id, patch) => {
    await db.entries.update(id, patch);
  },

  deleteEntry: async (id) => {
    const existing = await db.entries.get(id);
    if (!existing) return;
    await db.entries.delete(id);
    get().showToast(`Deleted entry ₹${existing.amount}`);
  },

  undoEntry: async (id) => {
    await db.entries.delete(id);
    set({ toast: null });
    get().showToast('Last entry undone');
  },

  addCustomer: async (data) => {
    const now = Date.now();
    const customer: Customer = {
      ...data,
      id: `cust-${now}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };
    await db.customers.add(customer);
    return customer;
  },

  updateCustomer: async (id, patch) => {
    await db.customers.update(id, { ...patch, updatedAt: Date.now() });
  },

  upsertPriceItem: async (item) => {
    await db.priceItems.put(item);
  },

  deletePriceItem: async (id) => {
    await db.priceItems.delete(id);
  },

  learnDictionary: async (spoken, corrected, category = 'general') => {
    const cleanSpoken = spoken.trim().toLowerCase();
    const cleanCorrected = corrected.trim();
    if (!cleanSpoken || !cleanCorrected || cleanSpoken === cleanCorrected.toLowerCase()) return;
    const existing = await db.dictionary.where('spoken').equals(cleanSpoken).first();
    if (existing) {
      await db.dictionary.update(existing.id, { corrected: cleanCorrected, category });
    } else {
      await db.dictionary.add({
        id: `dict-${Date.now()}`,
        spoken: cleanSpoken,
        corrected: cleanCorrected,
        category,
        createdAt: Date.now(),
      });
    }
  },

  resetSampleData: async () => {
    await resetToSampleData(true);
    get().showToast('Sample data restored');
  },
}));
