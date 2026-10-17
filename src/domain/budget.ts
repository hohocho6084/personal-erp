import type { BudgetRecord } from '../platform/storage/db';

// Budget State (TD §7.3 · FIN3 ②). 사용률 = 지출 ÷ 예산.
export type BudgetState = 'normal' | 'warning' | 'full' | 'over';

export type BudgetView =
  | { kind: 'unset' }
  | {
      kind: 'set';
      budget: number;
      state: BudgetState;
      /** 표시용 사용률(내림) */
      pct: number;
      /** 남은 예산(0 미만 없음) */
      remaining: number;
      /** 초과 금액 */
      over: number;
      /** 사용률 Bar 폭(0–100, 100에서 멈춤) */
      barPct: number;
    };

/** 해당 월에 적용되는 예산: effectiveMonth <= month 중 가장 최근 값. 0 이하 = 미설정. */
export function budgetForMonth(budgets: BudgetRecord[], month: string): number | null {
  const cur = budgets
    .filter((b) => b.effectiveMonth <= month)
    .sort((a, b) => (a.effectiveMonth < b.effectiveMonth ? 1 : -1))[0];
  return cur && cur.amount > 0 ? cur.amount : null;
}

export function budgetView(spent: number, budget: number | null): BudgetView {
  if (budget === null || !(budget > 0)) return { kind: 'unset' };
  const ratio = spent / budget;
  const state: BudgetState = spent > budget ? 'over' : spent === budget ? 'full' : ratio >= 0.9 ? 'warning' : 'normal';
  return {
    kind: 'set',
    budget,
    state,
    pct: Math.floor((spent * 100) / budget),
    remaining: Math.max(0, budget - spent),
    over: Math.max(0, spent - budget),
    barPct: Math.min(100, ratio * 100),
  };
}
