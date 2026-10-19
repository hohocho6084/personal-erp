import { Link } from 'react-router';
import { categoryName, categoryOptions } from '../../../../domain/categories';
import { biggestIncrease, categorySpend, type CategorySpendRow } from '../../../../domain/dashboardWidgets';
import { todayStr } from '../../../../domain/dates';
import { formatWon } from '../../../../domain/money';
import { DensityRow, InlineError, Skeleton } from '../../../../ui/StatePrimitives';
import { openTransactionForm } from '../../../finance';
import { useFinanceData } from '../../../finance/list/useFinanceData';
import { WidgetFrame } from '../../WidgetFrame';
import type { WidgetVariant } from '../../variants';

const COUNT: Record<string, number> = { S: 1, M: 3, L: 5, compact: 1, standard: 3 };
const ID = 'categorySpending' as const;

function Bar({ row, name, withAmount }: { row: CategorySpendRow; name: string; withAmount: boolean }) {
  return (
    <DensityRow>
      <Link
        to={`/finance?period=month&category=${encodeURIComponent(row.id)}`}
        data-testid="category-bar"
        data-category={row.id}
        data-increased={row.increased ? 'true' : undefined}
        className="grid min-w-0 flex-1 grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-2 text-sm hover:underline"
        aria-label={`${name} ${formatWon(row.amount)} ${row.pct}%`}
      >
        <span className="truncate">{name}</span>
        <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-surface-2">
          <span className={`block h-full ${row.increased ? 'bg-warning-ink' : 'bg-ink'}`} style={{ width: `${row.pct}%` }} />
        </span>
        <span className="text-right font-mono text-xs">
          {withAmount ? `${formatWon(row.amount)} · ` : ''}
          {row.pct}%
        </span>
      </Link>
    </DensityRow>
  );
}

export function CategorySpendingWidget({ variant }: { variant: WidgetVariant }) {
  const { loading, error, retry, data } = useFinanceData();
  const mobile = variant === 'compact' || variant === 'standard';
  const title = '카테고리별 지출';
  const cta = (
    <Link to="/finance/reports" className="text-ink hover:underline">
      리포트 보기 →
    </Link>
  );
  const add = !mobile && (
    <button
      type="button"
      data-testid="category-add-expense"
      onClick={(e) => openTransactionForm({ mode: 'new', prefill: { type: 'expense', date: todayStr() }, returnContext: { label: 'dashboard', returnTo: e.currentTarget } })}
      className="shrink-0 text-xs text-ink hover:underline"
    >
      + 지출 입력
    </button>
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
        <InlineError message="지출 내역을 불러오지 못했습니다." retry={<button type="button" className="underline" onClick={retry}>다시 시도</button>} />
      </WidgetFrame>
    );

  const options = categoryOptions(data.categories);
  const spend = categorySpend(data.transactions, todayStr());
  const shown = spend.rows.slice(0, COUNT[variant]);
  const nameOf = (r: CategorySpendRow) => categoryName(options, r.id);
  const empty = <p className="py-2 text-sm text-text/70">이번 달 지출이 없습니다.</p>;
  const frame = (children: React.ReactNode) => (
    <WidgetFrame id={ID} sizeLabel={variant} title={title} headerRight={add} footer={cta}>
      {children}
    </WidgetFrame>
  );

  // Small: 가장 큰 카테고리 비중 1개 (% · 이름 · 금액)
  if (variant === 'S') {
    const top = shown[0];
    return frame(
      top ? (
        <Link
          to={`/finance?period=month&category=${encodeURIComponent(top.id)}`}
          data-testid="category-bar"
          data-category={top.id}
          className="flex flex-col gap-0.5 hover:underline"
        >
          <span className="font-mono text-lg text-ink">{top.pct}%</span>
          <span className="truncate text-sm">{nameOf(top)}</span>
          <span className="font-mono text-xs">{formatWon(top.amount)}</span>
        </Link>
      ) : (
        empty
      ),
    );
  }

  const totalLine = (
    <p className="font-mono text-lg text-ink" data-testid="category-total">
      이번 달 지출 {formatWon(spend.total)}
    </p>
  );
  const bars = shown.map((r) => <Bar key={r.id} row={r} name={nameOf(r)} withAmount={variant === 'L' || variant === 'standard'} />);

  if (variant === 'L') {
    const up = biggestIncrease(shown);
    const comment =
      spend.rows.length === 0
        ? null
        : spend.prevTotal === 0
          ? '지난달 지출이 없어 비교할 수 없습니다.'
          : up
            ? `${nameOf(up)}가 전월보다 +${up.changePct}% 늘었습니다`
            : '전월보다 늘어난 항목이 없습니다';
    return frame(
      <>
        {spend.rows.length === 0 ? empty : bars}
        {comment && (
          <p data-testid="category-comment" className="pt-1 text-xs text-text/70">
            {comment}
          </p>
        )}
      </>,
    );
  }

  // M / compact / standard
  return frame(
    <>
      {totalLine}
      {spend.rows.length === 0 ? empty : bars}
    </>,
  );
}
