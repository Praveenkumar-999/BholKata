import type { AppSettings, CustomerSummary, LanguageCode } from '../types/ledger';
import { formatINR } from './balance';

export function generateOwnerDailyUpdateMessage(params: {
  shopName: string;
  ownerName: string;
  language: LanguageCode;
  receivedToday: number;
  todayCreditSales: number;
  totalPending: number;
  topDues: CustomerSummary[];
  now?: number;
}): string {
  const {
    shopName,
    ownerName,
    language,
    receivedToday,
    todayCreditSales,
    totalPending,
    topDues,
    now = Date.now(),
  } = params;

  const timeStr = new Date(now).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateStr = new Date(now).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });

  const duesLines =
    topDues.length > 0
      ? topDues
          .slice(0, 3)
          .map((d, idx) => `${idx + 1}. ${d.customer.name}: ${formatINR(d.balance)}`)
          .join('\n')
      : 'None';

  if (language === 'te') {
    return `📒 *${shopName} — రోజువారీ ఖాతా అప్‌డేట్* (${dateStr}, ${timeStr})
నమస్తే ${ownerName} గారు,

✅ ఈరోజు వసూలు: ${formatINR(receivedToday)}
📝 ఈరోజు ఉధార్: ${formatINR(todayCreditSales)}
⏳ మొత్తం బాకీ: ${formatINR(totalPending)}

👥 పెద్ద బాకీలు:
${duesLines}

— BolKhata Voice Khata`;
  }

  if (language === 'hi') {
    return `📒 *${shopName} — दैनिक खाता अपडेट* (${dateStr}, ${timeStr})
नमस्ते ${ownerName} जी,

✅ आज मिला: ${formatINR(receivedToday)}
📝 आज उधार दिया: ${formatINR(todayCreditSales)}
⏳ कुल बकाया: ${formatINR(totalPending)}

👥 बड़े बकाया:
${duesLines}

— BolKhata Voice Khata`;
  }

  return `📒 *${shopName} — Daily Khata Update* (${dateStr}, ${timeStr})
Namaste ${ownerName} ji,

✅ Received today: ${formatINR(receivedToday)}
📝 Credit given today: ${formatINR(todayCreditSales)}
⏳ Total pending: ${formatINR(totalPending)}

👥 Top dues:
${duesLines}

— BolKhata Voice Khata`;
}

export function isOwnerUpdateDue(settings: AppSettings, now = Date.now()): boolean {
  if (!settings.ownerUpdateEnabled || !settings.ownerPhone.trim()) return false;
  const elapsedMs = now - (settings.lastOwnerUpdateAt || 0);
  const HOUR = 60 * 60 * 1000;

  if (settings.ownerUpdateFrequency === 'hourly') {
    return elapsedMs >= HOUR;
  }
  if (settings.ownerUpdateFrequency === 'morning_evening') {
    return elapsedMs >= 6 * HOUR;
  }
  return elapsedMs >= 12 * HOUR;
}
