import { useEffect, useRef, useState } from 'react';
import { useBreakpoint } from '../../platform/breakpoint';
import { openOverlay } from '../../platform/overlay/store';
import { NotificationPanelBody } from './NotificationPanel';
import { useNotifications } from './useNotifications';

/** 🔔 + 안 읽은 수 배지. Desktop/Tablet = 상단바 Panel, Mobile = Page 헤더 아이콘 → Sheet. */
export function NotificationBell() {
  const { presentation } = useBreakpoint();
  const mobile = presentation === 'mobile';
  const { unreadCount, refresh } = useNotifications();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    btn.current?.focus();
  };

  const toggle = () => {
    refresh();
    if (mobile) {
      const el = btn.current;
      openOverlay({
        kind: 'sheet',
        title: '알림',
        returnTo: el,
        render: ({ close: c }) => <NotificationPanelBody onClose={c} getReturnTo={() => el} />,
      });
    } else setOpen((v) => !v);
  };

  const label = unreadCount > 0 ? `알림 · 안 읽은 알림 ${unreadCount}건` : '알림';

  return (
    <div
      ref={root}
      role="presentation"
      className="relative inline-block"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation();
          close();
        }
      }}
    >
      <button
        ref={btn}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={mobile ? undefined : open}
        onClick={toggle}
        className="relative inline-flex size-11 md:size-9 items-center justify-center rounded-control text-ink hover:bg-surface-1"
      >
        <span aria-hidden="true">🔔</span>
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            data-testid="notification-badge"
            className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] leading-4 text-paper"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>
      {open && !mobile && (
        <div
          ref={panel}
          role="dialog"
          aria-label="알림"
          aria-modal="false"
          tabIndex={-1}
          onBlur={(e) => {
            const next = e.relatedTarget as Node | null;
            if (next && !root.current?.contains(next)) setOpen(false);
          }}
          className="absolute right-0 top-full z-40 mt-1 max-h-[70vh] w-[min(360px,92vw)] overflow-auto rounded-card border border-border bg-paper p-4 shadow-lg"
        >
          <h2 className="mb-2 text-base font-semibold text-ink">알림</h2>
          <NotificationPanelBody onClose={() => setOpen(false)} getReturnTo={() => btn.current} />
        </div>
      )}
    </div>
  );
}
