import type { LanguageCode } from '../types/ledger';
import { en, type TranslationDict } from './en';
import { te } from './te';
import { hi } from './hi';
import { ta } from './ta';
import { kn } from './kn';

export const TRANSLATIONS: Record<LanguageCode, TranslationDict> = {
  te,
  hi,
  ta,
  kn,
  en,
};

export const LANGUAGE_OPTIONS: Array<{ code: LanguageCode; label: string; native: string; short: string; speechLocale: string }> = [
  { code: 'te', label: 'Telugu', native: 'తెలుగు', short: 'తె', speechLocale: 'te-IN' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', short: 'हि', speechLocale: 'hi-IN' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்', short: 'த', speechLocale: 'ta-IN' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ', short: 'ಕ', speechLocale: 'kn-IN' },
  { code: 'en', label: 'English', native: 'English', short: 'EN', speechLocale: 'en-IN' },
];

export function getTranslations(lang: LanguageCode): TranslationDict {
  return TRANSLATIONS[lang] ?? te;
}

export function getEnSubtext(lang: LanguageCode, key: keyof TranslationDict): string | null {
  if (lang === 'en') return null;
  const val = en[key];
  return typeof val === 'string' ? val : null;
}
