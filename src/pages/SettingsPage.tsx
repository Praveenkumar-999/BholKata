import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { FlowField } from '../components/FlowField';
import { getTranslations, LANGUAGE_OPTIONS } from '../i18n';
import { useAppStore } from '../store/useAppStore';
import type { LanguageCode, OwnerUpdateFrequency, TextSizeScale } from '../types/ledger';
import { restoreBackupJSON } from '../utils/export';

export default function SettingsPage() {
  const navigate = useNavigate();
  const { settings, updateSettings, resetSampleData, signOut, showToast } = useAppStore();
  const t = getTranslations(settings.language);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      await restoreBackupJSON(txt);
      showToast('Backup restored successfully');
    } catch {
      showToast('Invalid backup file');
    }
  };

  return (
    <AppShell>
      <div className="flex-1 px-page-margin py-gutter-lg flex flex-col gap-gutter-lg max-w-2xl">
      <header className="flex items-center gap-gutter-md">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Back"
          className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center shadow"
        >
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            arrow_back
          </span>
        </button>
        <h1 className="font-headline text-headline-lg text-on-surface">{t.settings}</h1>
      </header>

      <section className="bg-surface-container rounded-lg p-gutter-lg shadow flex flex-col gap-gutter-md">
        <label className="font-label text-label-md text-on-surface-variant">
          Language
          <select
            value={settings.language}
            onChange={(e) => void updateSettings({ language: e.target.value as LanguageCode })}
            className="mt-1 w-full rounded-sm border border-outline-variant bg-surface px-gutter-sm py-3 text-body-md"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.native} ({opt.label})
              </option>
            ))}
          </select>
        </label>

        <label className="font-label text-label-md text-on-surface-variant">
          Shop Name (Flow Mode enabled)
          <FlowField
            value={settings.shopName}
            onChange={(v) => void updateSettings({ shopName: v })}
            placeholder="Shop name"
          />
        </label>

        <label className="font-label text-label-md text-on-surface-variant">
          Owner Name
          <FlowField
            value={settings.ownerName}
            onChange={(v) => void updateSettings({ ownerName: v })}
            placeholder="Owner name"
          />
        </label>

        <label className="font-label text-label-md text-on-surface-variant">
          Owner WhatsApp Phone
          <input
            type="tel"
            value={settings.ownerPhone}
            onChange={(e) => void updateSettings({ ownerPhone: e.target.value })}
            placeholder="+91 98482 55667"
            className="mt-1 w-full rounded-sm border border-outline-variant bg-surface px-gutter-sm py-3 text-body-md"
          />
        </label>

        <label className="font-label text-label-md text-on-surface-variant">
          WhatsApp Update Schedule
          <select
            value={settings.ownerUpdateFrequency}
            onChange={(e) => void updateSettings({ ownerUpdateFrequency: e.target.value as OwnerUpdateFrequency })}
            className="mt-1 w-full rounded-sm border border-outline-variant bg-surface px-gutter-sm py-3 text-body-md"
          >
            <option value="hourly">Every 1 hour</option>
            <option value="morning_evening">Morning &amp; Night (every 6 hrs)</option>
            <option value="daily_night">Daily Night (every 12 hrs)</option>
          </select>
        </label>

        <label className="font-label text-label-md text-on-surface-variant">
          Voice Speed ({settings.voiceSpeed.toFixed(1)}x)
          <input
            type="range"
            min={0.7}
            max={1.4}
            step={0.1}
            value={settings.voiceSpeed}
            onChange={(e) => void updateSettings({ voiceSpeed: Number(e.target.value) })}
            className="mt-2 w-full accent-primary"
          />
        </label>

        <div>
          <span className="font-label text-label-md text-on-surface-variant block mb-2">Text Size</span>
          <div className="grid grid-cols-3 gap-gutter-sm">
            {(['normal', 'large', 'xl'] as TextSizeScale[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => void updateSettings({ textSize: sz })}
                className={`min-h-[56px] rounded-lg font-label text-label-md capitalize ${
                  settings.textSize === sz
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface'
                }`}
              >
                {sz === 'xl' ? 'Extra Large' : sz}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-gutter-sm">
        <input ref={fileRef} type="file" accept=".json" onChange={(e) => void handleRestore(e)} className="hidden" />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="min-h-[56px] rounded-lg bg-surface-container border border-outline-variant font-label text-label-lg text-on-surface flex items-center justify-center gap-gutter-sm"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            restore
          </span>
          <span>Restore JSON Backup</span>
        </button>

        <button
          type="button"
          onClick={() => void resetSampleData()}
          className="min-h-[56px] rounded-lg bg-error-container text-on-error-container font-label text-label-lg flex items-center justify-center gap-gutter-sm"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            restart_alt
          </span>
          <span>Reset Sample Data</span>
        </button>

        <button
          type="button"
          onClick={() => {
            void signOut().then(() => navigate('/auth', { replace: true }));
          }}
          className="min-h-[56px] rounded-lg bg-surface-container border border-outline-variant text-on-surface font-label text-label-lg flex items-center justify-center gap-gutter-sm"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            logout
          </span>
          <span>Sign Out</span>
        </button>
      </section>
      </div>
    </AppShell>
  );
}
