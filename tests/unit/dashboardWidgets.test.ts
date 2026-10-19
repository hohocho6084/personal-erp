import { describe, expect, it } from 'vitest';
import { biggestIncrease, categorySpend, dailyAllowance } from '../../src/domain/dashboardWidgets';
import type { TransactionRecord } from '../../src/platform/storage/db';

const tx = (date: string, amount: number, categoryId: string, type: 'income' | 'expense' = 'expense'): TransactionRecord => ({
  id: date + amount + categoryId, type, title: 't', amount, categoryId, date, method: 'cash', createdAt: '', updatedAt: '',
});

describe('categorySpend', () => {
  it('금액 큰 순 · 비중은 이번 달 전체 지출 기준 · 전월 대비 증감', () => {
    const r = categorySpend(
      [tx('2026-09-02', 600, 'a'), tx('2026-09-03', 300, 'b'), tx('2026-09-03', 100, 'c'), tx('2026-09-04', 999, 'a', 'income'), tx('2026-08-10', 500, 'a'), tx('2026-08-11', 300, 'b')],
      '2026-09-15',
    );
    expect(r.total).toBe(1000);
    expect(r.prevTotal).toBe(800);
    expect(r.rows.map((x) => [x.id, x.pct])).toEqual([['a', 60], ['b', 30], ['c', 10]]);
    expect(r.rows[0]).toMatchObject({ changePct: 20, increased: true });
    expect(r.rows[1]).toMatchObject({ changePct: 0, increased: false });
    expect(r.rows[2]).toMatchObject({ changePct: null, increased: true });
    expect(biggestIncrease(r.rows)?.id).toBe('a');
  });

  it('지출 0건 · 지난달 0 이어도 NaN 없음', () => {
    const r = categorySpend([], '2026-09-15');
    expect(r).toEqual({ total: 0, prevTotal: 0, rows: [] });
    expect(biggestIncrease([])).toBeNull();
  });
});

describe('dailyAllowance (TD-A12)', () => {
  it('남은 일수는 오늘 포함 · floor', () => {
    expect(dailyAllowance(260000, '2026-09-05')).toEqual({ days: 26, perDay: 10000 });
    expect(dailyAllowance(100, '2026-09-30')).toEqual({ days: 1, perDay: 100 });
    expect(dailyAllowance(10, '2026-09-01')).toEqual({ days: 30, perDay: 0 });
  });
  it('소진 · 초과(음수)는 0', () => {
    expect(dailyAllowance(-5000, '2026-09-10').perDay).toBe(0);
    expect(dailyAllowance(0, '2026-09-10').perDay).toBe(0);
  });
});
