interface MicBlockedModalProps {
  open: boolean;
  onClose: () => void;
}

export function MicBlockedModal({ open, onClose }: MicBlockedModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Microphone permission guide"
      className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-page-margin"
    >
      <div className="w-full max-w-sm bg-surface-container rounded-lg p-gutter-xl shadow-xl flex flex-col gap-gutter-md text-center">
        <div className="w-16 h-16 rounded-full bg-error-container text-error mx-auto flex items-center justify-center">
          <span className="material-symbols-outlined text-[34px]" aria-hidden="true">
            mic_off
          </span>
        </div>
        <h2 className="font-headline text-headline-md text-on-surface">Microphone Blocked</h2>
        <div className="flex flex-col gap-gutter-sm text-left bg-surface rounded-lg p-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[24px] text-primary" aria-hidden="true">
              lock
            </span>
            <span className="font-body text-body-md">1. Tap the lock icon in browser address bar</span>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[24px] text-primary" aria-hidden="true">
              mic
            </span>
            <span className="font-body text-body-md">2. Turn Microphone ON (Allow)</span>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[24px] text-primary" aria-hidden="true">
              refresh
            </span>
            <span className="font-body text-body-md">3. Tap mic again to speak</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[56px] rounded-lg bg-primary text-on-primary font-label text-label-lg"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
