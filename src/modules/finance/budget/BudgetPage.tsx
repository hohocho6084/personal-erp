import { Link } from 'react-router';
import { budgetForMonth, budgetView } from '../../../domain/budget';
import { monthOf, todayStr } from '../../../domain/dates';
import { formatWon } from '../../../domain/money';
import { useBreakpoint } from '../../../platform/breakpoint';
import { Button } from '../../../ui/Button';
import { EmptyState, InlineError, Skeleton } from '../../../ui/StatePrimitives';
import { monthTotals } from '../list/filters';
import { useFinanceData } from '../list/useFinanceData';
import { openBudgetSheet } from './openBudgetSheet';

const card = 'flex min-w-0 flex-col gap-1 rounded-card border border-border bg-paper p-4 shadow-card';
const label = 'text-xs text-slate';
const value = 'truncate font-mono text-lg text-ink';

const STATE_TEXT = { normal: null, warning: '⚠ 예산 경고', full: '⚠ 예산 모두 사용', over: '⚠ 예산 초과' } as const;

/** 4-2 예산 현황(View). 편집은 4-2-1 Sheet. 항상 당월 기준. */
export function BudgetPage() {
  const { presentation } = useBreakpoint();
  const mobile = presentation === 'mobile';
  const { loading, error, retry, data } = useFinanceData();
  const month = monthOf(todayStr());
  const [y, m] = month.split('-').map(Number);
  const budget = budgetForMonth(data?.budgets ?? [], month);
  const spent = monthTotals(data?.transactions ?? [], month).expense;
  const view = budgetView(spent, budget);
  const open = (el: HTMLElement) => openBudgetSheet(view.kind === 'set' ? view.budget : null, month, el);
  const editLabel = view.kind === 'set' ? '예산 수정' : '예산 설정';

  const remainValue =
    view.kind === 'set' ? (view.state === 'over' ? `${formatWon(view.over)} 초과` : formatWon(view.remaining)) : '-';

  return (
    <div className="flex flex-col gap-5" data-testid="budget-page">
      <Link to="/finance" className="w-fit text-sm text-ink underline">
        ‹ 가계부
      </Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-page-title">예산</h1>
          <p className="mt-1 text-sm">이번 달 전체 예산 사용 현황</p>
        </div>
        {!error && (
          <Button className="min-h-11 md:min-h-9" disabled={loading} onClick={(e) => open(e.currentTarget)}>
            {editLabel}
          </Button>
        )}
      </header>
      <p className="text-sm">
        <span className="font-semibold">{y}년 {m}월</span> · 월 전체 예산 1개 · 당월 기준
      </p>

      {error ? (
        <InlineError
          message="예산 정보를 불러오지 못했습니다."
          retry={
            <button type="button" className="underline" onClick={retry}>
              다시 시도
            </button>
          }
        />
      ) : loading ? (
        <div className="grid gap-3 md:grid-cols-3" data-testid="budget-skeleton">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : view.kind === 'unset' ? (
        <EmptyState
          message="예산이 설정되지 않았습니다."
          cta={
            <>
              <p className="text-slate">월 예산을 설정하면 이번 달 지출과 남은 예산을 확인할 수 있습니다.</p>
              <Button className="min-h-11 md:min-h-9" onClick={(e) => open(e.currentTarget)}>
                예산 설정
              </Button>
            </>
          }
        />
      ) : (
        <section aria-label="예산 요약" data-budget-state={view.state} className={mobile ? 'grid grid-cols-2 gap-3' : 'grid grid-cols-3 gap-3'}>
          <div className={`${card} ${mobile ? 'order-first col-span-2' : 'order-last'}`} data-kpi="remaining">
            <span className={label}>{view.state === 'over' ? '예산 초과' : '남은 예산'}</span>
            <span className={`${value} ${mobile ? 'text-2xl' : ''}`}>{remainValue}</span>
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
            <span className="text-xs">{view.pct}% 사용</span>
            {STATE_TEXT[view.state] && (
              <span className="text-xs font-semibold text-warning-ink" data-testid="budget-state-text">
                {STATE_TEXT[view.state]}
              </span>
            )}
          </div>
          <div className={card} data-kpi="budget">
            <span className={label}>이번 달 예산</span>
            <span className={value}>{formatWon(view.budget)}</span>
          </div>
          <div className={card} data-kpi="expense">
            <span className={label}>이번 달 지출</span>
            <span className={value}>{formatWon(spent)}</span>
          </div>
        </section>
      )}

      <p className="text-xs text-slate">설정한 예산은 다음 달에도 그대로 적용됩니다. 카테고리별 예산은 없습니다.</p>
    </div>
  );
}
