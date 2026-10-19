import { Link } from 'react-router';
import { budgetForMonth } from '../../../../domain/budget';
import { monthExpense } from '../../../../domain/dashboardKpi';
import { monthOf, todayStr } from '../../../../domain/dates';
import { formatWon } from '../../../../domain/money';
import { formatDue, upcomingPayments, type ScheduledPayment } from '../../../../domain/recurringPayments';
import { DensityRow, InlineError, Skeleton } from '../../../../ui/StatePrimitives';
import { useFinanceData } from '../../../finance/list/useFinanceData';
import { useRecurringData } from '../../../finance/recurring/useRecurringData';
import { WidgetFrame } from '../../WidgetFrame';
import type { WidgetVariant } from '../../variants';

const COUNT: Record<string, number> = { S: 1, M: 3, L: 4, compact: 1, standard: 3 };
const ID = 'upcomingPayments' as const;

function PayRow({ p, today }: { p: ScheduledPayment; today: string }) {
  return (
    <DensityRow>
      <div data-testid="upcoming-row" className="grid min-w-0 flex-1 grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-2 text-sm">
        <span className={`font-mono text-xs ${p.overdue ? 'text-warning-ink' : ''}`}>
          {formatDue(p.date, today)}
          {p.overdue ? ' · 지남' : ''}
        </span>
        <span className="truncate">{p.title}</span>
        <span className="text-right font-mono text-xs">{formatWon(p.amount)}</span>
      </div>
    </DensityRow>
  );
}

export function UpcomingPaymentsWidget({ variant }: { variant: WidgetVariant }) {
  const rec = useRecurringData();
  const fin = useFinanceData();
  const title = '다가오는 결제';
  const cta = (
    <Link to="/finance/recurring" className="text-ink hover:underline">
      전체 보기 →
    </Link>
  );

  if (rec.loading || (variant === 'L' && fin.loading))
    return (
      <WidgetFrame id={ID} sizeLabel={variant} title={title} footer={cta}>
        <Skeleton className="h-full min-h-16" />
      </WidgetFrame>
    );
  if (rec.error || !rec.data)
    return (
      <WidgetFrame id={ID} sizeLabel={variant} title={title} footer={cta}>
        <InlineError message="결제 내역을 불러오지 못했습니다." retry={<button type="button" className="underline" onClick={rec.retry}>다시 시도</button>} />
      </WidgetFrame>
    );

  const today = todayStr();
  const up = upcomingPayments(rec.data.rules, rec.data.recorded, today);
  const shown = up.items.slice(0, COUNT[variant]);
  const summary = (
    <p className="font-mono text-lg text-ink" data-testid="upcoming-summary">
      {up.count}건 · {formatWon(up.total)}
    </p>
  );
  const empty = <p className="py-2 text-sm text-text/70">예정된 결제가 없습니다.</p>;
  const frame = (children: React.ReactNode) => (
    <WidgetFrame id={ID} sizeLabel={variant} title={title} footer={cta}>
      {children}
    </WidgetFrame>
  );

  // Small / Mobile Compact: 건수 · 합계 + 가장 빠른 1건
  if (variant === 'S' || variant === 'compact')
    return frame(
      <>
        {summary}
        {shown[0] ? <PayRow p={shown[0]} today={today} /> : empty}
      </>,
    );

  let context: string | null = null;
  if (variant === 'L' && fin.data) {
    const budget = budgetForMonth(fin.data.budgets, monthOf(today));
    if (budget === null) context = '예산이 설정되지 않아 비교할 수 없습니다.';
    else {
      const remaining = budget - monthExpense(fin.data.transactions, monthOf(today));
      const left = Math.max(0, remaining);
      context = up.total > left ? `남은 예산 ${formatWon(left)} · 부족 −${formatWon(up.total - left)}` : `남은 예산 ${formatWon(left)} 안에서 결제 가능`;
    }
  }
  return frame(
    <>
      {shown.length === 0 ? empty : shown.map((p) => <PayRow key={p.ruleId} p={p} today={today} />)}
      {up.count > 0 && (
        <p className="pt-1 font-mono text-xs" data-testid="upcoming-total">
          예정 합계 {formatWon(up.total)}
        </p>
      )}
      {context && (
        <p className="text-xs text-text/70" data-testid="upcoming-context">
          {context}
        </p>
      )}
    </>,
  );
}
