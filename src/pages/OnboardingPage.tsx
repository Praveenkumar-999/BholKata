import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTranslations, LANGUAGE_OPTIONS } from '../i18n';
import { speakText } from '../services/speech';
import { useAppStore } from '../store/useAppStore';
import type { LanguageCode } from '../types/ledger';

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { settings, setLanguage, completeOnboarding } = useAppStore();
  const [step, setStep] = useState<'language' | 'walkthrough'>('language');
  const [walkStep, setWalkStep] = useState(0);

  const lang = settings.language;
  const t = getTranslations(lang);

  const cycleVoiceLang = () => {
    const order: LanguageCode[] = ['te', 'hi', 'ta', 'kn', 'en'];
    const next = order[(order.indexOf(lang) + 1) % order.length];
    void setLanguage(next);
    const nextT = getTranslations(next);
    speakText(nextT.chooseLanguagePrompt, next, settings.voiceSpeed);
  };

  const walkthroughSteps = [
    {
      icon: 'mic',
      title: t.onboardingSpeakTitle,
      desc: t.onboardingSpeakDesc,
      bg: 'bg-primary text-on-primary',
    },
    {
      icon: 'check_circle',
      title: t.onboardingConfirmTitle,
      desc: t.onboardingConfirmDesc,
      bg: 'bg-accent text-on-accent',
    },
    {
      icon: 'offline_pin',
      title: t.onboardingDoneTitle,
      desc: t.onboardingDoneDesc,
      bg: 'bg-success text-on-primary',
    },
  ];

  const finishOnboarding = async () => {
    await completeOnboarding();
    navigate('/auth', { replace: true });
  };

  if (step === 'walkthrough') {
    const cur = walkthroughSteps[walkStep];
    return (
      <div className="min-h-screen w-full bg-surface ledger-paper flex items-center justify-center md:py-10">
        <div className="min-h-screen md:min-h-[700px] w-full max-w-md md:max-w-lg mx-auto flex flex-col justify-between bg-surface md:bg-surface-container md:rounded-xl md:shadow-xl px-page-margin py-gutter-xl gap-gutter-lg">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-on-primary">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                menu_book
              </span>
            </div>
            <span className="font-title text-title-lg text-on-surface">BolKhata</span>
          </div>
          <button
            type="button"
            onClick={() => void finishOnboarding()}
            className="font-label text-label-md text-primary px-gutter-sm py-1"
          >
            Skip
          </button>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center text-center gap-gutter-xl">
          <div className={`w-36 h-36 rounded-full ${cur.bg} flex items-center justify-center shadow-xl`}>
            <span className="material-symbols-outlined text-[68px]" aria-hidden="true">
              {cur.icon}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <h1 className="font-headline text-headline-lg text-on-surface">{cur.title}</h1>
            <p className="font-body text-body-lg text-on-surface-variant">{cur.desc}</p>
          </div>

          <div className="flex items-center gap-gutter-sm" aria-label="Onboarding steps">
            {walkthroughSteps.map((_, idx) => (
              <span
                key={idx}
                className={`h-2.5 rounded-full transition-all ${
                  idx === walkStep ? 'w-8 bg-primary' : 'w-2.5 bg-surface-container-high'
                }`}
              />
            ))}
          </div>
        </main>

        <footer className="flex flex-col gap-gutter-sm">
          {walkStep < walkthroughSteps.length - 1 ? (
            <button
              type="button"
              onClick={() => setWalkStep((s) => s + 1)}
              className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[64px] rounded-lg bg-primary text-on-primary font-title text-title-md shadow-[0_8px_20px_rgba(20,83,45,0.26)]"
            >
              <span>{t.next}</span>
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void finishOnboarding()}
              className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[64px] rounded-lg bg-primary text-on-primary font-title text-title-md shadow-[0_8px_20px_rgba(20,83,45,0.26)]"
            >
              <span>{t.skipToHome}</span>
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                check_circle
              </span>
            </button>
          )}
        </footer>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-surface ledger-paper flex items-center justify-center md:py-10">
      <div className="min-h-screen md:min-h-0 w-full max-w-md md:max-w-2xl mx-auto flex flex-col justify-between bg-surface md:bg-surface-container md:rounded-xl md:shadow-xl px-page-margin md:p-gutter-xl py-gutter-xl gap-gutter-lg">
      {/* Top Brand + Read Aloud */}
      <header className="flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-on-primary shadow-[0_4px_12px_rgba(20,83,45,0.24)]">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              menu_book
            </span>
          </div>
          <span className="font-title text-title-lg text-on-surface">BolKhata</span>
        </div>

        <button
          type="button"
          onClick={() => speakText(t.chooseLanguagePrompt, lang, settings.voiceSpeed)}
          aria-label="Hear language question aloud"
          className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary-container text-on-primary-container hover:opacity-90 active:scale-95 transition-transform duration-state-change"
        >
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            volume_up
          </span>
        </button>
      </header>

      {/* Main Voice Prompt + Language Options */}
      <main className="flex-1 flex flex-col items-center justify-center gap-gutter-lg">
        <section className="text-center flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-on-surface text-balance">
            {t.chooseLanguagePrompt}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">{t.chooseLanguageSub}</p>
        </section>

        {/* Glowing Voice Orb */}
        <section aria-label="Speak your language" className="flex flex-col items-center gap-gutter-sm">
          <div className="relative flex items-center justify-center w-44 h-44">
            <span
              className="orb-ring-inner absolute inset-1 rounded-full bg-gradient-to-br from-accent to-primary pointer-events-none"
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={cycleVoiceLang}
              aria-label="Speak your language"
              className="relative z-10 w-36 h-36 rounded-full bg-gradient-to-br from-primary to-success text-on-primary flex items-center justify-center shadow-[0_14px_32px_rgba(20,83,45,0.34)] ring-4 ring-accent/40 hover:opacity-95 active:scale-95 transition-transform duration-state-change"
            >
              <span
                className="material-symbols-outlined text-[56px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                mic
              </span>
            </button>
          </div>

          <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-accent-container text-on-accent-container">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              graphic_eq
            </span>
            <span className="font-label text-label-md">“{t.langName}”</span>
          </div>
        </section>

        {/* Language Cards */}
        <section aria-label="Available languages" className="w-full flex flex-col gap-gutter-sm">
          {LANGUAGE_OPTIONS.map((opt) => {
            const selected = opt.code === lang;
            return (
              <button
                key={opt.code}
                type="button"
                aria-pressed={selected}
                onClick={() => void setLanguage(opt.code)}
                className={`w-full rounded-lg p-gutter-md flex items-center justify-between gap-gutter-md text-left transition-transform duration-state-change active:scale-[0.98] ${
                  selected
                    ? 'bg-primary-container border-2 border-primary shadow-[0_6px_18px_rgba(20,83,45,0.12)]'
                    : 'bg-surface-container border-2 border-transparent shadow-[0_6px_18px_rgba(31,41,55,0.05)] hover:bg-surface-container-low'
                }`}
              >
                <div className="flex items-center gap-gutter-md">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                      selected ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface'
                    }`}
                  >
                    <span className="font-title text-title-md">{opt.short}</span>
                  </div>
                  <div>
                    <p
                      className={`font-title text-title-lg ${
                        selected ? 'text-on-primary-container' : 'text-on-surface'
                      }`}
                    >
                      {opt.native}
                    </p>
                    <p
                      className={`font-label text-label-md ${
                        selected ? 'text-on-primary-container' : 'text-on-surface-variant'
                      }`}
                    >
                      {opt.label}
                    </p>
                  </div>
                </div>
                <span
                  className={`material-symbols-outlined text-[28px] ${
                    selected ? 'text-primary' : 'text-outline-variant'
                  }`}
                  style={selected ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  {selected ? 'check_circle' : 'radio_button_unchecked'}
                </span>
              </button>
            );
          })}
        </section>
      </main>

      {/* Primary Continue CTA */}
      <footer>
        <button
          type="button"
          onClick={() => setStep('walkthrough')}
          className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[64px] px-gutter-xl py-gutter-md rounded-lg bg-primary text-on-primary shadow-[0_8px_20px_rgba(20,83,45,0.26)] hover:opacity-95 active:scale-[0.98] transition-transform duration-state-change"
        >
          <span className="font-title text-title-md">{t.continueIn}</span>
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </footer>
      </div>
    </div>
  );
}
