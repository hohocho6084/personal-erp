import { describe, expect, it } from 'vitest';
import { buildReport, compactAmount, monthLabel } from '../../src/domain/reports';
import type { TransactionRecord } from '../../src/platform/storage/db';

const t = (type: 'income' | 'expense', amount: number, date: string, categoryId = 'cat_food'): TransactionRecord =>
  ({ id: `${date}${amount}${type}`, type, title: 'x', amount, categoryId, date, method: 'cash', createdAt: date, updatedAt: date }) as TransactionRecord;

describe('buildReport', () => {
  it('이번 달 포함 최근 6개월, 연도 걸침', () => {
    const r = buildReport([], '2026-02-10', 6);
    expect(r.months.map((m) => m.month)).toEqual(['2025-09', '2025-10', '2025-11', '2025-12', '2026-01', '2026-02']);
    expect(r.months.at(-1)?.current).toBe(true);
    expect(r.fromDate).toBe('2025-09-01');
    expect(r.toDate).toBe('2026-02-28');
  });
  it('월별 합계 · 기간 밖 제외 · 지출 0인 달', () => {
    const r = buildReport([t('income', 100, '2026-09-01'), t('expense', 40, '2026-08-31'), t('expense', 9, '2026-02-28')], '2026-09-16', 6);
    expect(r.months.find((m) => m.month === '2026-09')).toMatchObject({ income: 100, expense: 0 });
    expect(r.months.find((m) => m.month === '2026-08')?.expense).toBe(40);
    expect(r.txCount).toBe(2);
    expect(r.activeMonths).toBe(2);
  });
  it('카테고리 비중 = 지출 ÷ 기간 총 지출 · 금액 큰 순 · 수입 제외', () => {
    const r = buildReport(
      [t('expense', 600, '2026-09-01', 'a'), t('expense', 300, '2026-08-01', 'b'), t('expense', 100, '2026-07-01', 'c'), t('income', 9999, '2026-09-02', 'a')],
      '2026-09-16',
      6,
    );
    expect(r.totalExpense).toBe(1000);
    expect(r.categories).toEqual([
      { id: 'a', amount: 600, pct: 60 },
      { id: 'b', amount: 300, pct: 30 },
      { id: 'c', amount: 100, pct: 10 },
    ]);
  });
});

describe('format', () => {
  it('compactAmount', () => {
    expect(compactAmount(0)).toBe('0');
    expect(compactAmount(520000)).toBe('520k');
    expect(compactAmount(1240000)).toBe('1.24M');
    expect(compactAmount(3500000)).toBe('3.5M');
    expect(compactAmount(999500)).toBe('1M');
    expect(compactAmount(999999)).toBe('1M');
    expect(compactAmount(999499)).toBe('999k');
    expect(compactAmount(52000000)).toBe('52M');
  });
  it('monthLabel 연도 경계', () => {
    expect(monthLabel('2025-12', false)).toBe('12월');
    expect(monthLabel('2026-01', false)).toBe('2026.01월');
    expect(monthLabel('2025-03', true)).toBe('2025.03월');
  });
});
