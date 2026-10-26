import { Link } from 'react-router';
import type { CategoryOption } from '../../../domain/categories';
import { categoryName } from '../../../domain/categories';
import { formatWon } from '../../../domain/money';
import { Skeleton } from '../../../ui/StatePrimitives';
import type { MonthTotals } from './filters';

/** 카테고리별 지출 요약(당월 고정 · 상위 N). Bar·% 분모 = 이번 달 전체 지출. */
export function CategorySummary({
  loading,
  totals,
  options,
  limit,
  showPct,
  monthLabel,
}: {
  loading: boolean;
  totals: MonthTotals;
  options: CategoryOption[];
  limit: number;
  showPct: boolean;
  monthLabel: string;
}) {
  return (
    <section aria-label="카테고리별 지출" className="rounded-card border border-border bg-paper p-4 shadow-card">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-ink">
          카테고리별 지출 · {monthLabel} <span className="font-normal text-slate">(당월 고정)</span>
        </h2>
        <Link to="/finance/reports" className="shrink-0 text-xs text-ink underline">
          리포트에서 자세히 보기 →
        </Link>
      </div>
      {loading ? (
        <div className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-5" />
          ))}
        </div>
      ) : totals.categories.length === 0 ? (
        <p className="text-sm text-slate">이번 달 지출이 없습니다.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {totals.categories.slice(0, limit).map((c) => (
            <li
              key={c.id}
              data-testid="summary-row"
              className={`grid items-center gap-3 text-sm ${showPct ? 'grid-cols-[6rem_minmax(0,1fr)_7rem_2.5rem]' : 'grid-cols-[5rem_minmax(0,1fr)_6.5rem]'}`}
            >
              <span className="truncate">{categoryName(options, c.id)}</span>
              <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-surface-1">
                <span className="block h-full bg-primary" style={{ width: `${totals.expense > 0 ? (c.amount / totals.expense) * 100 : 0}%` }} />
              </span>
              <span className="text-right font-mono">{formatWon(c.amount)}</span>
              {showPct && <span className="text-right font-mono text-xs">{c.pct}%</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
