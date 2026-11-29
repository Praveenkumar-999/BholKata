import { useEffect, useState } from 'react';
import { getTranslations } from '../i18n';
import { getSTTProvider, speakText } from '../services/speech';
import { useAppStore } from '../store/useAppStore';
import { formatINR } from '../utils/balance';
import { FlowField } from './FlowField';

interface ConfirmationSheetProps {
  onSayAgain: () => void;
}

export function ConfirmationSheet({ onSayAgain }: ConfirmationSheetProps) {
  const { pendingConfirmation, setPendingConfirmation, saveConfirmedEntry, settings, learnDictionary } =
    useAppStore();
  const t = getTranslations(settings.language);

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editType, setEditType] = useState<'credit' | 'payment'>('credit');
  const [voiceConfirmListening, setVoiceConfirmListening] = useState(false);

  useEffect(() => {
    if (pendingConfirmation) {
      setEditName(pendingConfirmation.customerName);
      setEditAmount(String(pendingConfirmation.totalAmount));
      setEditType(pendingConfirmation.type);
      setEditing(false);
    }
  }, [pendingConfirmation]);

  if (!pendingConfirmation) return null;

  const isCredit = pendingConfirmation.type === 'credit';
  const initial = (pendingConfirmation.customerName || '?').charAt(0).toUpperCase();
  const itemsText = pendingConfirmation.items.map((i) => `${i.quantity} ${i.unit} ${i.name}`).join(', ');
  const summaryPhrase = `“${pendingConfirmation.customerName}, ${
    itemsText ? `${itemsText}, ` : ''
  }${pendingConfirmation.totalAmount} rupees, ${isCredit ? 'on credit' : 'payment received'}. Correct?”`;

  const handleConfirm = async () => {
    if (editing) {
      const amt = Math.max(0, Math.round(Number(editAmount) || 0));
      if (editName.trim() && editName.trim() !== pendingConfirmation.customerName) {
        await learnDictionary(pendingConfirmation.customerName, editName.trim(), 'customer');
      }
      await saveConfirmedEntry({
        ...pendingConfirmation,
        customerName: editName.trim() || pendingConfirmation.customerName,
        totalAmount: amt,
        type: editType,
      });
    } else {
      await saveConfirmedEntry(pendingConfirmation);
    }
  };

  const listenForSpokenYes = () => {
    const stt = getSTTProvider();
    if (!stt.isSupported()) return;
    setVoiceConfirmListening(true);
    stt.start(t.speechLocale, {
      onInterim: () => {},
      onFinal: (txt) => {
        setVoiceConfirmListening(false);
        stt.stop();
        if (/\b(yes|haan|ha|avunu|ok|correct|sahi|sare|అవును|हाँ)\b/i.test(txt)) {
          void handleConfirm();
        } else if (/\b(no|nahi|kaadu|again|repeat|కాదు|नहीं)\b/i.test(txt)) {
          setPendingConfirmation(null);
          onSayAgain();
        }
      },
      onError: () => setVoiceConfirmListening(false),
      onEnd: () => setVoiceConfirmListening(false),
    });
  };

  return (
    <div className="fixed inset-0 z-40 w-full flex flex-col justify-end md:justify-center md:items-center md:p-gutter-lg">
      {/* Scrim */}
      <div
        className="absolute inset-0 bg-on-surface/45"
        onClick={() => setPendingConfirmation(null)}
        aria-hidden="true"
      />

      {/* Tall Bottom Sheet (Modal on Desktop) */}
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-heading"
        className="relative z-20 mt-auto md:mt-0 w-full md:max-w-lg bg-surface-container rounded-t-xl md:rounded-xl px-page-margin pt-gutter-md pb-gutter-xl shadow-[0_-12px_40px_rgba(31,41,55,0.22)] flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto"
      >
        <div className="w-12 h-1.5 rounded-full bg-surface-container-high mx-auto" aria-hidden="true" />

        {/* Ambiguous Customer Disambiguation */}
        {pendingConfirmation.ambiguousCustomers && pendingConfirmation.ambiguousCustomers.length > 1 && (
          <div className="bg-accent-container rounded-lg p-gutter-md flex flex-col gap-gutter-xs">
            <p className="font-label text-label-md text-on-accent-container">
              Did you mean one of these customers?
            </p>
            <div className="flex flex-wrap gap-gutter-xs">
              {pendingConfirmation.ambiguousCustomers.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() =>
                    setPendingConfirmation({
                      ...pendingConfirmation,
                      customerName: c.name,
                      customerId: c.id,
                      ambiguousCustomers: undefined,
                    })
                  }
                  className="px-gutter-md py-1.5 rounded-full bg-surface-container text-on-surface font-label text-label-md border border-outline-variant"
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Follow-up Question if unclear */}
        {pendingConfirmation.followUpQuestion && (
          <div className="bg-accent-container rounded-lg p-gutter-sm flex items-center gap-gutter-xs">
            <span className="material-symbols-outlined text-[20px] text-on-accent-container" aria-hidden="true">
              help
            </span>
            <p className="font-label text-label-md text-on-accent-container">
              {pendingConfirmation.followUpQuestion}
            </p>
          </div>
        )}

        {/* Customer Avatar, Name & Credit Badge */}
        <div className="flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <div
              className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 ${
                isCredit ? 'bg-error-container text-on-error-container' : 'bg-success-container text-on-success-container'
              }`}
            >
              <span className="font-headline text-headline-md">{initial}</span>
            </div>
            <div>
              <h2 id="confirm-heading" className="font-headline text-headline-md text-on-surface">
                {pendingConfirmation.customerName}
              </h2>
              <span
                className={`font-label text-label-md inline-block px-gutter-sm py-gutter-xs rounded-full ${
                  isCredit
                    ? 'bg-error-container text-on-error-container'
                    : 'bg-success-container text-on-success-container'
                }`}
              >
                {isCredit ? t.onCredit : t.paymentReceived}
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="font-label text-label-md text-on-surface-variant block">{t.total}</span>
            <p
              className={`font-display text-display-lg-mobile tabular-nums ${
                isCredit ? 'text-error' : 'text-success'
              }`}
            >
              {formatINR(pendingConfirmation.totalAmount)}
            </p>
          </div>
        </div>

        {/* Itemized List */}
        {pendingConfirmation.items.length > 0 && !editing && (
          <div className="bg-surface rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
            {pendingConfirmation.items.map((item, idx) => (
              <div
                key={`${item.name}-${idx}`}
                className={`flex items-center justify-between py-gutter-xs ${
                  idx < pendingConfirmation.items.length - 1 ? 'border-b border-outline-variant' : ''
                }`}
              >
                <span className="font-body text-body-md text-on-surface">
                  {item.name} · {item.quantity} {item.unit}
                </span>
                <span className="font-title text-title-md text-on-surface tabular-nums">
                  {formatINR(item.price)}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Inline Manual Edit Mode with FlowField */}
        {editing && (
          <div className="bg-surface rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
            <label className="font-label text-label-md text-on-surface-variant">
              Customer name
              <FlowField value={editName} onChange={setEditName} placeholder="Customer name" />
            </label>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="font-label text-label-md text-on-surface-variant">
                Amount (₹)
                <input
                  type="number"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  className="mt-1 w-full rounded-sm border border-outline-variant bg-surface-container px-gutter-sm py-2.5 text-body-md text-on-surface"
                />
              </label>
              <label className="font-label text-label-md text-on-surface-variant">
                Type
                <select
                  value={editType}
                  onChange={(e) => setEditType(e.target.value as 'credit' | 'payment')}
                  className="mt-1 w-full rounded-sm border border-outline-variant bg-surface-container px-gutter-sm py-2.5 text-body-md text-on-surface"
                >
                  <option value="credit">{t.onCredit}</option>
                  <option value="payment">{t.paymentReceived}</option>
                </select>
              </label>
            </div>
          </div>
        )}

        {/* Voice Replay Row */}
        <div className="bg-accent-container/60 rounded-lg p-gutter-md flex items-center justify-between gap-gutter-md">
          <p className="font-label text-label-md text-on-accent-container text-pretty">{summaryPhrase}</p>
          <div className="flex items-center gap-gutter-xs shrink-0">
            <button
              type="button"
              onClick={listenForSpokenYes}
              aria-label="Confirm by voice (say yes, haan, or avunu)"
              title="Say yes / haan / avunu"
              className={`inline-flex items-center justify-center w-11 h-11 rounded-full ${
                voiceConfirmListening ? 'bg-error text-on-error' : 'bg-surface-container text-primary'
              }`}
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                mic
              </span>
            </button>
            <button
              type="button"
              onClick={() => speakText(summaryPhrase.replace(/[“”]/g, ''), settings.language, settings.voiceSpeed)}
              aria-label="Replay voice confirmation"
              className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary-container text-on-primary-container shrink-0 hover:opacity-90 active:scale-95 transition-transform duration-state-change"
            >
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                volume_up
              </span>
            </button>
          </div>
        </div>

        {/* Two Huge Action Buttons */}
        <div className="grid grid-cols-2 gap-gutter-md">
          <button
            type="button"
            onClick={() => {
              setPendingConfirmation(null);
              onSayAgain();
            }}
            className="w-full inline-flex items-center justify-center gap-gutter-xs min-h-[64px] px-gutter-sm py-gutter-sm rounded-lg border-2 border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-low active:scale-[0.98] transition-transform duration-state-change"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              mic
            </span>
            <span className="font-label text-label-lg whitespace-nowrap">{t.sayAgain}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleConfirm()}
            className="w-full inline-flex items-center justify-center gap-gutter-xs min-h-[64px] px-gutter-sm py-gutter-sm rounded-lg bg-primary text-on-primary shadow-[0_6px_16px_rgba(20,83,45,0.24)] hover:opacity-95 active:scale-[0.98] transition-transform duration-state-change"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              check_circle
            </span>
            <span className="font-label text-label-lg whitespace-nowrap">{t.correct}</span>
          </button>
        </div>

        {/* Manual Edit Link */}
        <div className="text-center">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-gutter-xs text-primary font-label text-label-md py-gutter-xs"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              edit
            </span>
            <span>{editing ? 'Hide editor' : t.editManually}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
