import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { categoryName, categoryOptions } from '../../domain/categories';
import { recentExpenses } from '../../domain/quickAdd';
import { openOverlay } from '../../platform/overlay/store';
import { db, type TransactionRecord } from '../../platform/storage/db';
import { canUseShortcut, quickAddEvent, quickAddExpense, quickAddMemo, quickAddRecent } from './actions';

const isMac = () => /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);

/** 최근 지출 2건 + 라벨. undefined = 조회 중 */
function useRecent() {
  return useLiveQuery(async () => {
    const [rows, custom] = await Promise.all([db.transactions.toArray(), db.categories.toArray()]);
    const options = categoryOptions(custom);
    return recentExpenses(rows).map((t) => ({ t, label: `${categoryName(options, t.categoryId)} · ${t.title} ${t.amount.toLocaleString('en-US')}` }));
  }, []);
}

interface Item {
  key: string;
  label: string;
  hint?: string;
  run: (returnTo: HTMLElement | null) => void;
}

function useItems(): { main: Item[]; recent: Item[] | undefined } {
  const recent = useRecent();
  const mod = isMac() ? '⌘' : 'Ctrl+';
  return {
    main: [
      { key: 'event', label: '일정 추가', hint: `${mod}1`, run: () => quickAddEvent() },
      { key: 'expense', label: '지출 입력', hint: `${mod}2`, run: (returnTo) => quickAddExpense({ returnTo }) },
      { key: 'memo', label: '메모', run: (returnTo) => quickAddMemo({ returnTo }) },
    ],
    recent: recent?.map(({ t, label }) => ({ key: `recent-${t.id}`, label, run: (returnTo) => quickAddRecent(t as TransactionRecord, { returnTo }) })),
  };
}

function MenuBody({ onPick, itemRole }: { onPick: (it: Item) => void; itemRole: 'menuitem' | 'button' }) {
  const { main, recent } = useItems();
  const item = (it: Item) => (
    <button
      key={it.key}
      type="button"
      role={itemRole === 'menuitem' ? 'menuitem' : undefined}
      className="flex min-h-11 w-full items-center justify-between gap-6 px-3 py-2 text-left text-sm hover:bg-surface-1"
      onClick={() => onPick(it)}
    >
      <span>{it.label}</span>
      {it.hint && <span className="text-xs text-text">{it.hint}</span>}
    </button>
  );
  return (
    <>
      {main.map(item)}
      <div role="separator" className="my-1 border-t border-border" />
      <div role="presentation" className="px-3 py-1 text-xs text-text">최근 입력</div>
      {recent && recent.length === 0 && (
        <div role="presentation" className="px-3 py-2 text-sm text-text">최근 항목 없음</div>
      )}
      {recent?.map(item)}
    </>
  );
}

/** 상단바 [+ 빠른 등록] Dropdown(>=768) */
export function QuickAddButton() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const idx = useRef(0);

  const items = () => Array.from(menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? []);

  useEffect(() => {
    if (open) {
      idx.current = 0;
      items()[0]?.focus();
    }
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

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
      return;
    }
    const list = items();
    if (!list.length) return;
    const move = (to: number) => {
      e.preventDefault();
      idx.current = (to + list.length) % list.length;
      list[idx.current].focus();
    };
    const cur = Math.max(0, list.indexOf(document.activeElement as HTMLElement));
    if (e.key === 'ArrowDown') move(cur + 1);
    else if (e.key === 'ArrowUp') move(cur - 1);
    else if (e.key === 'Home') move(0);
    else if (e.key === 'End') move(list.length - 1);
    else if (e.key === 'Tab') close();
  };

  return (
    <div ref={root} role="presentation" className="relative inline-block" onKeyDown={onKeyDown}>
      <button
        ref={btn}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="min-h-9 rounded-control bg-primary px-4 text-sm text-paper hover:bg-primary-hover"
      >
        + 빠른 등록
      </button>
      {open && (
        <div ref={menu} role="menu" aria-label="빠른 등록" className="absolute right-0 top-full z-40 mt-1 min-w-64 rounded-card border border-border bg-paper py-1 shadow-lg">
          <MenuBody
            itemRole="menuitem"
            onPick={(it) => {
              close();
              it.run(btn.current);
            }}
          />
        </div>
      )}
    </div>
  );
}

/** Mobile Bottom Nav ＋ Sheet 내용 */
export function QuickAddSheetContent({ onSelect, returnTo }: { onSelect: () => void; returnTo: HTMLElement | null }) {
  return (
    <div role="group" aria-label="빠른 등록">
      <MenuBody
        itemRole="button"
        onPick={(it) => {
          onSelect();
          it.run(returnTo);
        }}
      />
    </div>
  );
}

export function openQuickAddSheet(returnTo: HTMLElement | null) {
  openOverlay({
    kind: 'sheet',
    title: '빠른 등록',
    returnTo,
    render: ({ close }) => <QuickAddSheetContent onSelect={close} returnTo={returnTo} />,
  });
}

/** ⌘1 / ⌘2 (Windows·Linux = Ctrl). 다른 Form/Modal 이 열려 있으면 무시 */
export function useQuickAddShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      if (e.key !== '1' && e.key !== '2') return;
      e.preventDefault();
      if (!canUseShortcut()) return;
      if (e.key === '1') quickAddEvent();
      else quickAddExpense();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
