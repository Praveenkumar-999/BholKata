import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getEnSubtext, getTranslations } from '../i18n';
import { useAppStore } from '../store/useAppStore';
import { BottomNav } from './BottomNav';

const NAV_ITEMS = [
  { path: '/', key: 'navHome' as const, icon: 'home' },
  { path: '/customers', key: 'navCustomers' as const, icon: 'group' },
  { path: '/reminders', key: 'navReminders' as const, icon: 'notifications_active' },
  { path: '/reports', key: 'navReports' as const, icon: 'bar_chart' },
];

interface AppShellProps {
  children: ReactNode;
  ledgerPaper?: boolean;
}

export function AppShell({ children, ledgerPaper = false }: AppShellProps) {
  const { pathname } = useLocation();
  const { settings, isOnline } = useAppStore();
  const t = getTranslations(settings.language);

  return (
    <div className={`min-h-screen w-full bg-surface flex flex-col md:flex-row ${ledgerPaper ? 'ledger-paper' : ''}`}>
      {/* Desktop Sidebar Navigation (hidden on mobile) */}
      <aside className="no-print hidden md:flex md:w-64 lg:w-72 md:flex-col md:justify-between bg-surface-container border-r border-outline-variant p-gutter-lg sticky top-0 h-screen shrink-0 shadow-[4px_0_24px_rgba(31,41,55,0.04)]">
        <div className="flex flex-col gap-gutter-xl">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-gutter-sm">
            <div className="w-11 h-11 rounded-full bg-primary flex items-center justify-center text-on-primary shadow-[0_4px_12px_rgba(20,83,45,0.24)]">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                menu_book
              </span>
            </div>
            <div className="min-w-0">
              <span className="font-title text-title-lg text-on-surface block leading-tight">BolKhata</span>
              <span className="font-label text-[12px] text-on-surface-variant truncate block">
                {settings.shopName}
              </span>
            </div>
          </Link>

          {/* Primary Nav */}
          <nav aria-label="Desktop navigation">
            <ul className="flex flex-col gap-gutter-xs">
              {NAV_ITEMS.map((item) => {
                const active = item.path === '/' ? pathname === '/' : pathname.startsWith(item.path);
                const sub = getEnSubtext(settings.language, item.key);
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center gap-gutter-md px-gutter-md py-3 rounded-lg transition-colors duration-state-change ${
                        active
                          ? 'bg-primary-container text-on-primary-container font-semibold'
                          : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[24px]"
                        style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
                        aria-hidden="true"
                      >
                        {item.icon}
                      </span>
                      <div className="min-w-0">
                        <span className="font-label text-label-lg block leading-tight">{t[item.key]}</span>
                        {sub && <span className="text-[11px] opacity-75 block leading-none">{sub}</span>}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Secondary Links */}
          <div className="border-t border-outline-variant pt-gutter-md flex flex-col gap-gutter-xs">
            <Link
              to="/prices"
              className={`flex items-center gap-gutter-md px-gutter-md py-2.5 rounded-lg ${
                pathname === '/prices'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                sell
              </span>
              <span className="font-label text-label-md">{t.priceList}</span>
            </Link>
            <Link
              to="/settings"
              className={`flex items-center gap-gutter-md px-gutter-md py-2.5 rounded-lg ${
                pathname === '/settings'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                settings
              </span>
              <span className="font-label text-label-md">{t.settings}</span>
            </Link>
          </div>
        </div>

        {/* Offline / Online Status */}
        <div
          className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full ${
            isOnline ? 'bg-primary-container text-on-primary-container' : 'bg-accent-container text-on-accent-container'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {isOnline ? 'offline_pin' : 'cloud_off'}
          </span>
          <span className="font-label text-label-md">{isOnline ? t.savedOffline : t.offlineMode}</span>
        </div>
      </aside>

      {/* Main Content Container */}
      <div className="flex-1 flex flex-col min-w-0 w-full max-w-6xl mx-auto">
        {children}
        <BottomNav />
      </div>
    </div>
  );
}
