import { Link } from 'react-router';
import { budgetForMonth, budgetView } from '../../../../domain/budget';
import { dailyAllowance } from '../../../../domain/dashboardWidgets';
import { monthExpense } from '../../../../domain/dashboardKpi';
import { monthOf, todayStr } from '../../../../domain/dates';
import { formatWon } from '../../../../domain/money';
import { InlineError, Skeleton } from '../../../../ui/StatePrimitives';
import { useFinanceData } from '../../../finance/list/useFinanceData';
import { WidgetFrame } from '../../WidgetFrame';
import type { WidgetVariant } from '../../variants';

const ID = 'budgetStatus' as const;

export function BudgetStatusWidget({ variant }: { variant: WidgetVariant }) {
  const { loading, error, retry, data } = useFinanceData();
  const title = '예산 현황';
  const cta = (
    <Link to="/finance/budget" className="text-ink hover:underline">
      예산 보기 →
    </Link>
  );
  if (loading)
    return (
      <WidgetFrame id={ID} sizeLabel={variant} title={title} footer={cta}>
        <Skeleton className="h-full min-h-16" />
      </WidgetFrame>
    );
  if (error || !data)
    return (
      <WidgetFrame id={ID} sizeLabel={variant} title={title} footer={cta}>
        <InlineError message="예산을 불러오지 못했습니다." retry={<button type="button" className="underline" onClick={retry}>다시 시도</button>} />
      </WidgetFrame>
    );

  const today = todayStr();
  const spent = monthExpense(data.transactions, monthOf(today));
  const v = budgetView(spent, budgetForMonth(data.budgets, monthOf(today)));

  if (v.kind === 'unset')
    return (
      <WidgetFrame id={ID} sizeLabel={variant} title={title} footer={<Link to="/finance/budget" className="text-ink hover:underline">예산 설정하기 →</Link>}>
        <p className="font-mono text-lg text-ink" data-testid="budget-unset">예산 미설정</p>
        <p className="text-xs text-slate">이번 달 지출 {formatWon(spent)}</p>
      </WidgetFrame>
    );

  const warn = v.state !== 'normal';
  const { days, perDay } = dailyAllowance(v.remaining, today);
  const detailed = variant === 'M' || variant === 'standard';
  return (
    <WidgetFrame id={ID} sizeLabel={variant} title={title} footer={cta}>
      <div data-testid="budget-body" data-warning={warn ? 'true' : undefined} className={warn ? 'text-warning-ink' : undefined}>
        <p className="font-mono text-lg" data-testid="budget-pct">
          {warn ? '⚠ ' : ''}사용률 {v.pct}%
        </p>
        <span aria-hidden="true" className="my-1 block h-2 overflow-hidden rounded-full bg-surface-2">
          <span className={`block h-full ${warn ? 'bg-warning-ink' : 'bg-primary'}`} style={{ width: `${v.barPct}%` }} />
        </span>
        <p className="font-mono text-xs" data-testid="budget-remaining">
          {v.state === 'over' ? `초과 ${formatWon(v.over)}` : `남은 예산 ${formatWon(v.remaining)}`}
        </p>
        {detailed && (
          <>
            <p className="font-mono text-xs" data-testid="budget-total">
              총 예산 {formatWon(v.budget)} · 사용 {formatWon(spent)}
            </p>
            <p className="text-xs" data-testid="budget-daily">
              하루 사용 가능액 {formatWon(perDay)} <span className="opacity-70">(남은 {days}일)</span>
            </p>
          </>
        )}
      </div>
    </WidgetFrame>
  );
}
