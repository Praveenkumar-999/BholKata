import { convertSpokenNumbers } from './numbers';
import type { DictionaryEntry, LanguageCode } from '../types/ledger';

export interface FlowCleanupResult {
  rawText: string;
  cleanedText: string;
  appliedCommand: string | null;
}

const FILLER_REGEX = /\b(uh+|umm+|er+|ah+|ante|matlab|actually|basically|like)\b[,\s]*/gi;

function resolveSelfCorrections(text: string): string {
  // Handle "X, no wait, Y" or "X sorry Y" or "X kaadu Y" or "X nahi Y"
  return text.replace(
    /(\b\d+(?:\.\d+)?\s*(?:kg|l|litre|litres|rupees|rupaye)?|\b\w+)\s*,?\s*(?:no wait|wait|sorry|actually|kaadu|nahi)\s*,?\s*([^,.;!?]+)/gi,
    '$2',
  );
}

function applyDictionaryToText(text: string, dictionary: DictionaryEntry[]): string {
  let out = text;
  for (const d of dictionary) {
    const regex = new RegExp(`\\b${d.spoken.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    out = out.replace(regex, d.corrected);
  }
  return out;
}

export function cleanDictationRuleBased(
  rawText: string,
  dictionary: DictionaryEntry[] = [],
): string {
  let text = rawText.trim();
  if (!text) return '';

  text = text.replace(FILLER_REGEX, ' ');
  text = resolveSelfCorrections(text);
  text = applyDictionaryToText(text, dictionary);
  text = convertSpokenNumbers(text);
  text = text.replace(/\s+/g, ' ').trim();

  if (text.length > 0) {
    text = text.charAt(0).toUpperCase() + text.slice(1);
  }
  if (text.length > 0 && !/[.!?]$/.test(text)) {
    text += '.';
  }
  return text;
}

export function applyFlowCommandRuleBased(
  currentText: string,
  commandText: string,
): { text: string; appliedCommand: string | null } {
  const cmd = commandText.trim().toLowerCase();
  const base = currentText.trim();

  if (/\b(make it polite|polite)\b/i.test(cmd)) {
    const cleaned = base.replace(/[.!]+$/, '');
    const polite = cleaned.toLowerCase().startsWith('namaste') || cleaned.toLowerCase().startsWith('please')
      ? `${cleaned}. Thank you!`
      : `Namaste ji, ${cleaned.charAt(0).toLowerCase() + cleaned.slice(1)}. Please let us know if you need anything.`;
    return { text: polite, appliedCommand: 'Make it polite' };
  }

  if (/\b(make it shorter|shorter|short)\b/i.test(cmd)) {
    const words = base.split(/\s+/);
    const short = words.length > 10 ? `${words.slice(0, 10).join(' ')}...` : base;
    return { text: short, appliedCommand: 'Make it shorter' };
  }

  const changeAmountMatch = cmd.match(/change amount to\s*(?:₹)?\s*(\d+)/i);
  if (changeAmountMatch) {
    const newAmt = changeAmountMatch[1];
    const updated = /₹?\d[\d,]*/.test(base)
      ? base.replace(/₹?\d[\d,]*/, `₹${newAmt}`)
      : `${base} ₹${newAmt}`;
    return { text: updated, appliedCommand: `Change amount to ₹${newAmt}` };
  }

  if (/\btranslate to telugu\b/i.test(cmd)) {
    const amtMatch = base.match(/₹?\s*(\d[\d,]*)/);
    const amt = amtMatch ? `₹${amtMatch[1].replace(/,/g, '')}` : '';
    const translated = amt
      ? `నమస్తే గారు, మీ ${amt} బాకీ ఉంది. దయచేసి వీలైనప్పుడు పంపించండి. ధన్యవాదాలు.`
      : `నమస్తే గారు, దయచేసి మీ బాకీని వీలైనప్పుడు చెల్లించండి. ధన్యవాదాలు.`;
    return { text: translated, appliedCommand: 'Translate to Telugu' };
  }

  if (/\btranslate to hindi\b/i.test(cmd)) {
    const amtMatch = base.match(/₹?\s*(\d[\d,]*)/);
    const amt = amtMatch ? `₹${amtMatch[1].replace(/,/g, '')}` : '';
    const translated = amt
      ? `नमस्ते जी, आपका ${amt} बकाया है। कृपया सुविधा अनुसार भेज दीजिए। धन्यवाद।`
      : `नमस्ते जी, कृपया अपना बकाया सुविधा अनुसार जमा कर दें। धन्यवाद।`;
    return { text: translated, appliedCommand: 'Translate to Hindi' };
  }

  if (/\btranslate to english\b/i.test(cmd)) {
    const amtMatch = base.match(/₹?\s*(\d[\d,]*)/);
    const amt = amtMatch ? `₹${amtMatch[1].replace(/,/g, '')}` : '';
    const translated = amt
      ? `Namaste ji, your balance of ${amt} is pending. Please send it when convenient. Thank you.`
      : `Namaste ji, please settle your pending balance when convenient. Thank you.`;
    return { text: translated, appliedCommand: 'Translate to English' };
  }

  return { text: cleanDictationRuleBased(commandText), appliedCommand: null };
}

export async function runFlowCleanup(params: {
  rawText: string;
  currentText?: string;
  command?: string;
  language: LanguageCode;
  dictionary: DictionaryEntry[];
  isOnline?: boolean;
}): Promise<FlowCleanupResult> {
  if (params.isOnline !== false) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch('/api/flow-cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          rawText: params.rawText,
          currentText: params.currentText,
          command: params.command,
          language: params.language,
          dictionary: params.dictionary.map((d) => ({ spoken: d.spoken, corrected: d.corrected })),
        }),
      });
      clearTimeout(timer);
      if (res.ok) {
        const json = (await res.json()) as {
          fallback?: boolean;
          data?: { cleanedText: string; appliedCommand: string | null };
        };
        if (!json.fallback && json.data?.cleanedText) {
          return {
            rawText: params.rawText,
            cleanedText: json.data.cleanedText,
            appliedCommand: json.data.appliedCommand ?? null,
          };
        }
      }
    } catch {
      // Fallback to local rule-based Flow engine
    }
  }

  if (params.command && params.currentText) {
    const res = applyFlowCommandRuleBased(params.currentText, params.command);
    return {
      rawText: params.rawText,
      cleanedText: res.text,
      appliedCommand: res.appliedCommand,
    };
  }

  return {
    rawText: params.rawText,
    cleanedText: cleanDictationRuleBased(params.rawText, params.dictionary),
    appliedCommand: null,
  };
}
