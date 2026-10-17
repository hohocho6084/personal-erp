import { describe, expect, it } from 'vitest';
import { budgetForMonth, budgetView } from '../../src/domain/budget';
import { formatSigned, formatWon } from '../../src/domain/money';

const B = 2_000_000;

describe('budgetView 부동소수점 (BUG-REG-01)', () => {
  it('1,000원 단위 전 구간에서 사용률 = 정수 내림', () => {
    for (let spent = 0; spent <= 2_400_000; spent += 1000) {
      const v = budgetView(spent, B);
      if (v.kind === 'set') expect(v.pct).toBe(Math.floor(spent / 20000));
    }
  });
});

describe('budgetView 경계값 (AC03)', () => {
  const cases: [number, string, number][] = [
    [1_000_000, 'normal', 50],
    [1_799_999, 'normal', 89],
    [1_800_000, 'warning', 90],
    [1_840_000, 'warning', 92],
    [1_999_999, 'warning', 99],
    [2_000_000, 'full', 100],
    [2_200_000, 'over', 110],
  ];
  it.each(cases)('지출 %i = %s (%i%%)', (spent, state, pct) => {
    const v = budgetView(spent, B);
    expect(v.kind).toBe('set');
    if (v.kind === 'set') {
      expect(v.state).toBe(state);
      expect(v.pct).toBe(pct);
      expect(v.barPct).toBeLessThanOrEqual(100);
    }
  });

  it('초과 금액과 남은 예산', () => {
    const over = budgetView(2_200_000, B);
    const full = budgetView(B, B);
    if (over.kind !== 'set' || full.kind !== 'set') throw new Error('unreachable');
    expect(over.over).toBe(200_000);
    expect(over.remaining).toBe(0);
    expect(full.remaining).toBe(0);
  });

  it('예산 미설정/0 은 unset, NaN 없음 (AC04)', () => {
    expect(budgetView(100, null).kind).toBe('unset');
    expect(budgetView(100, 0).kind).toBe('unset');
    const zero = budgetView(0, B);
    if (zero.kind === 'set') expect(zero.pct).toBe(0);
  });
});

describe('budgetForMonth', () => {
  const budgets = [
    { effectiveMonth: '2026-01', amount: 1_000_000 },
    { effectiveMonth: '2026-06', amount: 2_000_000 },
    { effectiveMonth: '2026-09', amount: 0 },
  ];
  it('가장 최근 effectiveMonth 를 적용한다', () => {
    expect(budgetForMonth(budgets, '2025-12')).toBeNull();
    expect(budgetForMonth(budgets, '2026-05')).toBe(1_000_000);
    expect(budgetForMonth(budgets, '2026-08')).toBe(2_000_000);
    expect(budgetForMonth(budgets, '2026-09')).toBeNull();
  });
});

describe('money', () => {
  it('천 단위와 부호', () => {
    expect(formatWon(999_999_999)).toBe('₩999,999,999');
    expect(formatSigned('expense', 5500)).toBe('−₩5,500');
    expect(formatSigned('income', 3_200_000)).toBe('+₩3,200,000');
  });
});
