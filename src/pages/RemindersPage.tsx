import { useState } from 'react';
import { AppShell } from '../components/AppShell';
import { FlowField } from '../components/FlowField';
import { TopBar } from '../components/TopBar';
import { useLedgerData } from '../hooks/useLedgerData';
import { getTranslations } from '../i18n';
import { buildOverdueRemindersDigest, sendOwnerWhatsAppNow } from '../services/autoWhatsapp';
import { speakText } from '../services/speech';
import { useAppStore } from '../store/useAppStore';
import { formatINR } from '../utils/balance';
import { buildSmsLink, buildWhatsAppLink, generateReminderMessage } from '../utils/reminders';

export default function RemindersPage() {
  const { settings, showToast } = useAppStore();
  const t = getTranslations(settings.language);
  const { overdueSummaries } = useLedgerData();

  const [customMessages, setCustomMessages] = useState<Record<string, string>>({});

  const getMessage = (customerId: string, name: string, balance: number, days: number, lang = settings.language) => {
    return customMessages[customerId] ?? generateReminderMessage(name, balance, days, lang);
  };

  const handleRemindAll = async () => {
    if (overdueSummaries.length === 0) return;
    const summaryText = `Sending ${overdueSummaries.length} overdue reminders automatically to owner WhatsApp.`;
    speakText(summaryText, settings.language, settings.voiceSpeed);
    const digest = buildOverdueRemindersDigest(overdueSummaries);
    if (settings.ownerPhone.trim()) {
      const log = await sendOwnerWhatsAppNow(settings.ownerPhone, digest);
      if (log) {
        showToast(`Auto-sent ${overdueSummaries.length} reminders to owner WhatsApp (${log.provider})`);
        return;
      }
    }
    showToast(`Prepared reminders for ${overdueSummaries.length} overdue customers`);
  };

  return (
    <AppShell>
      <TopBar
        title={t.remindersTitle}
        subtitle={`${overdueSummaries.length} ${t.overdueCustomers}`}
      />

      <main className="flex-1 px-page-margin pb-gutter-xl flex flex-col gap-gutter-lg pt-gutter-xs">
        {/* Remind All Overdue CTA */}
        <button
          type="button"
          onClick={() => void handleRemindAll()}
          className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[60px] px-gutter-lg py-gutter-md rounded-lg bg-primary text-on-primary shadow-[0_8px_20px_rgba(20,83,45,0.24)] hover:opacity-95 active:scale-[0.98] transition-transform duration-state-change"
        >
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            campaign
          </span>
          <span className="font-label text-label-lg">
            {t.remindAllOverdue} ({overdueSummaries.length})
          </span>
        </button>

        {/* Reminder Cards */}
        <section aria-label="Overdue reminders" className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
          {overdueSummaries.map((item) => {
            const msg = getMessage(
              item.customer.id,
              item.customer.name,
              item.balance,
              item.overdueDays,
              item.customer.preferredLanguage ?? settings.language,
            );
            const isHigh = item.overdueDays >= 10;

            return (
              <article
                key={item.customer.id}
                className="bg-surface-container rounded-lg p-gutter-lg shadow-[0_8px_24px_-4px_rgba(31,41,55,0.06)] flex flex-col gap-gutter-md"
              >
                <div className="flex items-center justify-between gap-gutter-md">
                  <div className="flex items-center gap-gutter-sm">
                    <div
                      className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                        isHigh
                          ? 'bg-error-container text-on-error-container'
                          : 'bg-accent-container text-on-accent-container'
                      }`}
                    >
                      <span className="font-title text-title-md">{item.customer.name.charAt(0)}</span>
                    </div>
                    <div>
                      <h2 className="font-title text-title-md text-on-surface">{item.customer.name}</h2>
                      <span
                        className={`font-label text-label-md ${
                          isHigh ? 'text-error' : 'text-on-accent-container'
                        }`}
                      >
                        {item.overdueDays} {t.daysOverdue}
                      </span>
                    </div>
                  </div>
                  <span className="font-display text-display-lg-mobile text-error tabular-nums">
                    {formatINR(item.balance)}
                  </span>
                </div>

                {/* Editable Reminder Note with Flow Mode */}
                <FlowField
                  value={msg}
                  onChange={(val) =>
                    setCustomMessages((prev) => ({
                      ...prev,
                      [item.customer.id]: val,
                    }))
                  }
                  ariaLabel={`Reminder message for ${item.customer.name}`}
                  multiline
                  rows={2}
                />

                <div className="grid grid-cols-3 gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() =>
                      speakText(msg, item.customer.preferredLanguage ?? settings.language, settings.voiceSpeed)
                    }
                    className="inline-flex items-center justify-center gap-gutter-xs min-h-[56px] px-gutter-sm rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container-high active:scale-95 transition-transform duration-state-change"
                  >
                    <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                      volume_up
                    </span>
                    <span className="font-label text-label-md">{t.playVoice}</span>
                  </button>

                  <a
                    href={buildWhatsAppLink(item.customer.phone, msg)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-gutter-xs min-h-[56px] px-gutter-sm rounded-lg bg-accent-container text-on-accent-container hover:opacity-90 active:scale-95 transition-transform duration-state-change"
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      chat
                    </span>
                    <span className="font-label text-label-md">{t.whatsapp}</span>
                  </a>

                  <a
                    href={buildSmsLink(item.customer.phone, msg)}
                    className="inline-flex items-center justify-center gap-gutter-xs min-h-[56px] px-gutter-sm rounded-lg bg-primary-container text-on-primary-container hover:opacity-90 active:scale-95 transition-transform duration-state-change"
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      sms
                    </span>
                    <span className="font-label text-label-md">{t.sms}</span>
                  </a>
                </div>
              </article>
            );
          })}
        </section>
      </main>
    </AppShell>
  );
}
