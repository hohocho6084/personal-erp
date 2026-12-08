import { Link } from 'react-router';
import { budgetView } from '../../../domain/budget';
import { formatWon } from '../../../domain/money';
import { Skeleton } from '../../../ui/StatePrimitives';

const card = 'flex min-w-0 flex-col gap-1 rounded-card border border-border bg-paper p-4 shadow-card';
const label = 'text-xs text-slate';
const value = 'truncate font-mono text-lg text-ink';

/** KPI 4개(고정): 이번 달 수입 · 예산 · 이번 달 지출 · 남은 예산. 항상 당월 기준(기간 Filter 무관). */
export function KpiCards({
  loading,
  income,
  expense,
  budget,
  monthLabel,
}: {
  loading: boolean;
  income: number;
  expense: number;
  budget: number | null;
  monthLabel: string;
}) {
  if (loading)
    return (
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="kpi-skeleton">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );
  const view = budgetView(expense, budget);
  const remainLabel = view.kind === 'set' && view.state === 'over' ? '예산 초과' : '남은 예산';
  return (
    <section aria-label="이번 달 요약" className="flex flex-col gap-2">
      <p className="text-xs text-slate">{monthLabel} 기준 · 아래 기간 필터와 무관합니다.</p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className={card} data-kpi="income">
          <span className={label}>이번 달 수입</span>
          <span className={value}>{formatWon(income)}</span>
        </div>
        <div className={card} data-kpi="budget">
          <span className={label}>예산</span>
          {view.kind === 'set' ? (
            <span className={value}>{formatWon(view.budget)}</span>
          ) : (
            <Link to="/finance/budget" className="text-lg text-ink underline">
              예산 미설정
            </Link>
          )}
        </div>
        <div className={card} data-kpi="expense">
          <span className={label}>이번 달 지출</span>
          <span className={value}>{formatWon(expense)}</span>
        </div>
        <div className={card} data-kpi="remaining" data-budget-state={view.kind === 'set' ? view.state : 'unset'}>
          <span className={label}>{remainLabel}</span>
          {view.kind === 'unset' ? (
            <span className={value}>-</span>
          ) : (
            <>
              <span className={value}>{view.state === 'over' ? `${formatWon(view.over)} 초과` : formatWon(view.remaining)}</span>
              <div
                role="progressbar"
                aria-label="예산 사용률"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.min(100, view.pct)}
                className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2"
              >
                <div className="h-full bg-primary" style={{ width: `${view.barPct}%` }} />
              </div>
              <span className="text-xs">
                {view.state === 'warning' && <span aria-hidden="true">⚠ </span>}
                {view.pct}% 사용
              </span>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
