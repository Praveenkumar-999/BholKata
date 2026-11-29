export type LanguageCode = 'te' | 'hi' | 'ta' | 'kn' | 'en';

export type TextSizeScale = 'normal' | 'large' | 'xl';

export type OwnerUpdateFrequency = 'hourly' | 'morning_evening' | 'daily_night';

export type EntryType = 'credit' | 'payment';

export interface LineItem {
  name: string;
  quantity: number;
  unit: string;
  price: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  notes?: string;
  preferredLanguage?: LanguageCode;
  createdAt: number;
  updatedAt: number;
}

export interface LedgerEntry {
  id: string;
  customerId: string;
  type: EntryType;
  items: LineItem[];
  description: string;
  amount: number;
  method?: 'cash' | 'upi' | 'credit';
  rawTranscript?: string;
  createdAt: number;
}

export interface PriceItem {
  id: string;
  name: string;
  aliases: string[];
  unit: string;
  price: number;
}

export interface DictionaryEntry {
  id: string;
  spoken: string;
  corrected: string;
  category: 'customer' | 'item' | 'general';
  createdAt: number;
}

export interface AppSettings {
  id: 'singleton';
  language: LanguageCode;
  shopName: string;
  ownerName: string;
  ownerPhone: string;
  pin: string;
  isAuthenticated: boolean;
  ownerUpdateEnabled: boolean;
  ownerUpdateFrequency: OwnerUpdateFrequency;
  lastOwnerUpdateAt: number;
  voiceSpeed: number;
  textSize: TextSizeScale;
  onboardingDone: boolean;
}

export interface CustomerSummary {
  customer: Customer;
  totalCredit: number;
  totalPaid: number;
  balance: number;
  paidPercent: number;
  lastEntryAt: number;
  oldestUnpaidAt: number | null;
  overdueDays: number;
  lastDescription: string;
}

export interface ParsedVoiceEntry {
  intent: 'entry';
  customerName: string;
  customerId?: string;
  type: EntryType;
  items: LineItem[];
  totalAmount: number;
  confidence: number;
  uncertainWords: string[];
  followUpQuestion?: string;
  ambiguousCustomers?: Customer[];
  rawTranscript: string;
}

export interface ParsedVoiceQuery {
  intent: 'query';
  queryType: 'who_owes' | 'customer_balance' | 'today_earnings' | 'overdue_customers';
  customerName?: string;
  rawTranscript: string;
}

export interface ParsedVoiceCommand {
  intent: 'command';
  commandType:
    | 'undo_last'
    | 'remind_customer'
    | 'open_customers'
    | 'open_reminders'
    | 'open_reports'
    | 'open_home';
  customerName?: string;
  rawTranscript: string;
}

export type VoiceIntentResult = ParsedVoiceEntry | ParsedVoiceQuery | ParsedVoiceCommand;
