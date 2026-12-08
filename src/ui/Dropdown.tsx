import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface DropdownItem {
  key: string;
  label: string;
  onSelect: () => void;
}

/** Dropdown(Menu): 방향키 이동, Enter 선택, ESC 닫기 */
export function Dropdown({
  label,
  trigger,
  items,
}: {
  label: string;
  trigger: ReactNode;
  items: DropdownItem[];
}) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]')[index]?.focus();
  }, [open, index]);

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

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndex((i) => (i + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndex((i) => (i - 1 + items.length) % items.length);
    }
  };

  return (
    <div ref={root} role="presentation" className="relative inline-block" onKeyDown={onKeyDown}>
      <button
        ref={btn}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={() => {
          setIndex(0);
          setOpen((v) => !v);
        }}
        className="inline-flex min-h-9 items-center rounded-control bg-primary px-4 text-sm text-paper hover:bg-primary-hover"
      >
        {trigger}
      </button>
      {open && (
        <div
          ref={menu}
          role="menu"
          aria-label={label}
          className="absolute right-0 top-full z-50 mt-1 min-w-44 rounded-card border border-border bg-paper py-1 shadow-lg"
        >
          {items.map((it) => (
            <button
              key={it.key}
              type="button"
              role="menuitem"
              className="block w-full px-3 py-2 text-left text-sm hover:bg-surface-1"
              onClick={() => {
                it.onSelect();
                close();
              }}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
