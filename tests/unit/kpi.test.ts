import { describe, expect, it } from 'vitest';
import { formatChange, spendKpi, todoKpi } from '../../src/domain/dashboardKpi';
import type { MemoRecord, TransactionRecord } from '../../src/platform/storage/db';

const memo = (p: Partial<MemoRecord>): MemoRecord => ({ id: 'm', body: 'b', isTask: true, done: false, createdAt: '', updatedAt: '', ...p });
const tx = (date: string, amount: number, type: 'income' | 'expense' = 'expense'): TransactionRecord => ({
  id: date + amount, type, title: 't', amount, categoryId: 'c', date, method: 'cash', createdAt: '', updatedAt: '',
});

describe('KPI 계산', () => {
  it('오늘 할 일: 기한 오늘 기준 남음/전체/완료 (AC02)', () => {
    const t = '2026-09-01';
    const ms = [
      memo({ id: '1', dueDate: t }), memo({ id: '2', dueDate: t }), memo({ id: '3', dueDate: t }),
      memo({ id: '4', dueDate: t, done: true }), memo({ id: '5', dueDate: t, done: true }),
      memo({ id: '6', dueDate: '2026-09-02' }), memo({ id: '7', isTask: false, dueDate: t }),
    ];
    expect(todoKpi(ms, t)).toEqual({ remaining: 3, total: 5, done: 2 });
  });

  it('이번 달 지출과 지난달 대비 % (AC04)', () => {
    const r = spendKpi([tx('2026-09-03', 1240000), tx('2026-08-10', 1347826), tx('2026-09-04', 5000, 'income')], '2026-09-15');
    expect(r.current).toBe(1240000);
    expect(r.changePct).toBe(-8);
    expect(formatChange(-8)).toBe('−8%');
    expect(formatChange(12)).toBe('+12%');
  });

  it('지난달 지출 0 이면 비교 숨김(null, NaN 없음)', () => {
    expect(spendKpi([tx('2026-09-03', 100)], '2026-09-15').changePct).toBeNull();
  });

  it('연초는 전년 12월과 비교', () => {
    expect(spendKpi([tx('2026-01-02', 150), tx('2025-12-30', 100)], '2026-01-15').changePct).toBe(50);
  });
});
