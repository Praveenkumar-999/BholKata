import React, { useCallback, useEffect, useRef, useState } from 'react';
import { db } from '../db/database';
import { getTranslations } from '../i18n';
import { runFlowCleanup } from '../services/flow';
import { getSTTProvider } from '../services/speech';
import { useAppStore } from '../store/useAppStore';

interface FlowFieldProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  multiline?: boolean;
  rows?: number;
  className?: string;
  id?: string;
}

export function FlowField({
  value,
  onChange,
  placeholder,
  ariaLabel,
  multiline = false,
  rows = 2,
  className = '',
  id,
}: FlowFieldProps) {
  const { settings, isOnline, setFlowState, learnDictionary } = useAppStore();
  const t = getTranslations(settings.language);

  const [isHoldingMic, setIsHoldingMic] = useState(false);
  const [rawTranscript, setRawTranscript] = useState('');
  const [lastCleaned, setLastCleaned] = useState('');
  const [showCompare, setShowCompare] = useState(false);
  const [commandInputOpen, setCommandInputOpen] = useState(false);
  const [commandDraft, setCommandDraft] = useState('');

  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const liveRawRef = useRef('');
  const spaceHoldActiveRef = useRef(false);

  const processDictation = useCallback(
    async (raw: string, isCommand = false) => {
      const cleanRaw = raw.trim();
      if (!cleanRaw) {
        setFlowState('idle');
        return;
      }

      setFlowState('processing', t.flowProcessing);
      const dictionary = await db.dictionary.toArray();

      const res = await runFlowCleanup({
        rawText: cleanRaw,
        currentText: isCommand ? value : undefined,
        command: isCommand ? cleanRaw : undefined,
        language: settings.language,
        dictionary,
        isOnline,
      });

      setRawTranscript(cleanRaw);
      setLastCleaned(res.cleanedText);
      setShowCompare(true);

      if (isCommand) {
        onChange(res.cleanedText);
      } else {
        const el = inputRef.current;
        if (el && typeof el.selectionStart === 'number' && typeof el.selectionEnd === 'number') {
          const start = el.selectionStart;
          const end = el.selectionEnd;
          const before = value.slice(0, start);
          const after = value.slice(end);
          const spacer = before && !before.endsWith(' ') ? ' ' : '';
          onChange(`${before}${spacer}${res.cleanedText}${after}`);
        } else {
          onChange(value ? `${value} ${res.cleanedText}` : res.cleanedText);
        }
      }

      setFlowState('inserted', res.appliedCommand ?? t.flowInserted);
      setTimeout(() => {
        setFlowState('idle');
      }, 2200);
    },
    [isOnline, onChange, setFlowState, settings.language, t.flowInserted, t.flowProcessing, value],
  );

  const startHoldDictation = useCallback(() => {
    const stt = getSTTProvider();
    liveRawRef.current = '';
    setIsHoldingMic(true);
    setFlowState('listening', t.flowListening);

    if (!stt.isSupported()) {
      // Open quick Flow dictation bar when browser STT is unavailable
      setCommandInputOpen(true);
      return;
    }

    stt.start(t.speechLocale, {
      onInterim: (txt) => {
        liveRawRef.current = txt;
      },
      onFinal: (txt) => {
        liveRawRef.current = txt;
      },
      onError: () => {
        setIsHoldingMic(false);
        setFlowState('idle');
      },
      onEnd: () => {
        // handled on release
      },
    });
  }, [setFlowState, t.flowListening, t.speechLocale]);

  const stopHoldDictation = useCallback(() => {
    if (!isHoldingMic) return;
    setIsHoldingMic(false);
    const stt = getSTTProvider();
    stt.stop();
    const spoken = liveRawRef.current.trim();
    if (spoken) {
      const isCmd = /\b(make it polite|make it shorter|translate to|change amount to)\b/i.test(spoken);
      void processDictation(spoken, isCmd && Boolean(value.trim()));
    } else {
      setFlowState('idle');
    }
  }, [isHoldingMic, processDictation, setFlowState, value]);

  // Space-key hold on desktop when input is focused
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;

    const onKeyDown = (evt: Event) => {
      const e = evt as KeyboardEvent;
      if (e.code === 'Space' && e.ctrlKey && !spaceHoldActiveRef.current) {
        e.preventDefault();
        spaceHoldActiveRef.current = true;
        startHoldDictation();
      }
    };
    const onKeyUp = (evt: Event) => {
      const e = evt as KeyboardEvent;
      if (e.code === 'Space' && spaceHoldActiveRef.current) {
        e.preventDefault();
        spaceHoldActiveRef.current = false;
        stopHoldDictation();
      }
    };

    el.addEventListener('keydown', onKeyDown);
    el.addEventListener('keyup', onKeyUp);
    return () => {
      el.removeEventListener('keydown', onKeyDown);
      el.removeEventListener('keyup', onKeyUp);
    };
  }, [startHoldDictation, stopHoldDictation]);

  const handleManualBlur = () => {
    // Learn personal dictionary if user corrected the cleaned text
    if (lastCleaned && value && value !== lastCleaned) {
      const origWords = lastCleaned.replace(/[.,!?]/g, '').split(/\s+/);
      const newWords = value.replace(/[.,!?]/g, '').split(/\s+/);
      if (origWords.length === newWords.length) {
        for (let i = 0; i < origWords.length; i++) {
          if (origWords[i].toLowerCase() !== newWords[i].toLowerCase()) {
            void learnDictionary(origWords[i], newWords[i], 'general');
          }
        }
      }
    }
  };

  return (
    <div className="flex flex-col gap-gutter-xs w-full">
      <div className="flex items-center gap-gutter-xs bg-surface-container rounded-sm border border-outline-variant px-gutter-sm py-gutter-xs focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
        {multiline ? (
          <textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            id={id}
            rows={rows}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={handleManualBlur}
            placeholder={placeholder}
            aria-label={ariaLabel || placeholder}
            className={`w-full bg-transparent border-none focus:ring-0 font-body text-body-md text-on-surface placeholder:text-outline resize-none p-1 ${className}`}
          />
        ) : (
          <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            id={id}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={handleManualBlur}
            placeholder={placeholder}
            aria-label={ariaLabel || placeholder}
            className={`w-full bg-transparent border-none focus:ring-0 font-body text-body-md text-on-surface placeholder:text-outline p-1 ${className}`}
          />
        )}

        <button
          type="button"
          onClick={() => setCommandInputOpen((v) => !v)}
          aria-label="Flow commands"
          title="Flow AI Rewrite & Dictation"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-accent-container text-on-accent-container hover:opacity-90 shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            auto_fix_high
          </span>
        </button>

        <button
          type="button"
          onMouseDown={startHoldDictation}
          onMouseUp={stopHoldDictation}
          onMouseLeave={stopHoldDictation}
          onTouchStart={startHoldDictation}
          onTouchEnd={stopHoldDictation}
          aria-label="Hold to dictate with Flow Mode"
          title={t.flowHint}
          className={`inline-flex items-center justify-center w-11 h-11 rounded-full shrink-0 transition-transform duration-state-change ${
            isHoldingMic
              ? 'bg-error text-on-error scale-110 shadow-[0_0_16px_rgba(185,28,28,0.4)]'
              : 'bg-primary text-on-primary hover:opacity-95'
          }`}
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            mic
          </span>
        </button>
      </div>

      {/* Quick Flow Command / Dictation Bar (great for desktop, testing & no-mic environments) */}
      {commandInputOpen && (
        <div className="bg-surface-container-low rounded-sm p-gutter-sm border border-outline-variant flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-xs">
            <input
              type="text"
              value={commandDraft}
              onChange={(e) => setCommandDraft(e.target.value)}
              placeholder='Dictate or say command ("make it polite", "translate to Telugu")'
              aria-label="Flow dictation or command"
              className="flex-1 bg-surface-container rounded-sm border border-outline-variant px-gutter-sm py-1.5 text-[15px] text-on-surface"
            />
            <button
              type="button"
              onClick={() => {
                if (!commandDraft.trim()) return;
                const isCmd = /\b(make it polite|make it shorter|translate to|change amount to)\b/i.test(
                  commandDraft,
                );
                void processDictation(commandDraft, isCmd && Boolean(value.trim()));
                setCommandDraft('');
              }}
              className="px-gutter-sm py-1.5 rounded-sm bg-primary text-on-primary font-label text-label-md shrink-0"
            >
              Apply
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['make it polite', 'make it shorter', 'translate to Telugu', 'translate to Hindi', 'change amount to 500'].map(
              (cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => void processDictation(cmd, Boolean(value.trim()))}
                  className="px-2.5 py-1 rounded-full bg-accent-container text-on-accent-container font-label text-[12px] hover:opacity-90"
                >
                  {cmd}
                </button>
              ),
            )}
          </div>
        </div>
      )}

      {/* Raw vs Cleaned Side-by-Side Comparison */}
      {showCompare && rawTranscript && (
        <div className="bg-surface-container-low rounded-sm p-gutter-sm border border-outline-variant flex items-center justify-between gap-gutter-sm text-[13px]">
          <div className="grid grid-cols-2 gap-gutter-sm flex-1 min-w-0">
            <div className="min-w-0">
              <span className="font-label text-[11px] uppercase text-on-surface-variant block">Raw</span>
              <p className="truncate text-on-surface-variant">{rawTranscript}</p>
            </div>
            <div className="min-w-0">
              <span className="font-label text-[11px] uppercase text-primary block">Flow Cleaned</span>
              <p className="truncate text-on-surface font-medium">{lastCleaned}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onChange(rawTranscript);
              setShowCompare(false);
            }}
            className="px-2.5 py-1 rounded-full bg-surface-container border border-outline-variant font-label text-[12px] text-on-surface shrink-0 hover:bg-surface-container-high"
          >
            {t.flowUseRaw}
          </button>
        </div>
      )}
    </div>
  );
}
