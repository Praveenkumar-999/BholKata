import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { TopBar } from '../components/TopBar';
import { useLedgerData } from '../hooks/useLedgerData';
import { getTranslations } from '../i18n';
import {
  buildOverdueRemindersDigest,
  fetchWhatsAppLogs,
  sendOwnerWhatsAppNow,
  type WhatsAppDeliveryLog,
} from '../services/autoWhatsapp';
import { speakText } from '../services/speech';
import { useAppStore } from '../store/useAppStore';
import type { OwnerUpdateFrequency } from '../types/ledger';
import { formatINR } from '../utils/balance';
import { exportBackupJSON, exportLedgerCSV, triggerDownload } from '../utils/export';
import { generateOwnerDailyUpdateMessage } from '../utils/ownerUpdate';
import { buildWhatsAppLink } from '../utils/reminders';

export default function ReportsPage() {
  const { settings, updateSettings, markOwnerUpdateSent, showToast } = useAppStore();
  const t = getTranslations(settings.language);
  const { todayCreditSales, receivedToday, totalPending, topDues, overdueSummaries, last7Days } = useLedgerData();
  const [waLogs, setWaLogs] = useState<WhatsAppDeliveryLog[]>([]);
  const [waProvider, setWaProvider] = useState('simulated');

  useEffect(() => {
    void fetchWhatsAppLogs().then((res) => {
      setWaLogs(res.logs);
      setWaProvider(res.provider);
    });
  }, []);

  const ownerDailyMsg = generateOwnerDailyUpdateMessage({
    shopName: settings.shopName,
    ownerName: settings.ownerName,
    language: settings.language,
    receivedToday,
    todayCreditSales,
    totalPending,
    topDues,
  });

  const maxDayVal = Math.max(100, ...last7Days.map((d) => Math.max(d.credit, d.received)));

  const handleSpeakSummary = () => {
    const topStr = topDues.map((d) => `${d.customer.name} ${formatINR(d.balance)}`).join(', ');
    const text = `Today credit sales ${formatINR(todayCreditSales)}. Payments received ${formatINR(
      receivedToday,
    )}. Total pending ${formatINR(totalPending)}. Top dues: ${topStr}.`;
    speakText(text, settings.language, settings.voiceSpeed);
  };

  const handleCsvExport = async () => {
    const csv = await exportLedgerCSV();
    triggerDownload(`bolkhata-ledger-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv');
    showToast('Exported CSV ledger');
  };

  const handleJsonBackup = async () => {
    const json = await exportBackupJSON();
    triggerDownload(`bolkhata-backup-${new Date().toISOString().slice(0, 10)}.json`, json, 'application/json');
    showToast('Backup JSON downloaded');
  };

  const handleAutoSendNow = async () => {
    if (!settings.ownerPhone.trim()) {
      showToast('Set Owner WhatsApp Phone in Settings first');
      return;
    }
    const digest = buildOverdueRemindersDigest(overdueSummaries);
    const full = digest ? `${ownerDailyMsg}\n\n${digest}` : ownerDailyMsg;
    const log = await sendOwnerWhatsAppNow(settings.ownerPhone, full);
    if (log) {
      await markOwnerUpdateSent();
      const updated = await fetchWhatsAppLogs();
      setWaLogs(updated.logs);
      setWaProvider(updated.provider);
      showToast(`Auto-sent to owner WhatsApp (${log.provider})`);
    } else {
      showToast('Could not reach auto-sender server');
    }
  };

  return (
    <AppShell>
      <TopBar title={t.reportsTitle} subtitle={settings.shopName} showSettingsButton />

      <main className="flex-1 px-page-margin pb-gutter-xl flex flex-col gap-gutter-lg pt-gutter-xs">
        {/* Spoken Summary Button */}
        <button
          type="button"
          onClick={handleSpeakSummary}
          className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[56px] px-gutter-lg rounded-lg bg-primary text-on-primary shadow-[0_6px_16px_rgba(20,83,45,0.24)] font-label text-label-lg"
        >
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            volume_up
          </span>
          <span>{t.speakSummary}</span>
        </button>

        {/* Today's Stats */}
        <section className="grid grid-cols-2 gap-gutter-md">
          <div className="bg-surface-container rounded-lg p-gutter-md shadow-[0_8px_24px_-4px_rgba(31,41,55,0.06)]">
            <span className="font-label text-label-md text-on-surface-variant block">{t.todayCreditSales}</span>
            <p className="font-display text-display-lg-mobile text-error tabular-nums mt-1">
              {formatINR(todayCreditSales)}
            </p>
          </div>
          <div className="bg-surface-container rounded-lg p-gutter-md shadow-[0_8px_24px_-4px_rgba(31,41,55,0.06)]">
            <span className="font-label text-label-md text-on-surface-variant block">{t.todayReceived}</span>
            <p className="font-display text-display-lg-mobile text-success tabular-nums mt-1">
              {formatINR(receivedToday)}
            </p>
          </div>
        </section>

        {/* Last 7 Days Chart */}
        <section className="bg-surface-container rounded-lg p-gutter-lg shadow-[0_8px_24px_-4px_rgba(31,41,55,0.06)] flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-on-surface">{t.last7Days}</h2>
            <div className="flex items-center gap-gutter-sm text-[12px] font-label">
              <span className="inline-flex items-center gap-1 text-error">
                <span className="w-2.5 h-2.5 rounded-full bg-error" /> Credit
              </span>
              <span className="inline-flex items-center gap-1 text-success">
                <span className="w-2.5 h-2.5 rounded-full bg-success" /> Received
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-36 pt-2">
            {last7Days.map((d, idx) => (
              <div key={idx} className="flex flex-col items-center gap-1 h-full justify-end">
                <div className="flex items-end gap-1 h-28 w-full justify-center">
                  <div
                    title={`Credit ${formatINR(d.credit)}`}
                    className="w-2.5 rounded-t-sm bg-error/85 transition-all"
                    style={{ height: `${Math.max(6, Math.round((d.credit / maxDayVal) * 100))}%` }}
                  />
                  <div
                    title={`Received ${formatINR(d.received)}`}
                    className="w-2.5 rounded-t-sm bg-success transition-all"
                    style={{ height: `${Math.max(6, Math.round((d.received / maxDayVal) * 100))}%` }}
                  />
                </div>
                <span className="font-label text-[11px] text-on-surface-variant">{d.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Owner WhatsApp Time-to-Time Daily Update */}
        <section className="bg-primary-container/60 border border-primary/30 rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[26px] text-primary" aria-hidden="true">
                chat
              </span>
              <div>
                <h2 className="font-title text-title-md text-on-primary-container">Owner WhatsApp Daily Update</h2>
                <p className="font-label text-label-md text-on-primary-container/80">
                  To: {settings.ownerPhone || 'Set owner phone in Settings'}
                </p>
              </div>
            </div>
            <select
              aria-label="Owner update schedule"
              value={settings.ownerUpdateFrequency}
              onChange={(e) => void updateSettings({ ownerUpdateFrequency: e.target.value as OwnerUpdateFrequency })}
              className="rounded-sm border border-outline-variant bg-surface-container px-gutter-sm py-2 font-label text-label-md"
            >
              <option value="hourly">Every 1 hour</option>
              <option value="morning_evening">Morning &amp; Night</option>
              <option value="daily_night">Daily Night</option>
            </select>
          </div>

          <pre className="whitespace-pre-wrap font-body text-[15px] bg-surface-container rounded-sm p-gutter-md text-on-surface border border-outline-variant">
            {ownerDailyMsg}
          </pre>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              onClick={() => void handleAutoSendNow()}
              className="w-full min-h-[56px] rounded-lg bg-primary text-on-primary font-label text-label-md inline-flex items-center justify-center gap-gutter-xs shadow px-gutter-md"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                schedule_send
              </span>
              <span>Auto-Send All Reminders Now</span>
            </button>

            <a
              href={buildWhatsAppLink(settings.ownerPhone, ownerDailyMsg)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => void markOwnerUpdateSent()}
              className="w-full min-h-[56px] rounded-lg bg-accent-container text-on-accent-container font-label text-label-md inline-flex items-center justify-center gap-gutter-xs px-gutter-md"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                open_in_new
              </span>
              <span>Open in WhatsApp App</span>
            </a>
          </div>

          <div className="text-[12px] text-on-primary-container/80 flex items-center justify-between flex-wrap gap-2">
            <span>Auto-scheduler: {settings.ownerUpdateEnabled ? 'ON' : 'OFF'} · Provider: {waProvider}</span>
            {waLogs.length > 0 && (
              <span>Last auto-sent: {new Date(waLogs[0].timestamp).toLocaleTimeString('en-IN')}</span>
            )}
          </div>
        </section>

        {/* Quick Tools: Price List, Export CSV, Print PDF, Backup JSON, Settings */}
        <section className="flex flex-col gap-gutter-sm">
          <Link
            to="/prices"
            className="bg-surface-container rounded-lg p-gutter-md shadow-[0_6px_18px_rgba(31,41,55,0.05)] flex items-center justify-between"
          >
            <div className="flex items-center gap-gutter-md">
              <span className="material-symbols-outlined text-[24px] text-primary" aria-hidden="true">
                sell
              </span>
              <span className="font-title text-title-md text-on-surface">{t.priceList}</span>
            </div>
            <span className="material-symbols-outlined text-[22px] text-outline" aria-hidden="true">
              chevron_right
            </span>
          </Link>

          <button
            type="button"
            onClick={() => void handleCsvExport()}
            className="bg-surface-container rounded-lg p-gutter-md shadow-[0_6px_18px_rgba(31,41,55,0.05)] flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-gutter-md">
              <span className="material-symbols-outlined text-[24px] text-primary" aria-hidden="true">
                download
              </span>
              <span className="font-title text-title-md text-on-surface">Export CSV Ledger</span>
            </div>
            <span className="material-symbols-outlined text-[22px] text-outline" aria-hidden="true">
              chevron_right
            </span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="bg-surface-container rounded-lg p-gutter-md shadow-[0_6px_18px_rgba(31,41,55,0.05)] flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-gutter-md">
              <span className="material-symbols-outlined text-[24px] text-primary" aria-hidden="true">
                print
              </span>
              <span className="font-title text-title-md text-on-surface">Print / Save PDF Statement</span>
            </div>
            <span className="material-symbols-outlined text-[22px] text-outline" aria-hidden="true">
              chevron_right
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleJsonBackup()}
            className="bg-surface-container rounded-lg p-gutter-md shadow-[0_6px_18px_rgba(31,41,55,0.05)] flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-gutter-md">
              <span className="material-symbols-outlined text-[24px] text-primary" aria-hidden="true">
                backup
              </span>
              <span className="font-title text-title-md text-on-surface">Backup JSON</span>
            </div>
            <span className="material-symbols-outlined text-[22px] text-outline" aria-hidden="true">
              chevron_right
            </span>
          </button>

          <Link
            to="/settings"
            className="bg-surface-container rounded-lg p-gutter-md shadow-[0_6px_18px_rgba(31,41,55,0.05)] flex items-center justify-between"
          >
            <div className="flex items-center gap-gutter-md">
              <span className="material-symbols-outlined text-[24px] text-primary" aria-hidden="true">
                settings
              </span>
              <span className="font-title text-title-md text-on-surface">{t.settings}</span>
            </div>
            <span className="material-symbols-outlined text-[22px] text-outline" aria-hidden="true">
              chevron_right
            </span>
          </Link>
        </section>
      </main>
    </AppShell>
  );
}
