import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { FlowField } from '../components/FlowField';
import { TopBar } from '../components/TopBar';
import { useLedgerData } from '../hooks/useLedgerData';
import { getTranslations } from '../i18n';
import { useAppStore } from '../store/useAppStore';
import { formatINR } from '../utils/balance';

export default function CustomersPage() {
  const [searchParams] = useSearchParams();
  const initialFilter = (searchParams.get('filter') as 'all' | 'overdue' | 'paid') || 'all';

  const { settings, addCustomer, showToast } = useAppStore();
  const t = getTranslations(settings.language);
  const { summaries, totalPending } = useLedgerData();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'overdue' | 'paid'>(initialFilter);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const overdueCount = summaries.filter((s) => s.balance > 0 && s.overdueDays >= 1).length;
  const paidCount = summaries.filter((s) => s.balance === 0).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return summaries.filter((s) => {
      if (filter === 'overdue' && !(s.balance > 0 && s.overdueDays >= 1)) return false;
      if (filter === 'paid' && s.balance > 0) return false;
      if (q && !s.customer.name.toLowerCase().includes(q) && !s.customer.phone.includes(q)) return false;
      return true;
    });
  }, [filter, search, summaries]);

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await addCustomer({
      name: newName.trim(),
      phone: newPhone.trim(),
      notes: newNotes.trim(),
      preferredLanguage: settings.language,
    });
    showToast(`Added ${newName.trim()}`);
    setNewName('');
    setNewPhone('');
    setNewNotes('');
    setShowAddModal(false);
  };

  return (
    <AppShell>
      <TopBar
        title={t.customersTitle}
        subtitle={`${summaries.length} ${t.customersTitle.toLowerCase()} · ${t.total} ${formatINR(totalPending)}`}
      />

      <main className="flex-1 px-page-margin pb-gutter-xl flex flex-col gap-gutter-md pt-gutter-xs">
        {/* Voice Search Bar with FlowField */}
        <FlowField
          id="customer-search-input"
          value={search}
          onChange={setSearch}
          placeholder={t.searchPlaceholder}
          ariaLabel="Search customer by name or voice"
        />

        {/* Filter Chips + Add Customer */}
        <div className="flex items-center justify-between gap-gutter-xs">
          <div className="flex items-center gap-gutter-xs flex-wrap" role="group" aria-label="Filter customers">
            <button
              type="button"
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
              className={`px-gutter-md py-gutter-sm rounded-full font-label text-label-md ${
                filter === 'all'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant shadow-[0_2px_8px_rgba(31,41,55,0.05)]'
              }`}
            >
              {t.filterAll} ({summaries.length})
            </button>
            <button
              type="button"
              aria-pressed={filter === 'overdue'}
              onClick={() => setFilter('overdue')}
              className={`px-gutter-md py-gutter-sm rounded-full font-label text-label-md ${
                filter === 'overdue'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant shadow-[0_2px_8px_rgba(31,41,55,0.05)]'
              }`}
            >
              {t.filterOverdue} ({overdueCount})
            </button>
            <button
              type="button"
              aria-pressed={filter === 'paid'}
              onClick={() => setFilter('paid')}
              className={`px-gutter-md py-gutter-sm rounded-full font-label text-label-md ${
                filter === 'paid'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant shadow-[0_2px_8px_rgba(31,41,55,0.05)]'
              }`}
            >
              {t.filterPaidUp} ({paidCount})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            aria-label={t.addCustomer}
            className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 shadow"
          >
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              person_add
            </span>
          </button>
        </div>

        {/* Customer Cards */}
        <section aria-label="Customer list" className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
          {filtered.length === 0 ? (
            <div className="bg-surface-container rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-[40px] text-outline" aria-hidden="true">
                person_search
              </span>
              <p className="font-body text-body-md text-on-surface-variant">No matching customers found.</p>
            </div>
          ) : (
            filtered.map((item) => {
              const isHighOverdue = item.overdueDays >= 10;
              const lastDate = new Date(item.lastEntryAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
              });
              return (
                <article
                  key={item.customer.id}
                  className="w-full bg-surface-container rounded-lg p-gutter-lg shadow-[0_8px_24px_-4px_rgba(31,41,55,0.06)] flex items-center justify-between gap-gutter-md"
                >
                  <Link to={`/customers/${item.customer.id}`} className="flex items-center gap-gutter-md min-w-0 flex-1">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                        item.balance > 0
                          ? 'bg-error-container text-on-error-container'
                          : 'bg-success-container text-on-success-container'
                      }`}
                    >
                      <span className="font-title text-title-md">{item.customer.name.charAt(0)}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-gutter-sm flex-wrap">
                        <h2 className="font-title text-title-md text-on-surface truncate">{item.customer.name}</h2>
                        {item.balance > 0 ? (
                          <span
                            className={`font-label text-label-md px-gutter-sm py-gutter-xs rounded-full ${
                              isHighOverdue
                                ? 'bg-error-container text-on-error-container'
                                : 'bg-accent-container text-on-accent-container'
                            }`}
                          >
                            {item.overdueDays} {t.days}
                          </span>
                        ) : (
                          <span className="font-label text-label-md px-gutter-sm py-gutter-xs rounded-full bg-success-container text-on-success-container">
                            {t.paidUp}
                          </span>
                        )}
                      </div>
                      <p className="font-label text-label-md text-on-surface-variant">Last: {lastDate}</p>
                      <p
                        className={`font-display text-display-lg-mobile tabular-nums mt-gutter-xs ${
                          item.balance > 0 ? 'text-error' : 'text-success'
                        }`}
                      >
                        {formatINR(item.balance)}
                      </p>
                    </div>
                  </Link>

                  {item.balance > 0 && (
                    <Link
                      to={`/reminders?customer=${item.customer.id}`}
                      className="inline-flex items-center gap-gutter-xs min-h-[56px] px-gutter-md rounded-lg bg-accent-container text-on-accent-container hover:opacity-90 active:scale-95 transition-transform duration-state-change shrink-0"
                    >
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        notifications_active
                      </span>
                      <span className="font-label text-label-md">{t.remind}</span>
                    </Link>
                  )}
                </article>
              );
            })
          )}
        </section>
      </main>

      {/* Add Customer Modal */}
      {showAddModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-on-surface/50 flex items-end sm:items-center justify-center p-gutter-md">
          <form
            onSubmit={(e) => void handleAddCustomer(e)}
            className="w-full max-w-md bg-surface-container rounded-lg p-gutter-xl flex flex-col gap-gutter-md shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">{t.addCustomer}</h2>
              <button type="button" onClick={() => setShowAddModal(false)} aria-label="Close">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <label className="font-label text-label-md text-on-surface-variant">
              Name
              <FlowField value={newName} onChange={setNewName} placeholder="Customer name" />
            </label>
            <label className="font-label text-label-md text-on-surface-variant">
              Phone (+91)
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+91 98480 00000"
                className="mt-1 w-full rounded-sm border border-outline-variant bg-surface px-gutter-sm py-3 text-body-md"
              />
            </label>
            <label className="font-label text-label-md text-on-surface-variant">
              Notes (Flow Mode enabled)
              <FlowField value={newNotes} onChange={setNewNotes} placeholder="Optional notes..." multiline rows={2} />
            </label>
            <button
              type="submit"
              className="w-full min-h-[56px] rounded-lg bg-primary text-on-primary font-label text-label-lg"
            >
              Save Customer
            </button>
          </form>
        </div>
      )}
    </AppShell>
  );
}
