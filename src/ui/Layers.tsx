import { useId, useRef, type ReactNode } from 'react';
import { IconButton } from './Button';
import { useFocusTrap } from './useFocusTrap';

interface LayerProps {
  title: string;
  onClose: () => void;
  /** 이 층이 최상단인가(Focus/Trap 활성) */
  active?: boolean;
  /** Sheet 전용: 화면 전체 높이(Mobile Form) */
  tall?: boolean;
  children: ReactNode;
}

function Header({ title, titleId, onClose }: { title: string; titleId: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between border-b border-border px-5 py-3">
      <h2 id={titleId} className="text-base font-semibold text-ink">
        {title}
      </h2>
      <IconButton label="닫기" className="size-11! md:size-9!" onClick={onClose}>
        ✕
      </IconButton>
    </div>
  );
}

/** Modal (>=768): Backdrop + Focus Trap, aria-modal */
export function Modal({ title, onClose, active = true, children }: LayerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useFocusTrap(ref, active, true);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div aria-hidden="true" data-testid="backdrop" className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative max-h-[85vh] w-[min(560px,92vw)] overflow-auto rounded-card border border-border bg-paper shadow-xl"
      >
        <Header title={title} titleId={titleId} onClose={onClose} />
        <div className="p-7">{children}</div>
      </div>
    </div>
  );
}

/** Sheet (<=767): 하단 Sheet + Backdrop + Focus Trap */
export function Sheet({ title, onClose, active = true, tall, children }: LayerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useFocusTrap(ref, active, true);
  return (
    <div className="fixed inset-0 z-50 flex items-end">
      <div aria-hidden="true" data-testid="backdrop" className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative w-full overflow-auto border border-border bg-paper ${tall ? 'h-dvh' : 'max-h-[90vh] rounded-t-card'} shadow-xl`}
      >
        <Header title={title} titleId={titleId} onClose={onClose} />
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/** Drawer (>=768): Non-modal. Backdrop 없음, Focus Trap 없음, 폭 352px(Tablet min(352px,80vw)) */
export function Drawer({ title, onClose, active = true, children }: LayerProps) {
  const ref = useRef<HTMLElement>(null);
  const titleId = useId();
  useFocusTrap(ref, active, false);
  return (
    <aside
      ref={ref}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      tabIndex={-1}
      style={{ width: 'min(var(--drawer-w), 80vw)' }}
      className="fixed inset-y-0 right-0 z-40 overflow-auto border-l border-border bg-paper shadow-xl"
    >
      <Header title={title} titleId={titleId} onClose={onClose} />
      <div className="p-5">{children}</div>
    </aside>
  );
}

/** ConfirmDialog: 항상 중앙 Modal. Sheet 위에도 겹쳐 뜰 수 있다(Modal 중첩 예외). */
export function ConfirmDialog({
  title,
  message,
  confirmLabel = '확인',
  cancelLabel = '취소',
  destructive,
  onConfirm,
  onCancel,
  active = true,
  children,
}: {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  active?: boolean;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useFocusTrap(ref, active, true);
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center">
      <div aria-hidden="true" data-testid="backdrop" className="absolute inset-0 bg-ink/40" onClick={onCancel} />
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative w-[min(400px,90vw)] rounded-card border border-border bg-paper shadow-xl p-7"
      >
        <h2 id={titleId} className="text-base font-semibold text-ink">
          {title}
        </h2>
        <p className="mt-2 whitespace-pre-line break-words text-sm">{message}</p>
        {children}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            className="min-h-9 rounded-control border border-ink/30 px-4 text-sm text-ink"
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`min-h-9 rounded-control px-4 text-sm text-paper ${destructive ? 'bg-destructive' : 'bg-primary hover:bg-primary-hover'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
