import type { LanguageCode } from '../types/ledger';
import { formatINR } from './balance';

export function generateReminderMessage(
  name: string,
  balance: number,
  overdueDays: number,
  lang: LanguageCode,
): string {
  const amt = formatINR(balance);
  if (lang === 'te') {
    return `${name} గారు, మీ ${amt} బాకీ ${overdueDays} రోజులుగా పెండింగ్‌లో ఉంది. దయచేసి వీలైనప్పుడు పంపించండి.`;
  }
  if (lang === 'hi') {
    return `${name} जी, आपका ${amt} बकाया ${overdueDays} दिनों से बाकी है। कृपया जल्द भेज दीजिए।`;
  }
  if (lang === 'ta') {
    return `${name} அவர்களே, உங்கள் ${amt} பாக்கி ${overdueDays} நாட்களாக நிலுவையில் உள்ளது. தயவுசெய்து விரைவில் அனுப்பவும்.`;
  }
  if (lang === 'kn') {
    return `${name} ಅವರೇ, ನಿಮ್ಮ ${amt} ಬಾಕಿ ${overdueDays} ದಿನಗಳಿಂದ ಬಾಕಿ ಇದೆ. ದಯವಿಟ್ಟು ಶೀಘ್ರದಲ್ಲೇ ಕಳುಹಿಸಿ.`;
  }
  return `${name} ji, your ${amt} balance is ${overdueDays} days overdue. Please pay soon.`;
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const base = normalized ? `https://wa.me/${normalized}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function buildSmsLink(phone: string, message: string): string {
  const digits = phone.replace(/[^\d+]/g, '');
  return `sms:${digits}?body=${encodeURIComponent(message)}`;
}
