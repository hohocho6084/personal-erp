import { afterEach, describe, expect, it, vi } from 'vitest';
import { now, resetNow, setNow } from '../../src/platform/clock';
import { todayStr, toDateStr, parseDateStr } from '../../src/domain/dates';
import { tierOf, presentationOf } from '../../src/platform/breakpoint';
import { db, TABLE_NAMES } from '../../src/platform/storage/db';
import { fault } from '../../src/platform/storage/faultInjection';
import { repos } from '../../src/platform/storage/repositories';
import { testHooks } from '../../src/platform/testHooks';
import { DEFAULT_SETTINGS, KEYS, readSettings, useSettings } from '../../src/platform/storage/localStore';
import { useToast, showToast } from '../../src/platform/toast';
import { pushUndo, UNDO_MS } from '../../src/platform/undo';

afterEach(async () => {
  vi.useRealTimers();
  await testHooks.reset();
  useToast.getState().dismiss();
});

describe('clock / dates (AC19)', () => {
  it('setNow fixes time and reset restores real time', () => {
    setNow('2026-09-01T09:00');
    expect(todayStr()).toBe('2026-09-01');
    expect(now().getHours()).toBe(9);
    resetNow();
    expect(Math.abs(now().getTime() - Date.now())).toBeLessThan(1000);
  });
  it('date strings round trip without timezone shift', () => {
    expect(toDateStr(parseDateStr('2026-02-28'))).toBe('2026-02-28');
  });
});

describe('breakpoint (TD-D18)', () => {
  it('tiers', () => {
    expect(tierOf(1024)).toBe('desktop');
    expect(tierOf(1023)).toBe('tablet');
    expect(tierOf(768)).toBe('tablet');
    expect(tierOf(767)).toBe('mobile');
    expect(presentationOf('tablet')).toBe('desktop');
    expect(presentationOf('mobile')).toBe('mobile');
  });
});

describe('Dexie schema v1 (AC17)', () => {
  it('has exactly the TD 7.1 tables', () => {
    expect(db.tables.map((t) => t.name).sort()).toEqual(
      ['budgets', 'categories', 'events', 'memos', 'receipts', 'recurringRules', 'transactions'].sort(),
    );
    expect([...TABLE_NAMES].sort()).toEqual(db.tables.map((t) => t.name).sort());
  });
  it('persists one row per table via seed', async () => {
    const t = '2026-09-01T00:00:00.000Z';
    await testHooks.seed({
      events: [{ id: 'e1', title: 'a', date: '2026-09-01', allDay: true, exdates: [], createdAt: t, updatedAt: t }],
      memos: [{ id: 'm1', body: 'a', isTask: false, done: false, createdAt: t, updatedAt: t }],
      transactions: [
        { id: 't1', type: 'expense', title: 'a', amount: 1000, categoryId: 'cat_food', date: '2026-09-01', method: 'cash', createdAt: t, updatedAt: t },
      ],
      categories: [{ id: 'c1', name: 'x', createdAt: t }],
      budgets: [{ effectiveMonth: '2026-09', amount: 100 }],
      recurringRules: [
        { id: 'r1', title: 'a', amount: 1, categoryId: 'c1', method: 'cash', freq: 'monthly', startDate: '2026-09-01', createdAt: t },
      ],
      receipts: [{ id: 'x1', blob: new Blob(['a']), mime: 'image/png', name: 'a', size: 1, createdAt: t }],
    });
    for (const n of TABLE_NAMES) expect(await db.table(n).count()).toBe(1);
  });
});

describe('fault injection (AC20)', () => {
  const row = { id: 't1', type: 'expense' as const, title: 'a', amount: 1, categoryId: 'c', date: '2026-09-01', method: 'cash' as const, createdAt: '', updatedAt: '' };
  it('fail rejects write and DB is unchanged', async () => {
    fault.set({ target: 'transactions.write', mode: 'fail' });
    await expect(repos.transactions.put(row)).rejects.toThrow();
    expect(await db.transactions.count()).toBe(0);
  });
  it('delay completes after ms', async () => {
    fault.set({ target: 'transactions.write', mode: 'delay', ms: 80 });
    const t0 = Date.now();
    await repos.transactions.put(row);
    expect(Date.now() - t0).toBeGreaterThanOrEqual(70);
    expect(await db.transactions.count()).toBe(1);
  });
});

describe('Settings Store (AC21)', () => {
  it('defaults to monday and persists to localStorage', () => {
    expect(useSettings.getState().weekStart).toBe('mon');
    expect(DEFAULT_SETTINGS.weekStart).toBe('mon');
    useSettings.getState().setWeekStart('sun');
    expect(JSON.parse(localStorage.getItem(KEYS.settings)!)).toEqual({ weekStart: 'sun' });
    // 다른 탭에서 바뀐 값 반영
    localStorage.setItem(KEYS.settings, JSON.stringify({ weekStart: 'mon' }));
    useSettings.getState().reload();
    expect(readSettings().weekStart).toBe('mon');
    expect(useSettings.getState().weekStart).toBe('mon');
  });
});

describe('Toast / Undo (AC14)', () => {
  it('single slot: new toast ends previous immediately', () => {
    const first = vi.fn();
    showToast({ message: 'a', onDismiss: first });
    showToast({ message: 'b' });
    expect(first).toHaveBeenCalledWith('replaced');
    expect(useToast.getState().toast?.message).toBe('b');
  });
  it('undo toast expires after 5s and finalizes', () => {
    vi.useFakeTimers();
    const finalize = vi.fn();
    pushUndo({ message: '삭제됨', restore: vi.fn(), finalize });
    vi.advanceTimersByTime(UNDO_MS - 1);
    expect(useToast.getState().toast).not.toBeNull();
    expect(finalize).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2);
    expect(useToast.getState().toast).toBeNull();
    expect(finalize).toHaveBeenCalledTimes(1);
  });
  it('action does not finalize', () => {
    const finalize = vi.fn();
    pushUndo({ message: 'x', restore: vi.fn(), finalize });
    useToast.getState().dismiss('action');
    expect(finalize).not.toHaveBeenCalled();
  });
});
