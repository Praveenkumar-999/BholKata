import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { ConfirmationSheet } from '../components/ConfirmationSheet';
import { ListeningOverlay } from '../components/ListeningOverlay';
import { MicBlockedModal } from '../components/MicBlockedModal';
import { TopBar } from '../components/TopBar';
import { useLedgerData } from '../hooks/useLedgerData';
import { useVoiceController } from '../hooks/useVoiceController';
import { getEnSubtext, getTranslations } from '../i18n';
import { speakText } from '../services/speech';
import { useAppStore } from '../store/useAppStore';
import { formatINR } from '../utils/balance';
import { generateOwnerDailyUpdateMessage, isOwnerUpdateDue } from '../utils/ownerUpdate';
import { buildWhatsAppLink } from '../utils/reminders';

export default function HomePage() {
  const { settings, toast, undoEntry, clearToast, voiceAnswer, setVoiceAnswer, markOwnerUpdateSent } =
    useAppStore();
  const t = getTranslations(settings.language);
  const { receivedToday, todayCreditSales, totalPending, topDues, recentEntries } = useLedgerData();
  const { micBlocked, setMicBlocked, startListening, stopListening } = useVoiceController();

  const updateDue = isOwnerUpdateDue(settings);
  const ownerDailyMsg = generateOwnerDailyUpdateMessage({
    shopName: settings.shopName,
    ownerName: settings.ownerName,
    language: settings.language,
    receivedToday,
    todayCreditSales,
    totalPending,
    topDues,
  });

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <AppShell ledgerPaper>
      <TopBar
        title={`${t.greetingPrefix} ${settings.ownerName}!`}
        subtitle={`${settings.shopName} · ${todayFormatted}`}
        showOfflinePill
        showSettingsButton
        speakSummaryText={`${t.receivedToday} ${formatINR(receivedToday)}. ${t.totalPending} ${formatINR(totalPending)}.`}
      />

      <main className="flex-1 px-page-margin pb-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg pt-gutter-xs items-start">
        {/* Left Column on Desktop: Hero Mic + Voice Answer + Today Summary */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
          {/* Hero Glowing Orb Microphone */}
          <section
            aria-label={t.voiceEntry}
            className="flex flex-col items-center justify-center gap-gutter-sm py-gutter-xs lg:bg-surface-container lg:rounded-lg lg:p-gutter-xl lg:shadow-[0_8px_24px_-4px_rgba(31,41,55,0.07)]"
          >
            <div className="relative flex items-center justify-center w-52 h-52">
              <span
                className="orb-ring-outer absolute inset-0 rounded-full bg-gradient-to-tr from-accent to-primary pointer-events-none"
                aria-hidden="true"
              />
              <span
                className="orb-ring-inner absolute inset-3 rounded-full bg-gradient-to-br from-accent to-primary pointer-events-none"
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={startListening}
                aria-label={t.tapAndSpeak}
                className="relative z-10 w-44 h-44 rounded-full bg-gradient-to-br from-primary to-success text-on-primary flex flex-col items-center justify-center shadow-[0_16px_36px_rgba(20,83,45,0.36)] ring-4 ring-accent/40 hover:opacity-95 active:scale-95 transition-transform duration-state-change focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent"
              >
                <span
                  className="material-symbols-outlined text-[68px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  mic
                </span>
              </button>
            </div>
            <div className="text-center">
              <p className="font-title text-title-lg text-primary">{t.tapAndSpeak}</p>
              <p className="font-label text-label-md text-on-surface-variant">
                {getEnSubtext(settings.language, 'tapAndSpeak') ?? t.voiceEntry}
              </p>
            </div>
          </section>

          {/* Spoken Query Answer Banner */}
          {voiceAnswer && (
            <section
              role="status"
              aria-label="Voice query answer"
              className="bg-primary-container border-2 border-primary rounded-lg p-gutter-md flex items-start justify-between gap-gutter-sm shadow-sm"
            >
              <div>
                <p className="font-title text-title-md text-on-primary-container">{voiceAnswer.title}</p>
                <p className="font-body text-body-md text-on-primary-container">{voiceAnswer.body}</p>
              </div>
              <button
                type="button"
                onClick={() => setVoiceAnswer(null)}
                aria-label="Dismiss answer"
                className="w-9 h-9 rounded-full bg-surface-container text-on-surface flex items-center justify-center shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </section>
          )}

          {/* Two Stat Cards Side by Side */}
          <section aria-label="Today summary" className="grid grid-cols-2 gap-gutter-md">
            <article className="bg-surface-container rounded-lg p-gutter-md shadow-[0_8px_24px_-4px_rgba(31,41,55,0.07)] flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">{t.receivedToday}</span>
              {getEnSubtext(settings.language, 'receivedToday') && (
                <span className="text-[11px] text-outline -mt-1">
                  {getEnSubtext(settings.language, 'receivedToday')}
                </span>
              )}
              <p className="font-display text-display-lg-mobile text-success tabular-nums">
                {formatINR(receivedToday)}
              </p>
            </article>

            <article className="bg-surface-container rounded-lg p-gutter-md shadow-[0_8px_24px_-4px_rgba(31,41,55,0.07)] flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-on-surface-variant">{t.totalPending}</span>
              {getEnSubtext(settings.language, 'totalPending') && (
                <span className="text-[11px] text-outline -mt-1">
                  {getEnSubtext(settings.language, 'totalPending')}
                </span>
              )}
              <p className="font-display text-display-lg-mobile text-error tabular-nums">
                {formatINR(totalPending)}
              </p>
            </article>
          </section>
        </div>

        {/* Right Column on Desktop: Owner WhatsApp Update + Top Dues + Recent Entries + Toast */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          {updateDue && (
            <section
              aria-label="Owner daily WhatsApp update"
              className="bg-primary-container border-2 border-primary rounded-lg p-gutter-md flex items-center justify-between gap-gutter-md shadow-sm"
            >
              <div className="flex items-center gap-gutter-sm min-w-0">
                <span className="material-symbols-outlined text-[28px] text-primary shrink-0" aria-hidden="true">
                  chat
                </span>
                <div className="min-w-0">
                  <p className="font-title text-title-md text-on-primary-container leading-tight">
                    Daily WhatsApp Update Ready
                  </p>
                  <p className="font-label text-label-md text-on-primary-container/80 truncate">
                    Send {formatINR(receivedToday)} received · {formatINR(totalPending)} pending to {settings.ownerPhone}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-gutter-xs shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    speakText(
                      `Daily update ready. Received today ${formatINR(receivedToday)}. Total pending ${formatINR(
                        totalPending,
                      )}.`,
                      settings.language,
                      settings.voiceSpeed,
                    )
                  }
                  aria-label="Hear daily update"
                  className="w-11 h-11 rounded-full bg-surface-container text-primary flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                    volume_up
                  </span>
                </button>
                <a
                  href={buildWhatsAppLink(settings.ownerPhone, ownerDailyMsg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => void markOwnerUpdateSent()}
                  className="min-h-[48px] px-gutter-md rounded-lg bg-primary text-on-primary font-label text-label-md inline-flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    send
                  </span>
                  <span>Send</span>
                </a>
              </div>
            </section>
          )}

          {/* Top Dues Strip */}
          <section aria-labelledby="top-dues-heading" className="flex flex-col gap-gutter-sm">
            <div className="flex items-baseline justify-between">
              <h2 id="top-dues-heading" className="font-title text-title-md text-on-surface">
                {t.topDues}
                {getEnSubtext(settings.language, 'topDues') ? (
                  <span className="ml-2 text-[12px] font-normal text-on-surface-variant">
                    {getEnSubtext(settings.language, 'topDues')}
                  </span>
                ) : null}
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-gutter-sm">
              {topDues.map((item) => (
                <Link
                  key={item.customer.id}
                  to={`/customers/${item.customer.id}`}
                  className="bg-surface-container rounded-lg p-gutter-sm md:p-gutter-md shadow-[0_4px_14px_rgba(31,41,55,0.05)] flex flex-col items-center gap-gutter-xs text-center hover:bg-surface-container-low"
                >
                  <div className="w-10 h-10 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
                    <span className="font-label text-label-lg">{item.customer.name.charAt(0)}</span>
                  </div>
                  <span className="font-label text-label-md text-on-surface truncate w-full">
                    {item.customer.name}
                  </span>
                  <span className="font-label text-label-lg text-error tabular-nums">
                    {formatINR(item.balance)}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* Recent Entries */}
          <section aria-labelledby="recent-heading" className="flex flex-col gap-gutter-sm">
            <div>
              <h2 id="recent-heading" className="font-title text-title-md text-on-surface">
                {t.recentEntries}
                {getEnSubtext(settings.language, 'recentEntries') ? (
                  <span className="ml-2 text-[12px] font-normal text-on-surface-variant">
                    {getEnSubtext(settings.language, 'recentEntries')}
                  </span>
                ) : null}
              </h2>
            </div>

            <ul className="flex flex-col gap-gutter-sm">
              {recentEntries.map(({ entry, customer }) => {
                const isCredit = entry.type === 'credit';
                return (
                  <li key={entry.id}>
                    <Link
                      to={customer ? `/customers/${customer.id}` : '/customers'}
                      className="bg-surface-container rounded-lg p-gutter-md shadow-[0_6px_18px_rgba(31,41,55,0.05)] flex items-center justify-between gap-gutter-md hover:bg-surface-container-low"
                    >
                      <div className="flex items-center gap-gutter-md min-w-0">
                        <span
                          className={`w-1.5 h-11 rounded-full shrink-0 ${isCredit ? 'bg-error' : 'bg-success'}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="font-title text-title-md text-on-surface truncate">
                            {customer?.name ?? 'Customer'}
                          </p>
                          <p className="font-label text-label-md text-on-surface-variant truncate">
                            {entry.description}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`font-title text-title-lg tabular-nums shrink-0 ${
                          isCredit ? 'text-error' : 'text-success'
                        }`}
                      >
                        {isCredit ? '-' : '+'}
                        {formatINR(entry.amount)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Undo Last Entry Toast */}
          {toast && (
            <div
              role="status"
              className="bg-on-surface text-surface rounded-lg px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md shadow-[0_8px_24px_rgba(31,41,55,0.18)]"
            >
              <div className="flex items-center gap-gutter-sm min-w-0">
                <span className="material-symbols-outlined text-[20px] text-accent shrink-0" aria-hidden="true">
                  check_circle
                </span>
                <span className="font-label text-label-md truncate">{toast.message}</span>
              </div>
              {toast.undoEntryId ? (
                <button
                  type="button"
                  onClick={() => void undoEntry(toast.undoEntryId!)}
                  className="inline-flex items-center gap-gutter-xs text-accent font-label text-label-md shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    undo
                  </span>
                  <span>{t.undoLastEntry}</span>
                </button>
              ) : (
                <button type="button" onClick={clearToast} aria-label="Dismiss" className="text-surface/80">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    close
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </main>

      <ListeningOverlay onStop={(override) => void stopListening(override)} />
      <ConfirmationSheet onSayAgain={startListening} />
      <MicBlockedModal open={micBlocked} onClose={() => setMicBlocked(false)} />
    </AppShell>
  );
}
