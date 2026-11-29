import type { CustomerSummary, OwnerUpdateFrequency } from '../types/ledger';
import { formatINR } from '../utils/balance';

export interface WhatsAppDeliveryLog {
  id: string;
  to: string;
  message: string;
  provider: 'meta-cloud' | 'twilio' | 'callmebot' | 'simulated';
  status: 'sent' | 'failed';
  detail: string;
  timestamp: number;
}

export function frequencyToMs(freq: OwnerUpdateFrequency): number {
  if (freq === 'hourly') return 60 * 60 * 1000;
  if (freq === 'morning_evening') return 6 * 60 * 60 * 1000;
  return 12 * 60 * 60 * 1000;
}

export function buildOverdueRemindersDigest(overdueSummaries: CustomerSummary[]): string {
  if (overdueSummaries.length === 0) return '';
  const lines = overdueSummaries.map(
    (s, idx) =>
      `${idx + 1}. ${s.customer.name} (${s.customer.phone || 'no phone'}): ${formatINR(s.balance)} · ${
        s.overdueDays
      }d overdue`,
  );
  return `🔔 *Overdue Customer Reminders (${overdueSummaries.length}):*\n${lines.join('\n')}`;
}

export async function syncOwnerAutoSchedule(params: {
  enabled: boolean;
  ownerPhone: string;
  frequency: OwnerUpdateFrequency;
  dailyMessage: string;
  overdueSummaries: CustomerSummary[];
}): Promise<void> {
  try {
    await fetch('/api/whatsapp/schedule', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        enabled: params.enabled,
        ownerPhone: params.ownerPhone,
        frequencyMs: frequencyToMs(params.frequency),
        dailyMessage: params.dailyMessage,
        overdueRemindersText: buildOverdueRemindersDigest(params.overdueSummaries),
      }),
    });
  } catch {
    // Offline: skip backend sync cleanly
  }
}

export async function sendOwnerWhatsAppNow(to: string, message: string): Promise<WhatsAppDeliveryLog | null> {
  try {
    const res = await fetch('/api/whatsapp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, message }),
    });
    if (!res.ok) return null;
    return (await res.json()) as WhatsAppDeliveryLog;
  } catch {
    return null;
  }
}

export async function fetchWhatsAppLogs(): Promise<{
  provider: string;
  logs: WhatsAppDeliveryLog[];
}> {
  try {
    const res = await fetch('/api/whatsapp/logs');
    if (!res.ok) return { provider: 'offline', logs: [] };
    return (await res.json()) as { provider: string; logs: WhatsAppDeliveryLog[] };
  } catch {
    return { provider: 'offline', logs: [] };
  }
}
