import { getTranslations } from '../i18n';
import type { LanguageCode } from '../types/ledger';

export interface STTCallbacks {
  onInterim: (transcript: string) => void;
  onFinal: (transcript: string, confidence: number) => void;
  onError: (code: 'permission-denied' | 'no-speech' | 'unsupported' | 'network' | 'aborted', message: string) => void;
  onEnd: () => void;
}

export interface STTProvider {
  readonly name: string;
  isSupported(): boolean;
  start(locale: string, callbacks: STTCallbacks): void;
  stop(): void;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string; message?: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string; confidence: number };
  }>;
}

export class WebSpeechSTTProvider implements STTProvider {
  readonly name = 'web-speech';
  private recognition: BrowserSpeechRecognition | null = null;
  private stoppedManually = false;

  isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }

  start(locale: string, callbacks: STTCallbacks): void {
    if (!this.isSupported()) {
      callbacks.onError('unsupported', 'Web Speech API is not supported in this browser.');
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      callbacks.onError('unsupported', 'SpeechRecognition unavailable');
      return;
    }

    this.stoppedManually = false;
    const rec = new Ctor();
    rec.lang = locale;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let accumulatedFinal = '';

    rec.onresult = (event) => {
      let interim = '';
      let lastConfidence = 0.9;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const txt = res[0]?.transcript ?? '';
        if (typeof res[0]?.confidence === 'number' && res[0].confidence > 0) {
          lastConfidence = res[0].confidence;
        }
        if (res.isFinal) {
          accumulatedFinal = `${accumulatedFinal} ${txt}`.trim();
        } else {
          interim = `${interim} ${txt}`.trim();
        }
      }
      const combined = `${accumulatedFinal} ${interim}`.trim();
      callbacks.onInterim(combined);
      if (accumulatedFinal && !interim) {
        callbacks.onFinal(accumulatedFinal, lastConfidence);
      }
    };

    rec.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        callbacks.onError('permission-denied', 'Microphone permission blocked.');
      } else if (event.error === 'no-speech') {
        callbacks.onError('no-speech', 'No speech detected.');
      } else if (event.error === 'network') {
        callbacks.onError('network', 'Speech recognition network error.');
      } else if (event.error === 'aborted' && this.stoppedManually) {
        // Ignore manual stop abort
      } else {
        callbacks.onError('aborted', event.message || event.error);
      }
    };

    rec.onend = () => {
      callbacks.onEnd();
    };

    this.recognition = rec;
    try {
      rec.start();
    } catch {
      callbacks.onError('aborted', 'Could not start microphone.');
    }
  }

  stop(): void {
    this.stoppedManually = true;
    try {
      this.recognition?.stop();
    } catch {
      // ignore
    }
    this.recognition = null;
  }
}

let activeSTTProvider: STTProvider = new WebSpeechSTTProvider();

export function setSTTProvider(provider: STTProvider) {
  activeSTTProvider = provider;
}

export function getSTTProvider(): STTProvider {
  return activeSTTProvider;
}

export function speakText(text: string, language: LanguageCode, rate = 1): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const t = getTranslations(language);
    utter.lang = t.speechLocale;
    utter.rate = Math.max(0.6, Math.min(1.6, rate));
    const voices = window.speechSynthesis.getVoices();
    const match = voices.find((v) => v.lang.toLowerCase().startsWith(language));
    if (match) utter.voice = match;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore synthesis failures in headless environments
  }
}
