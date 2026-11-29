import { useState } from 'react';
import { getTranslations } from '../i18n';
import { useAppStore } from '../store/useAppStore';

interface ListeningOverlayProps {
  onStop: (overrideTranscript?: string) => void;
}

const SAMPLE_VOICE_PHRASES = [
  'Ramesh took 2 kg rice and 1 litre oil, pay later',
  'Who owes me money?',
  'Add payment 500 for Lakshmi',
  'What did I earn today?',
  'Undo last entry',
];

export function ListeningOverlay({ onStop }: ListeningOverlayProps) {
  const { isListening, liveTranscript, setLiveTranscript, settings } = useAppStore();
  const t = getTranslations(settings.language);
  const [manualVoiceInput, setManualVoiceInput] = useState('');

  if (!isListening) return null;

  const displayText = liveTranscript || manualVoiceInput;

  const highlightTokens = (text: string) => {
    const words = text.split(/(\s+)/);
    return words.map((w, idx) => {
      const clean = w.toLowerCase().replace(/[.,!?]/g, '');
      const isHighlight =
        /^\d+$/.test(clean) ||
        /^₹\d+/.test(clean) ||
        ['ramesh', 'lakshmi', 'suresh', 'fatima', 'venkat', 'rice', 'oil', 'kg', 'l', 'litre', 'sugar', 'dal'].includes(
          clean,
        );
      if (isHighlight) {
        return (
          <span key={idx} className="text-accent">
            {w}
          </span>
        );
      }
      return <span key={idx}>{w}</span>;
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.listening}
      className="fixed inset-0 z-40 bg-primary text-on-primary flex flex-col justify-between w-full px-page-margin py-gutter-xl"
    >
      <div className="w-full max-w-2xl mx-auto flex-1 flex flex-col justify-between">
      {/* Top Status */}
      <header className="flex items-center justify-between gap-gutter-md">
        <div className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-on-primary-container text-on-primary">
          <span
            className="material-symbols-outlined text-[20px] text-accent"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            graphic_eq
          </span>
          <span className="font-label text-label-lg">{t.listening}</span>
        </div>
        <span className="font-label text-label-md text-primary-container">{t.langName}</span>
      </header>

      {/* Animated Waveform Around Orb + Live Transcript */}
      <main className="flex-1 flex flex-col items-center justify-center gap-gutter-lg py-gutter-md text-center">
        <div className="flex items-center justify-center gap-gutter-sm">
          <div className="flex items-center gap-gutter-xs h-20" aria-hidden="true">
            <span className="wave-bar wave-bar-1 w-2 h-14 rounded-full bg-accent" />
            <span className="wave-bar wave-bar-2 w-2 h-20 rounded-full bg-on-primary" />
            <span className="wave-bar wave-bar-3 w-2 h-16 rounded-full bg-accent" />
          </div>

          <div className="w-32 h-32 rounded-full bg-gradient-to-br from-accent to-success p-1 shadow-[0_0_40px_rgba(245,158,11,0.38)] flex items-center justify-center">
            <div className="w-full h-full rounded-full bg-primary flex items-center justify-center">
              <span
                className="material-symbols-outlined text-[52px] text-on-primary"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                mic
              </span>
            </div>
          </div>

          <div className="flex items-center gap-gutter-xs h-20" aria-hidden="true">
            <span className="wave-bar wave-bar-4 w-2 h-16 rounded-full bg-accent" />
            <span className="wave-bar wave-bar-5 w-2 h-20 rounded-full bg-on-primary" />
            <span className="wave-bar wave-bar-6 w-2 h-14 rounded-full bg-accent" />
          </div>
        </div>

        {/* Large White Transcript with Saffron Highlights */}
        <div className="w-full px-gutter-sm min-h-[76px] flex items-center justify-center">
          <p className="font-headline text-headline-lg text-on-primary text-pretty">
            {displayText ? <>“{highlightTokens(displayText)}”</> : '“...”'}
          </p>
        </div>

        {/* Hint Chips */}
        <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
          <span className="font-label text-label-md px-gutter-md py-gutter-xs rounded-full bg-on-primary-container text-primary-container">
            {t.sayAName}
          </span>
          <span className="font-label text-label-md px-gutter-md py-gutter-xs rounded-full bg-on-primary-container text-primary-container">
            {t.sayItems}
          </span>
          <span className="font-label text-label-md px-gutter-md py-gutter-xs rounded-full bg-on-primary-container text-primary-container">
            {t.sayAmount}
          </span>
        </div>

        {/* Fallback / Demo Voice Input for Desktop or No-Mic Browsers */}
        <div className="w-full bg-on-primary-container/70 rounded-lg p-gutter-sm flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-xs">
            <input
              type="text"
              value={manualVoiceInput}
              onChange={(e) => {
                setManualVoiceInput(e.target.value);
                setLiveTranscript(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && manualVoiceInput.trim()) {
                  onStop(manualVoiceInput.trim());
                  setManualVoiceInput('');
                }
              }}
              placeholder="Or type / tap sample phrase..."
              aria-label="Simulate voice transcript"
              className="flex-1 bg-surface text-on-surface rounded-sm px-gutter-sm py-2 text-[15px] border-none focus:ring-2 focus:ring-accent"
            />
            <button
              type="button"
              onClick={() => {
                if (!manualVoiceInput.trim()) return;
                onStop(manualVoiceInput.trim());
                setManualVoiceInput('');
              }}
              className="px-gutter-md py-2 rounded-sm bg-accent text-on-accent font-label text-label-md shrink-0"
            >
              Send
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 justify-center">
            {SAMPLE_VOICE_PHRASES.slice(0, 3).map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => {
                  onStop(phrase);
                  setManualVoiceInput('');
                }}
                className="px-2.5 py-1 rounded-full bg-primary text-primary-container border border-primary-container/30 text-[12px] font-label hover:opacity-90"
              >
                {phrase}
              </button>
            ))}
          </div>
        </div>
      </main>

      {/* Large Red Stop Button */}
      <footer className="pb-gutter-sm">
        <button
          type="button"
          onClick={() => {
            onStop(displayText || undefined);
            setManualVoiceInput('');
          }}
          className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[64px] px-gutter-xl py-gutter-md rounded-full bg-error text-on-error shadow-[0_12px_28px_rgba(185,28,28,0.45)] hover:opacity-95 active:scale-[0.98] transition-transform duration-state-change focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-on-error"
        >
          <span
            className="material-symbols-outlined text-[30px]"
            style={{ fontVariationSettings: "'FILL' 1" }}
            aria-hidden="true"
          >
            stop_circle
          </span>
          <span className="font-title text-title-lg">{t.stop}</span>
        </button>
      </footer>
      </div>
    </div>
  );
}
