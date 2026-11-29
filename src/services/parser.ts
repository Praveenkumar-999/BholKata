import { convertSpokenNumbers } from './numbers';
import type {
  Customer,
  DictionaryEntry,
  LanguageCode,
  LineItem,
  ParsedVoiceCommand,
  ParsedVoiceEntry,
  ParsedVoiceQuery,
  PriceItem,
  VoiceIntentResult,
} from '../types/ledger';

export interface ParseContext {
  language: LanguageCode;
  customers: Customer[];
  priceList: PriceItem[];
  dictionary: DictionaryEntry[];
  isOnline?: boolean;
}

function applyDictionary(text: string, dictionary: DictionaryEntry[]): string {
  let out = text;
  for (const d of dictionary) {
    const regex = new RegExp(`\\b${escapeRegExp(d.spoken)}\\b`, 'gi');
    out = out.replace(regex, d.corrected);
  }
  return out;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function findMatchingCustomers(text: string, customers: Customer[]): Customer[] {
  const lower = text.toLowerCase();
  const exactMatches = customers.filter((c) => lower.includes(c.name.toLowerCase()));
  if (exactMatches.length > 0) return exactMatches;

  // Fuzzy prefix/soundex-like check for similar sounding names
  const words = lower.split(/\s+/).filter((w) => w.length >= 3);
  const fuzzy: Customer[] = [];
  for (const c of customers) {
    const cn = c.name.toLowerCase();
    for (const w of words) {
      if (cn.startsWith(w.slice(0, 3)) || w.startsWith(cn.slice(0, 3))) {
        if (!fuzzy.some((f) => f.id === c.id)) fuzzy.push(c);
      }
    }
  }
  return fuzzy;
}

function extractAmount(text: string): number | null {
  const rupeeMatch = text.match(/(?:₹|rs\.?|rupees?|rupaye|rupaayilu)\s*(\d+(?:\.\d+)?)/i);
  if (rupeeMatch) return Math.round(Number(rupeeMatch[1]));

  const trailingRupee = text.match(/(\d+(?:\.\d+)?)\s*(?:₹|rs\.?|rupees?|rupaye|rupaayilu|రూపాయలు|रुपये)/i);
  if (trailingRupee) return Math.round(Number(trailingRupee[1]));

  return null;
}

function extractItems(text: string, priceList: PriceItem[]): LineItem[] {
  const items: LineItem[] = [];
  const lower = text.toLowerCase();

  for (const p of priceList) {
    const names = [p.name.toLowerCase(), ...p.aliases.map((a) => a.toLowerCase())];
    for (const alias of names) {
      const qtyBefore = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*(kg|kgs|kilo|g|gm|l|litre|liter|litres|pack|pc|pcs)?\\s*(?:of\\s+)?\\b${escapeRegExp(alias)}\\b`, 'i');
      const m1 = lower.match(qtyBefore);
      if (m1) {
        const qty = Number(m1[1]) || 1;
        const unit = m1[2] ? normalizeUnit(m1[2]) : p.unit;
        if (!items.some((it) => it.name === p.name)) {
          items.push({
            name: p.name,
            quantity: qty,
            unit,
            price: Math.round(qty * p.price),
          });
        }
        break;
      }
      const plain = new RegExp(`\\b${escapeRegExp(alias)}\\b`, 'i');
      if (plain.test(lower) && !items.some((it) => it.name === p.name)) {
        items.push({
          name: p.name,
          quantity: 1,
          unit: p.unit,
          price: p.price,
        });
        break;
      }
    }
  }

  return items;
}

function normalizeUnit(u: string): string {
  const low = u.toLowerCase();
  if (low.startsWith('kg') || low === 'kilo') return 'kg';
  if (low === 'l' || low.startsWith('lit')) return 'L';
  if (low.startsWith('pc')) return 'pc';
  return low;
}

function extractStandaloneName(text: string): string {
  const cleaned = text
    .replace(/\b(add|payment|credit|udhaar|udhar|took|take|for|from|to|ki|ko|lo|rayi|rasuko|pay|later|paid|cash|upi|rupees|rupaye|rs)\b/gi, ' ')
    .replace(/[₹\d.,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const firstWord = cleaned.split(' ').find((w) => w.length >= 2);
  if (!firstWord) return '';
  return firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
}

export function validateParsedEntry(data: unknown): data is ParsedVoiceEntry {
  if (!data || typeof data !== 'object') return false;
  const d = data as Partial<ParsedVoiceEntry>;
  return (
    d.intent === 'entry' &&
    typeof d.customerName === 'string' &&
    (d.type === 'credit' || d.type === 'payment') &&
    typeof d.totalAmount === 'number' &&
    Number.isFinite(d.totalAmount) &&
    d.totalAmount >= 0 &&
    Array.isArray(d.items)
  );
}

export function parseVoiceRuleBased(rawTranscript: string, ctx: ParseContext): VoiceIntentResult {
  const withDict = applyDictionary(rawTranscript, ctx.dictionary);
  const normalized = convertSpokenNumbers(withDict);
  const lower = normalized.toLowerCase();

  // 1. Check Commands
  if (/\b(undo|cancel last|delete last|వెనక్కి|रद्द)\b/i.test(lower)) {
    const cmd: ParsedVoiceCommand = {
      intent: 'command',
      commandType: 'undo_last',
      rawTranscript,
    };
    return cmd;
  }

  if (/\b(open customers|show customers|customers list)\b/i.test(lower)) {
    return { intent: 'command', commandType: 'open_customers', rawTranscript };
  }
  if (/\b(open reminders|show reminders)\b/i.test(lower)) {
    return { intent: 'command', commandType: 'open_reminders', rawTranscript };
  }
  if (/\b(open reports|show reports)\b/i.test(lower)) {
    return { intent: 'command', commandType: 'open_reports', rawTranscript };
  }
  if (/\b(open home|go home)\b/i.test(lower)) {
    return { intent: 'command', commandType: 'open_home', rawTranscript };
  }
  if (/\bremind\b/i.test(lower)) {
    const matched = findMatchingCustomers(normalized, ctx.customers);
    return {
      intent: 'command',
      commandType: 'remind_customer',
      customerName: matched[0]?.name ?? extractStandaloneName(normalized),
      rawTranscript,
    };
  }

  // 2. Check Queries
  if (/\b(who owes|owes me|pending money|baaki|బాకీ ఎవరు|किसका बाकी)\b/i.test(lower)) {
    return { intent: 'query', queryType: 'who_owes', rawTranscript };
  }
  if (/\b(overdue|late)\b/i.test(lower)) {
    return { intent: 'query', queryType: 'overdue_customers', rawTranscript };
  }
  if (/\b(earn today|earned today|received today|today.?s? (?:earning|collection|sales))\b/i.test(lower)) {
    return { intent: 'query', queryType: 'today_earnings', rawTranscript };
  }
  if (/\b(how much does|balance of|owe\??$|బాకీ ఎంత|कितना बाकी)\b/i.test(lower)) {
    const matched = findMatchingCustomers(normalized, ctx.customers);
    return {
      intent: 'query',
      queryType: 'customer_balance',
      customerName: matched[0]?.name ?? extractStandaloneName(normalized),
      rawTranscript,
    };
  }

  // 3. Entry (credit or payment)
  const isPayment = /\b(payment|paid|received|gave|icchadu|ichindi|diya|diye|cash|upi|ఇచ్చారు|दिया|मिला)\b/i.test(lower) &&
    !/\b(pay later|udhaar|udhar|credit|baaki|బాకీ|उधार)\b/i.test(lower);

  const matchedCustomers = findMatchingCustomers(normalized, ctx.customers);
  const customer = matchedCustomers.length === 1 ? matchedCustomers[0] : undefined;
  const customerName = customer?.name ?? matchedCustomers[0]?.name ?? extractStandaloneName(normalized) ?? '';

  const items = isPayment ? [] : extractItems(normalized, ctx.priceList);
  const explicitAmount = extractAmount(normalized);
  const fallbackDigitMatch = normalized.match(/\b(\d+(?:\.\d+)?)\b/);
  const itemsTotal = items.reduce((s, it) => s + it.price, 0);

  let totalAmount = explicitAmount ?? (itemsTotal > 0 ? itemsTotal : 0);
  if (totalAmount === 0 && isPayment && fallbackDigitMatch) {
    totalAmount = Math.round(Number(fallbackDigitMatch[1]));
  } else if (totalAmount === 0 && !isPayment && items.length === 0 && fallbackDigitMatch) {
    totalAmount = Math.round(Number(fallbackDigitMatch[1]));
  }

  const uncertainWords: string[] = [];
  if (!customerName) uncertainWords.push('customer');
  if (totalAmount <= 0) uncertainWords.push('amount');

  let followUpQuestion: string | undefined;
  if (!customerName) {
    followUpQuestion = 'Which customer is this for?';
  } else if (totalAmount <= 0) {
    followUpQuestion = `How much is the amount for ${customerName}?`;
  }

  const entry: ParsedVoiceEntry = {
    intent: 'entry',
    customerName: customerName || 'Unknown',
    customerId: customer?.id,
    type: isPayment ? 'payment' : 'credit',
    items,
    totalAmount,
    confidence: uncertainWords.length === 0 ? 0.92 : 0.6,
    uncertainWords,
    followUpQuestion,
    ambiguousCustomers: matchedCustomers.length > 1 ? matchedCustomers : undefined,
    rawTranscript,
  };

  return entry;
}

export async function parseVoiceTranscript(rawTranscript: string, ctx: ParseContext): Promise<VoiceIntentResult> {
  if (ctx.isOnline !== false) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch('/api/parse-voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          transcript: rawTranscript,
          language: ctx.language,
          customers: ctx.customers.map((c) => ({ name: c.name })),
          priceList: ctx.priceList.map((p) => ({ name: p.name, unit: p.unit, price: p.price })),
          dictionary: ctx.dictionary.map((d) => ({ spoken: d.spoken, corrected: d.corrected })),
        }),
      });
      clearTimeout(timer);
      if (res.ok) {
        const json = (await res.json()) as { fallback?: boolean; data?: VoiceIntentResult };
        if (!json.fallback && json.data) {
          if (json.data.intent === 'entry' && validateParsedEntry({ ...json.data, rawTranscript })) {
            const matched = findMatchingCustomers(json.data.customerName, ctx.customers);
            return {
              ...json.data,
              customerId: matched[0]?.id,
              rawTranscript,
            };
          }
          if (json.data.intent === 'query' || json.data.intent === 'command') {
            return { ...json.data, rawTranscript };
          }
        }
      }
    } catch {
      // Fall back to local rule-based Demo Mode parser
    }
  }
  return parseVoiceRuleBased(rawTranscript, ctx);
}
