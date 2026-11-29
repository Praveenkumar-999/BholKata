import { Link, useLocation } from 'react-router-dom';
import { getEnSubtext, getTranslations } from '../i18n';
import { useAppStore } from '../store/useAppStore';

const NAV_ITEMS = [
  { path: '/', key: 'navHome' as const, icon: 'home' },
  { path: '/customers', key: 'navCustomers' as const, icon: 'group' },
  { path: '/reminders', key: 'navReminders' as const, icon: 'notifications_active' },
  { path: '/reports', key: 'navReports' as const, icon: 'bar_chart' },
];

export function BottomNav() {
  const { pathname } = useLocation();
  const lang = useAppStore((s) => s.settings.language);
  const t = getTranslations(lang);

  return (
    <nav
      aria-label="Main menu"
      className="no-print md:hidden sticky bottom-0 w-full mt-gutter-lg z-20 bg-surface-container border-t border-outline-variant px-gutter-sm py-gutter-sm shadow-[0_-4px_20px_rgba(31,41,55,0.07)]"
    >
      <ul className="grid grid-cols-4 items-center gap-gutter-xs">
        {NAV_ITEMS.map((item) => {
          const active = item.path === '/' ? pathname === '/' : pathname.startsWith(item.path);
          const sub = getEnSubtext(lang, item.key);
          return (
            <li key={item.path}>
              <Link
                to={item.path}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center gap-gutter-xs py-gutter-xs rounded-sm transition-colors duration-state-change ${
                  active
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[26px]"
                  style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>
                <span className="font-label text-label-md leading-tight text-center">{t[item.key]}</span>
                {sub && <span className="text-[10px] leading-none opacity-75">{sub}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
