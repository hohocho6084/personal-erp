import { useMemo, type MouseEvent } from 'react';
import { Link } from 'react-router';
import { categoryName, categoryOptions, METHOD_LABEL } from '../../../domain/categories';
import { todayStr } from '../../../domain/dates';
import { formatSigned } from '../../../domain/money';
import { FREQ_LABEL, formatDue, schedule, type ScheduledPayment } from '../../../domain/recurringPayments';
import { useBreakpoint } from '../../../platform/breakpoint';
import { Button } from '../../../ui/Button';
import { EmptyState, InlineError, Skeleton } from '../../../ui/StatePrimitives';
import { openTransactionForm } from '../forms/openTransactionForm';
import { openRecurringSheet } from './openRecurringSheet';
import { useRecurringData } from './useRecurringData';

const th = 'px-3 py-2 text-left text-xs font-semibold text-text/70';
const td = 'px-3 py-3 align-top';

/** 4-5 예정·반복 결제. 자동 거래 생성은 없다 — [지출로 기록]으로 4-3 을 열고 저장해야 실제 지출이 된다. */
export function RecurringPage() {
  const { presentation } = useBreakpoint();
  const mobile = presentation === 'mobile';
  const { loading, error, retry, data } = useRecurringData();
  const today = todayStr();
  const rows = useMemo(() => (data ? schedule(data.rules, data.recorded, today) : []), [data, today]);
  const options = useMemo(() => categoryOptions(data?.categories ?? []), [data]);
  const ruleOf = (id: string) => data?.rules.find((r) => r.id === id) ?? null;

  const openRule = (id: string | null, el: HTMLElement) => openRecurringSheet(id ? ruleOf(id) : null, el);
  const record = (p: ScheduledPayment, el: HTMLElement) =>
    openTransactionForm({
      mode: 'new',
      lockType: 'expense',
      prefill: { type: 'expense', title: p.title, amount: p.amount, categoryId: p.categoryId, method: p.method, date: p.date },
      recurring: { ruleId: p.ruleId, occurrence: p.date },
      returnContext: { label: 'recurring', returnTo: el },
    });

  const rowClick = (id: string) => (e: MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    openRule(id, e.currentTarget);
  };

  const recordBtn = (p: ScheduledPayment) => (
    <Button
      variant={p.overdue ? 'primary' : 'secondary'}
      className="min-h-11 whitespace-nowrap md:min-h-9"
      aria-label={`${p.title} 지출로 기록`}
      onClick={(e) => record(p, e.currentTarget)}
    >
      지출로 기록
    </Button>
  );
  const titleBtn = (p: ScheduledPayment) => (
    <button type="button" className="min-w-0 break-words text-left font-semibold underline-offset-2 hover:underline" onClick={(e) => openRule(p.ruleId, e.currentTarget)}>
      {p.title}
    </button>
  );
  const overdueTag = (p: ScheduledPayment) =>
    p.overdue ? (
      <span className="text-xs font-semibold text-warning-ink" data-testid="overdue-label">
        ⚠ 지난 결제 · 미기록
      </span>
    ) : null;
  const dueText = (p: ScheduledPayment) => <span className={p.overdue ? 'font-bold' : ''}>{formatDue(p.date, today)}</span>;

  return (
    <div className="flex flex-col gap-5" data-testid="recurring-page">
      <Link to="/finance" className="w-fit text-sm text-ink underline">
        ‹ 가계부
      </Link>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-page-title">예정 · 반복 결제</h1>
          <p className="mt-1 text-sm">직접 등록한 반복 결제의 다음 예정일을 확인하세요.</p>
        </div>
        {!error && (
          <Button className="min-h-11 md:min-h-9" disabled={loading} onClick={(e) => openRule(null, e.currentTarget)}>
            {mobile ? '+ 반복' : '+ 반복 결제'}
          </Button>
        )}
      </header>

      {error ? (
        <InlineError
          message="예정 결제를 불러오지 못했습니다."
          retry={
            <button type="button" className="underline" onClick={retry}>
              다시 시도
            </button>
          }
        />
      ) : loading ? (
        <div className="flex flex-col gap-2" data-testid="recurring-skeleton">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          message="등록된 반복 결제가 없습니다."
          cta={
            <>
              <p className="text-text/70">월세 · 구독료처럼 반복되는 지출을 등록해 두면 예정일을 확인할 수 있습니다.</p>
              <Button className="min-h-11 md:min-h-9" onClick={(e) => openRule(null, e.currentTarget)}>
                + 반복 결제
              </Button>
            </>
          }
        />
      ) : mobile ? (
        <ul className="flex flex-col divide-y divide-border rounded-card border border-border" data-testid="recurring-list">
          {rows.map((p) => (
            // 키보드는 거래명 버튼이 같은 동작을 한다(Row 전체 클릭은 포인터 편의)
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
            <li key={p.ruleId} data-rule-id={p.ruleId} data-overdue={p.overdue || undefined} onClick={rowClick(p.ruleId)} className="flex flex-col gap-1 p-3">
              {overdueTag(p)}
              <div className="flex items-start justify-between gap-3">
                {titleBtn(p)}
                <span className="shrink-0 font-mono">{formatSigned('expense', p.amount)}</span>
              </div>
              <p className="text-sm text-text/80">
                {dueText(p)} · {FREQ_LABEL[p.freq]} · {categoryName(options, p.categoryId)}
              </p>
              <div className="pt-1">{recordBtn(p)}</div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="overflow-x-auto rounded-card border border-border">
          <table className="w-full text-sm" data-testid="recurring-list">
            <thead className="border-b border-border">
              <tr>
                <th className={th}>거래명</th>
                <th className={`${th} text-right`}>금액</th>
                <th className={th}>다음 예정일</th>
                <th className={th}>주기</th>
                <th className={th}>카테고리 · 결제수단</th>
                <th className={th}>
                  <span className="sr-only">기록</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((p) => (
                <tr key={p.ruleId} data-rule-id={p.ruleId} data-overdue={p.overdue || undefined} onClick={rowClick(p.ruleId)} className="cursor-pointer hover:bg-surface-1">
                  <td className={td}>
                    <div className="flex flex-col gap-1">
                      {overdueTag(p)}
                      {titleBtn(p)}
                    </div>
                  </td>
                  <td className={`${td} text-right font-mono`}>{formatSigned('expense', p.amount)}</td>
                  <td className={td}>{dueText(p)}</td>
                  <td className={td}>{FREQ_LABEL[p.freq]}</td>
                  <td className={td}>
                    {categoryName(options, p.categoryId)} · {METHOD_LABEL[p.method]}
                  </td>
                  <td className={`${td} text-right`}>{recordBtn(p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-text/70" data-testid="recurring-notice">
        예정 결제는 자동으로 거래가 되지 않습니다. [지출로 기록]에서 확인하고 저장해야 실제 지출로 기록됩니다.
      </p>
    </div>
  );
}
