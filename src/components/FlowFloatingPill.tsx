import { useAppStore } from '../store/useAppStore';

export function FlowFloatingPill() {
  const { flowStatus, flowMessage } = useAppStore();

  if (flowStatus === 'idle') return null;

  const styles =
    flowStatus === 'listening'
      ? 'bg-error text-on-error'
      : flowStatus === 'processing'
        ? 'bg-accent text-on-accent'
        : 'bg-primary text-on-primary';

  const icon =
    flowStatus === 'listening'
      ? 'graphic_eq'
      : flowStatus === 'processing'
        ? 'auto_fix_high'
        : 'check_circle';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full shadow-[0_8px_24px_rgba(31,41,55,0.24)] ${styles}`}
    >
      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
        {icon}
      </span>
      <span className="font-label text-label-md whitespace-nowrap">{flowMessage}</span>
    </div>
  );
}
