import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { FlowField } from '../components/FlowField';
import { useLedgerData } from '../hooks/useLedgerData';
import { getTranslations } from '../i18n';
import { speakText } from '../services/speech';
import { useAppStore } from '../store/useAppStore';
import { formatINR } from '../utils/balance';
import { buildWhatsAppLink, generateReminderMessage } from '../utils/reminders';

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { settings, addManualEntry, deleteEntry, updateCustomer, showToast } = useAppStore();
  const t = getTranslations(settings.language);
  const { summaries, entries } = useLedgerData();

  const summary = summaries.find((s) => s.customer.id === id);
  const customerEntries = useMemo(
    () => entries.filter((e) => e.customerId === id).sort((a, b) => b.createdAt - a.createdAt),
    [entries, id],
  );

  const [showPayModal, setShowPayModal] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<'cash' | 'upi'>('cash');
  const [showEditCustomer, setShowEditCustomer] = useState(false);
  const [editPhone, setEditPhone] = useState(summary?.customer.phone ?? '');
  const [editNotes, setEditNotes] = useState(summary?.customer.notes ?? '');

  if (!summary) {
    return (
      <div className="min-h-screen max-w-md mx-auto flex flex-col items-center justify-center bg-surface p-page-margin gap-gutter-md">
        <p className="font-headline text-headline-md">Customer not found</p>
        <button
          type="button"
          onClick={() => navigate('/customers')}
          className="min-h-[56px] px-gutter-xl rounded-lg bg-primary text-on-primary font-label text-label-lg"
        >
          Back to Customers
        </button>
      </div>
    );
  }

  const { customer, balance, totalCredit, totalPaid, paidPercent, overdueDays } = summary;
  const reminderText = generateReminderMessage(
    customer.name,
    balance,
    overdueDays,
    customer.preferredLanguage ?? settings.language,
  );

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(payAmount) || 0);
    if (amt <= 0) return;
    await addManualEntry({
      customerId: customer.id,
      type: 'payment',
      items: [],
      description: payMethod === 'upi' ? 'UPI payment' : 'Cash payment',
      amount: amt,
      method: payMethod,
    });
    showToast(`Added payment ${formatINR(amt)} for ${customer.name}`);
    setPayAmount('');
    setShowPayModal(false);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateCustomer(customer.id, { phone: editPhone, notes: editNotes });
    showToast('Customer updated');
    setShowEditCustomer(false);
  };

  return (
    <AppShell>
      {/* Contextual Header */}
      <header className="px-page-margin pt-gutter-lg pb-gutter-lg bg-surface-container rounded-b-xl md:rounded-xl md:mx-page-margin md:mt-gutter-lg shadow-[0_8px_24px_-4px_rgba(31,41,55,0.06)] flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-md">
          <button
            type="button"
            onClick={() => navigate('/customers')}
            aria-label="Back to customers"
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface-container-low text-on-surface hover:bg-surface-container-high active:scale-95 transition-transform duration-state-change"
          >
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              arrow_back
            </span>
          </button>

          <div className="flex items-center gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface-variant">{t.ledger}</span>
            <button
              type="button"
              onClick={() => {
                setEditPhone(customer.phone);
                setEditNotes(customer.notes ?? '');
                setShowEditCustomer(true);
              }}
              aria-label="Edit customer"
              className="w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center text-primary"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                edit
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <div className="w-14 h-14 rounded-full bg-error-container text-on-error-container flex items-center justify-center shrink-0">
              <span className="font-headline text-headline-md">{customer.name.charAt(0)}</span>
            </div>
            <div>
              <h1 className="font-headline text-headline-lg text-on-surface">{customer.name}</h1>
              <p className="font-label text-label-md text-on-surface-variant">
                {customer.phone || 'No phone saved'}
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="font-label text-label-md text-on-surface-variant block">{t.pending}</span>
            <p className={`font-display text-display-lg-mobile tabular-nums ${balance > 0 ? 'text-error' : 'text-success'}`}>
              {formatINR(balance)}
            </p>
          </div>
        </div>

        {/* Paid Progress Bar */}
        <div className="flex flex-col gap-gutter-xs pt-gutter-xs">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-primary-container">
              Paid {formatINR(totalPaid)} of {formatINR(totalCredit)}
            </span>
            <span className="font-label text-label-md text-on-surface-variant">{paidPercent}%</span>
          </div>
          <div
            className="w-full h-3 rounded-full bg-surface-container-high overflow-hidden"
            role="progressbar"
            aria-valuenow={paidPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Payment progress"
          >
            <div className="h-full rounded-full bg-success transition-all" style={{ width: `${paidPercent}%` }} />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-page-margin pt-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-5 flex flex-col gap-gutter-md">
        {/* Voice Reminder Preview Card */}
        <section
          aria-label="Voice reminder preview"
          className="bg-accent-container/70 rounded-lg p-gutter-md flex items-center justify-between gap-gutter-md"
        >
          <div className="min-w-0">
            <span className="font-label text-label-md text-on-accent-container block mb-gutter-xs">
              {t.voiceReminder}
            </span>
            <p className="font-body text-body-md text-on-accent-container text-pretty">“{reminderText}”</p>
          </div>
          <button
            type="button"
            onClick={() => speakText(reminderText, customer.preferredLanguage ?? settings.language, settings.voiceSpeed)}
            aria-label="Play voice reminder"
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary-container text-on-primary-container shrink-0 hover:opacity-90 active:scale-95 transition-transform duration-state-change"
          >
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              volume_up
            </span>
          </button>
        </section>

        </div>

        {/* Ledger Timeline */}
        <section aria-labelledby="history-heading" className="lg:col-span-7 flex flex-col gap-gutter-sm">
          <div className="flex items-baseline justify-between">
            <h2 id="history-heading" className="font-title text-title-lg text-on-surface">
              {t.history}
            </h2>
            <span className="font-label text-label-md text-on-surface-variant">
              {t.net}: {formatINR(balance)}
            </span>
          </div>

          <ol className="flex flex-col gap-gutter-sm">
            {customerEntries.map((entry) => {
              const isCredit = entry.type === 'credit';
              const dateLabel = new Date(entry.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
              });
              return (
                <li
                  key={entry.id}
                  className="bg-surface-container rounded-lg p-gutter-md shadow-[0_6px_18px_rgba(31,41,55,0.05)] flex items-center justify-between gap-gutter-md"
                >
                  <div className="flex items-center gap-gutter-md min-w-0">
                    <span
                      className={`w-1.5 h-11 rounded-full shrink-0 ${isCredit ? 'bg-error' : 'bg-success'}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-on-surface truncate">{entry.description}</p>
                      <p className="font-label text-label-md text-on-surface-variant">{dateLabel}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-gutter-xs shrink-0">
                    <span
                      className={`font-title text-title-lg tabular-nums ${
                        isCredit ? 'text-error' : 'text-success'
                      }`}
                    >
                      {isCredit ? '-' : '+'}
                      {formatINR(entry.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void deleteEntry(entry.id)}
                      aria-label="Delete entry"
                      className="w-8 h-8 rounded-full text-outline hover:text-error flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </main>

      {/* Bottom Sticky Action Bar */}
      <footer className="no-print sticky bottom-0 w-full mt-gutter-lg z-20 bg-surface-container border-t border-outline-variant px-page-margin py-gutter-md shadow-[0_-4px_20px_rgba(31,41,55,0.08)] grid grid-cols-2 gap-gutter-md">
        <a
          href={buildWhatsAppLink(customer.phone, reminderText)}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full inline-flex flex-col items-center justify-center gap-gutter-xs min-h-[64px] px-gutter-sm py-gutter-sm rounded-lg bg-accent-container text-on-accent-container hover:opacity-90 active:scale-[0.98] transition-transform duration-state-change"
        >
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            chat
          </span>
          <span className="font-label text-label-lg whitespace-nowrap">{t.sendReminder}</span>
        </a>

        <button
          type="button"
          onClick={() => setShowPayModal(true)}
          className="w-full inline-flex flex-col items-center justify-center gap-gutter-xs min-h-[64px] px-gutter-sm py-gutter-sm rounded-lg bg-primary text-on-primary shadow-[0_6px_16px_rgba(20,83,45,0.24)] hover:opacity-95 active:scale-[0.98] transition-transform duration-state-change"
        >
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            payments
          </span>
          <span className="font-label text-label-lg whitespace-nowrap">{t.addPayment}</span>
        </button>
      </footer>

      {/* Add Payment Modal */}
      {showPayModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-on-surface/50 flex items-end sm:items-center justify-center p-gutter-md">
          <form
            onSubmit={(e) => void handleAddPayment(e)}
            className="w-full max-w-md bg-surface-container rounded-lg p-gutter-xl flex flex-col gap-gutter-md shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">{t.addPayment}</h2>
              <button type="button" onClick={() => setShowPayModal(false)} aria-label="Close">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <label className="font-label text-label-md text-on-surface-variant">
              Amount (₹)
              <input
                type="number"
                required
                min={1}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder="500"
                className="mt-1 w-full rounded-sm border border-outline-variant bg-surface px-gutter-sm py-3 text-headline-md tabular-nums"
              />
            </label>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                onClick={() => setPayMethod('cash')}
                className={`min-h-[56px] rounded-lg font-label text-label-lg ${
                  payMethod === 'cash' ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface'
                }`}
              >
                Cash
              </button>
              <button
                type="button"
                onClick={() => setPayMethod('upi')}
                className={`min-h-[56px] rounded-lg font-label text-label-lg ${
                  payMethod === 'upi' ? 'bg-primary text-on-primary' : 'bg-surface-container-low text-on-surface'
                }`}
              >
                UPI
              </button>
            </div>
            <button
              type="submit"
              className="w-full min-h-[56px] rounded-lg bg-primary text-on-primary font-label text-label-lg"
            >
              Save Payment
            </button>
          </form>
        </div>
      )}

      {/* Edit Customer Modal */}
      {showEditCustomer && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-on-surface/50 flex items-end sm:items-center justify-center p-gutter-md">
          <form
            onSubmit={(e) => void handleSaveCustomer(e)}
            className="w-full max-w-md bg-surface-container rounded-lg p-gutter-xl flex flex-col gap-gutter-md shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">Edit {customer.name}</h2>
              <button type="button" onClick={() => setShowEditCustomer(false)} aria-label="Close">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <label className="font-label text-label-md text-on-surface-variant">
              Phone
              <input
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="mt-1 w-full rounded-sm border border-outline-variant bg-surface px-gutter-sm py-3 text-body-md"
              />
            </label>
            <label className="font-label text-label-md text-on-surface-variant">
              Notes (Flow Mode enabled)
              <FlowField value={editNotes} onChange={setEditNotes} placeholder="Customer notes..." multiline rows={2} />
            </label>
            <button
              type="submit"
              className="w-full min-h-[56px] rounded-lg bg-primary text-on-primary font-label text-label-lg"
            >
              Save Changes
            </button>
          </form>
        </div>
      )}
    </AppShell>
  );
}
