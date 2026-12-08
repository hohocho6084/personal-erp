import { Link } from 'react-router';
import { budgetForMonth, budgetView } from '../../domain/budget';
import { formatChange, spendKpi, todoKpi } from '../../domain/dashboardKpi';
import { monthOf, todayStr } from '../../domain/dates';
import { unreadCount, visibleMails } from '../../domain/mailVisibility';
import { formatWon } from '../../domain/money';
import { now } from '../../platform/clock';
import { Skeleton } from '../../ui/StatePrimitives';
import { useDashboardKpiData } from './useDashboardData';

const card = 'flex min-w-0 flex-col gap-1 rounded-card border border-border bg-paper p-4 shadow-card hover:bg-surface-1';
const label = 'text-xs text-slate';
const value = 'truncate font-mono text-xl text-ink';
const sub = 'break-words text-xs text-slate';

interface KpiProps {
  to: string;
  kpi: string;
  title: string;
  main: string;
  subText?: string;
  warning?: boolean;
}

function Kpi({ to, kpi, title, main, subText, warning }: KpiProps) {
  return (
    <Link
      to={to}
      data-kpi={kpi}
      data-warning={warning ? 'true' : undefined}
      aria-label={`${title} ${main}${subText ? `, ${subText}` : ''}`}
      className={warning ? `${card} !bg-warning-wash text-warning-ink` : card}
    >
      <span className={label}>{title}</span>
      <span className={warning ? `${value} !text-warning-ink` : value} aria-hidden="true">{main}</span>
      {subText && <span className={warning ? `${sub} !text-warning-ink` : sub} aria-hidden="true">{subText}</span>}
    </Link>
  );
}

/** 고정 KPI 4개 (POL2 §01 §02 · DASH3 1-1). 이동 · 크기 변경 · 제거 불가. 모두 "요약 -> 모듈 상세" Link. */
export function KpiRow() {
  const { loading, memos, finance, mail } = useDashboardKpiData();
  const grid = 'grid grid-cols-2 gap-3 lg:grid-cols-4';
  if (loading)
    return (
      <div className={grid} data-testid="kpi-skeleton">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );

  const today = todayStr();
  const todo = todoKpi(memos, today);
  const spend = spendKpi(finance.transactions, today);
  const budget = budgetForMonth(finance.budgets, monthOf(today));
  const bv = budgetView(spend.current, budget);

  let mailMain: string;
  let mailSub: string;
  let mailTo = '/mail?filter=unread';
  if (mail.connection === 'disconnected') {
    mailMain = '연동 필요';
    mailSub = '설정 › 연동 →';
    mailTo = '/settings/integrations';
  } else if (mail.connection === 'error') {
    mailMain = '연동 오류';
    mailSub = '받은편지함 →';
  } else if (mail.connection === 'syncing' || !mail.list) {
    mailMain = '동기화 중';
    mailSub = '받은편지함 · 안 읽음 →';
  } else {
    mailMain = `${unreadCount(visibleMails(mail.list, 'all', now()))}건`;
    mailSub = '받은편지함 · 안 읽음 →';
  }

  return (
    <section aria-label="요약" className={grid} data-testid="kpi-row">
      <Kpi to="/memo?ctx=due-today" kpi="todo" title="오늘 할 일" main={`${todo.remaining}개 남음`} subText={`전체 ${todo.total} · 완료 ${todo.done}`} />
      <Kpi to={mailTo} kpi="mail" title="안 읽은 메일" main={mailMain} subText={mailSub} />
      <Kpi
        to="/finance?period=month&type=all"
        kpi="spend"
        title="이번 달 지출"
        main={formatWon(spend.current)}
        subText={spend.changePct === null ? undefined : `지난달 대비 ${formatChange(spend.changePct)}`}
      />
      {bv.kind === 'unset' ? (
        <Kpi to="/finance/budget" kpi="budget" title="예산" main="예산 미설정" />
      ) : (
        <Kpi
          to="/finance/budget"
          kpi="budget"
          title="예산"
          main={`${bv.state === 'normal' ? '' : '⚠ '}${bv.pct}%`}
          subText={bv.over > 0 ? `${formatWon(bv.over)} 초과 · 총 ${formatWon(bv.budget)}` : `${formatWon(bv.remaining)} 남음 · 총 ${formatWon(bv.budget)}`}
          warning={bv.state !== 'normal'}
        />
      )}
    </section>
  );
}
