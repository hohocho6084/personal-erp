import { useToast } from '../platform/toast';

export function ToastHost() {
  const toast = useToast((s) => s.toast);
  const dismiss = useToast((s) => s.dismiss);
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="toast"
      className="fixed bottom-20 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-3 rounded-control bg-text px-4 py-2 text-sm text-canvas md:bottom-6"
    >
      <span>{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          className="font-semibold underline"
          onClick={() => {
            const act = toast.action!.onClick;
            dismiss('action');
            void act();
          }}
        >
          {toast.action.label}
        </button>
      )}
    </div>
  );
}
