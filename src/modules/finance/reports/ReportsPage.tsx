import { Link, useNavigate, useSearchParams } from 'react-router';
import { categoryName, categoryOptions } from '../../../domain/categories';
import { todayStr } from '../../../domain/dates';
import { formatWon } from '../../../domain/money';
import { buildReport, compactAmount, monthLabel, type ReportRange } from '../../../domain/reports';
import { useBreakpoint } from '../../../platform/breakpoint';
import { TrendChart } from '../../../ui/charts/TrendChart';
import { EmptyState, InlineError, Skeleton } from '../../../ui/StatePrimitives';
import { useFinanceData } from '../list/useFinanceData';

const dotted = (m: string) => m.replace('-', '.');
const seg = (on: boolean) =>
  `min-h-11 md:min-h-9 px-3 text-sm border border-border ${on ? 'bg-ink text-canvas font-semibold' : 'bg-transparent text-ink'}`;

/** 4-4 리포트(월별 추이 · 카테고리별). View/기간은 URL(view, range)이 원천. */
export function ReportsPage() {
  const { presentation } = useBreakpoint();
  const mobile = presentation === 'mobile';
  const [sp, setSp] = useSearchParams();
  const navigate = useNavigate();
  const view = sp.get('view') === 'category' ? 'category' : 'trend';
  const range: ReportRange = sp.get('range') === '12' ? 12 : 6;
  const { loading, error, retry, data } = useFinanceData();

  const setParam = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) next.delete(k);
      else next.set(k, v);
    }
    setSp(next, { replace: true });
  };

  const today = todayStr();
  const report = buildReport(data?.transactions ?? [], today, range);
  const options = categoryOptions(data?.categories ?? []);

  const goCategory = (id: string) => {
    const q = new URLSearchParams({ period: 'custom', from: report.fromDate, to: report.toDate, type: 'expense', category: id });
    navigate(`/finance?${q.toString()}`);
  };

  const emptyB = report.txCount === 0;
  const body = () => {
    if (error)
      return (
        <InlineError
          message="리포트를 불러오지 못했습니다."
          retry={
            <button type="button" className="underline" onClick={retry}>
              다시 시도
            </button>
          }
        />
      );
    if (loading)
      return (
        <div className="flex flex-col gap-3" data-testid="reports-skeleton">
          <Skeleton className="h-40" />
          <Skeleton className="h-24" />
        </div>
      );
    if (emptyB)
      return (
        <EmptyState
          message="선택한 기간에 거래가 없습니다."
          cta={<p className="text-text/70">최근 6개월 / 최근 12개월 중 다른 기간을 선택해 보세요.</p>}
        />
      );
    if (view === 'trend') {
      if (report.activeMonths < 2)
        return (
          <EmptyState
            message="추이를 표시할 데이터가 부족합니다."
            cta={<p className="text-text/70">거래가 쌓이면 월별 흐름을 확인할 수 있습니다.</p>}
          />
        );
      const rows = report.months.map((m, i) => ({ ...m, label: monthLabel(m.month, i === 0) }));
      const cur = rows.find((r) => r.current);
      return (
        <div className="flex flex-col gap-4" data-testid="trend-view">
          <div className="flex flex-wrap items-center gap-4 text-xs" aria-label="범례">
            <span className="flex items-center gap-1">
              <svg width="14" height="14" aria-hidden="true"><rect width="14" height="14" fill="currentColor" className="text-ink" /></svg>수입 (채움)
            </span>
            <span className="flex items-center gap-1">
              <svg width="14" height="14" aria-hidden="true">
                <defs>
                  <pattern id="hatch-legend" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <line x1="0" y1="0" x2="0" y2="5" stroke="currentColor" strokeWidth="2" />
                  </pattern>
                </defs>
                <rect width="14" height="14" fill="url(#hatch-legend)" stroke="currentColor" className="text-ink" />
              </svg>
              지출 (빗금)
            </span>
            <span>* {cur ? Number(cur.month.slice(5)) : ''}월 = 진행 중</span>
          </div>
          <TrendChart data={rows.map((r) => ({ key: r.month, label: r.label, income: r.income, expense: r.expense, current: r.current }))} />
          {mobile ? (
            <ul className="flex flex-col font-mono text-sm" data-testid="trend-list">
              {[...rows].reverse().map((r) => (
                <li key={r.month} data-month={r.month} className="flex justify-between border-b border-dotted border-border py-1">
                  <span>{r.label}{r.current ? '*' : ''}</span>
                  <span>{r.income > 0 ? '+' : ''}{compactAmount(r.income)}</span>
                  <span>{r.expense > 0 ? '-' : ''}{compactAmount(r.expense)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm" data-testid="trend-table">
                <caption className="sr-only">월별 수입 지출 수치</caption>
                <thead>
                  <tr>
                    <th scope="col" className="text-left font-normal text-text/70">구분</th>
                    {rows.map((r) => (
                      <th key={r.month} scope="col" className="text-right font-mono font-normal" data-month={r.month}>
                        {r.label}{r.current ? '*' : ''}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="font-mono">
                  <tr data-row="income">
                    <th scope="row" className="text-left font-sans font-normal">수입</th>
                    {rows.map((r) => (
                      <td key={r.month} className="text-right">{compactAmount(r.income)}</td>
                    ))}
                  </tr>
                  <tr data-row="expense">
                    <th scope="row" className="text-left font-sans font-normal">지출</th>
                    {rows.map((r) => (
                      <td key={r.month} className="text-right">{compactAmount(r.expense)}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      );
    }
    if (!report.hasExpense)
      return (
        <EmptyState
          message="선택한 기간에 지출 내역이 없습니다."
          cta={<p className="text-text/70">지출을 기록하면 카테고리별 비중을 확인할 수 있습니다.</p>}
        />
      );
    return (
      <div className="flex flex-col gap-3" data-testid="category-view">
        <p className="text-sm">
          기간 내 총 지출 <span className="font-mono font-semibold" data-testid="total-expense">{formatWon(report.totalExpense)}</span>
          <span className="text-text/70"> · 비중 = 카테고리 지출 ÷ 기간 총 지출</span>
        </p>
        <ul className="flex flex-col">
          {report.categories.map((c) => (
            <li key={c.id} className="border-b border-dotted border-border">
              <button
                type="button"
                data-category={c.id}
                onClick={() => goCategory(c.id)}
                className="flex min-h-11 w-full items-center justify-between gap-3 py-1 text-left text-sm md:min-h-9"
              >
                <span className="min-w-0 flex-1 truncate">{categoryName(options, c.id)}</span>
                <span className="font-mono">{formatWon(c.amount)}</span>
                <span className="w-12 text-right font-mono">{c.pct}%</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-5" data-testid="reports-page">
      <Link to="/finance" className="w-fit text-sm text-ink underline">
        ‹ 가계부
      </Link>
      <header>
        <h1 className="font-page-title">리포트</h1>
        <p className="mt-1 text-sm">월별 수입 · 지출 흐름과 카테고리별 지출 비중</p>
      </header>
      <div className="flex flex-wrap gap-3">
        <div role="group" aria-label="보기" className={`flex ${mobile ? 'w-full [&>button]:flex-1' : ''}`}>
          <button type="button" aria-pressed={view === 'trend'} className={seg(view === 'trend')} onClick={() => setParam({ view: null })}>
            월별 추이
          </button>
          <button type="button" aria-pressed={view === 'category'} className={seg(view === 'category')} onClick={() => setParam({ view: 'category' })}>
            카테고리별
          </button>
        </div>
        <div role="group" aria-label="기간" className={`flex ${mobile ? 'w-full [&>button]:flex-1' : ''}`}>
          <button type="button" aria-pressed={range === 6} className={seg(range === 6)} onClick={() => setParam({ range: null })}>
            최근 6개월
          </button>
          <button type="button" aria-pressed={range === 12} className={seg(range === 12)} onClick={() => setParam({ range: '12' })}>
            최근 12개월
          </button>
        </div>
      </div>
      <p className="text-sm" data-testid="report-period">
        {dotted(report.fromMonth)} ~ {dotted(report.toMonth)} · 이번 달 포함
      </p>
      {body()}
    </div>
  );
}
