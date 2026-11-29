import { Link } from 'react-router-dom';
import { getEnSubtext, getTranslations } from '../i18n';
import { speakText } from '../services/speech';
import { useAppStore } from '../store/useAppStore';

interface TopBarProps {
  title: string;
  subtitle: string;
  titleSubtext?: string | null;
  showOfflinePill?: boolean;
  showSettingsButton?: boolean;
  speakSummaryText?: string;
}

export function TopBar({
  title,
  subtitle,
  titleSubtext,
  showOfflinePill = false,
  showSettingsButton = false,
  speakSummaryText,
}: TopBarProps) {
  const { settings, isOnline, cycleLanguage } = useAppStore();
  const t = getTranslations(settings.language);
  const offlineLabel = isOnline ? t.savedOffline : t.offlineMode;
  const offlineEn = getEnSubtext(settings.language, isOnline ? 'savedOffline' : 'offlineMode');

  return (
    <header className="px-page-margin pt-gutter-lg pb-gutter-sm flex flex-col gap-gutter-sm">
      <div className="flex items-start justify-between gap-gutter-sm">
        <div className="min-w-0">
          <h1 className="font-headline text-headline-lg text-on-surface truncate">{title}</h1>
          {titleSubtext && (
            <p className="font-label text-[12px] text-on-surface-variant -mt-0.5">{titleSubtext}</p>
          )}
          <p className="font-label text-label-md text-on-surface-variant">{subtitle}</p>
        </div>

        <div className="flex items-center gap-gutter-xs shrink-0">
          <button
            type="button"
            onClick={() =>
              speakText(speakSummaryText || `${title}. ${subtitle}`, settings.language, settings.voiceSpeed)
            }
            aria-label="Read screen aloud"
            title="Read screen aloud"
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-accent-container text-on-accent-container shadow-[0_4px_12px_rgba(31,41,55,0.06)] hover:opacity-90"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              volume_up
            </span>
          </button>
          {showSettingsButton && (
            <Link
              to="/settings"
              aria-label="Settings"
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-surface-container text-on-surface shadow-[0_4px_12px_rgba(31,41,55,0.06)] hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-[22px] text-primary" aria-hidden="true">
                settings
              </span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => void cycleLanguage()}
            aria-label="Switch language"
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-sm rounded-full bg-surface-container text-on-surface shadow-[0_4px_12px_rgba(31,41,55,0.06)] hover:bg-surface-container-low active:scale-95 transition-transform duration-state-change shrink-0"
          >
            <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
              translate
            </span>
            <span className="font-label text-label-md whitespace-nowrap">{t.langName}</span>
          </button>
        </div>
      </div>

      {showOfflinePill && (
        <div className="flex items-center gap-gutter-xs">
          <span
            className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full ${
              isOnline
                ? 'bg-primary-container text-on-primary-container'
                : 'bg-accent-container text-on-accent-container'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {isOnline ? 'offline_pin' : 'cloud_off'}
            </span>
            <span className="font-label text-label-md">
              {offlineLabel}
              {offlineEn ? ` · ${offlineEn}` : ''}
            </span>
          </span>
        </div>
      )}
    </header>
  );
}
