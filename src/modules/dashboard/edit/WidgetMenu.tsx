import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface MenuRow {
  key: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  /** 현재 선택된 크기 등 */
  current?: boolean;
}
export type MenuEntry = MenuRow | { key: string; separator: true } | { key: string; note: string };

/** 위젯 ⋯ 메뉴. 위젯 Frame 의 overflow 에 잘리지 않도록 Portal + fixed. 방향키 · Enter · ESC 지원. */
export function WidgetMenu({ label, entries }: { label: string; entries: MenuEntry[] }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, right: 0 });
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const h = menu.current?.offsetHeight ?? 0;
    // 아래 공간이 모자라면 위로 펼치고, 그래도 안 맞으면 화면 안으로 밀어 넣는다
    let top = r.bottom + 4;
    if (top + h > window.innerHeight - 8) top = r.top - h - 4 >= 8 ? r.top - h - 4 : Math.max(8, window.innerHeight - h - 8);
    setPos({ top, right: Math.max(8, window.innerWidth - r.right) });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>('[role=menuitem]:not([disabled])')?.focus();
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!menu.current?.contains(t) && !btn.current?.contains(t)) setOpen(false);
    };
    const onScroll = () => setOpen(false);
    document.addEventListener('mousedown', onDown);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    btn.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = Array.from(menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]:not([disabled])') ?? []);
    if (!items.length) return;
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
    items[next].focus();
  };

  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        data-testid="widget-menu-button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-control text-ink hover:bg-surface-2 md:size-8"
      >
        ⋯
      </button>
      {open &&
        createPortal(
          <div
            ref={menu}
            role="menu"
            aria-label={label}
            data-testid="widget-menu"
            tabIndex={-1}
            onKeyDown={onKeyDown}
            style={{ top: pos.top, right: pos.right }}
            className="fixed z-[55] min-w-52 max-w-72 rounded-card border border-border bg-canvas py-1 shadow-lg"
          >
            {entries.map((e) => {
              if ('separator' in e) return <div key={e.key} role="separator" className="my-1 border-t border-border" />;
              if ('note' in e)
                return (
                  <p key={e.key} className="px-3 pb-1 text-xs text-text/70">
                    {e.note}
                  </p>
                );
              return (
                <button
                  key={e.key}
                  type="button"
                  role="menuitem"
                  disabled={e.disabled}
                  aria-current={e.current ? 'true' : undefined}
                  onClick={() => {
                    close();
                    e.onSelect();
                  }}
                  className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-surface-1 disabled:cursor-not-allowed disabled:opacity-40 ${e.current ? 'bg-surface-1 font-semibold text-ink' : ''}`}
                >
                  <span>{e.label}</span>
                  {e.current && <span aria-hidden="true">✓</span>}
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </>
  );
}
