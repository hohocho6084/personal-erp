import { useMemo, type ReactNode } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { categoryName, categoryOptions } from '../../domain/categories';
import { toDateStr } from '../../domain/dates';
import { formatListTime } from '../../domain/mailVisibility';
import { formatWon } from '../../domain/money';
import {
  expenseSummary, normalizeQuery, parsePeriod, parseScope, searchEvents, searchMails, searchTransactions,
  type SearchPeriod, type SearchTab,
} from '../../domain/search';
import { now } from '../../platform/clock';
import { useBreakpoint } from '../../platform/breakpoint';
import { EmptyState, InlineError, Skeleton } from '../../ui/StatePrimitives';
import { openEventDetail } from '../calendar';
import { openMailDetail } from '../mail/openMailDetail';
import { useMailList } from '../mail/useMail';
import { SearchBox } from './SearchBox';
import { useSearchData } from './useSearchData';

const md = (date: string, today: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return date.slice(0, 4) === today.slice(0, 4) ? `${m}/${d}` : `${y}/${m}/${d}`;
};

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} data-testid={`search-group-${title}`} className="flex flex-col">
      <h2 className="mb-1 text-sm font-semibold text-text/70">{title}</h2>
      {children}
    </section>
  );
}

/** 1-1-4 통합 검색 결과. 검색어 · 범위 · 탭 · 기간은 URL Query(q, scope, tab, period)로 복원된다. */
export function SearchPage() {
  const [sp, setSp] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { presentation } = useBreakpoint();
  const mobile = presentation === 'mobile';
  const q = normalizeQuery(sp.get('q'));
  const scope = parseScope(sp.get('scope'));
  const tabRaw = parseScope(sp.get('tab'));
  const tab: SearchTab = scope !== 'all' && tabRaw !== 'all' && tabRaw !== scope ? scope : tabRaw;
  const period = parsePeriod(sp.get('period'));

  const src = useSearchData();
  const mailRes = useMailList();
  const today = now();
  const todayStr = toDateStr(today);

  const loading = q !== '' && (src.loading || mailRes.load.status === 'loading');
  const results = useMemo(() => {
    if (!q) return null;
    const wantE = scope === 'all' || scope === 'event';
    const wantM = scope === 'all' || scope === 'mail';
    const wantT = scope === 'all' || scope === 'tx';
    const t = now();
    const ts = toDateStr(t);
    return {
      events: wantE ? searchEvents(src.events, q, ts, period) : [],
      mails: wantM && mailRes.load.status === 'ready' ? searchMails(mailRes.load.data, q, t, period) : [],
      txs: wantT && src.finance ? searchTransactions(src.finance.transactions, q, ts, period) : [],
    };
  }, [q, scope, period, src.events, src.finance, mailRes.load]);

  const setParam = (k: string, v: string, def: string) =>
    setSp(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (v === def) next.delete(k);
        else next.set(k, v);
        return next;
      },
      { replace: true, state: location.state },
    );

  const counts = results ? { event: results.events.length, mail: results.mails.length, tx: results.txs.length } : { event: 0, mail: 0, tx: 0 };
  const total = counts.event + counts.mail + counts.tx;
  const tabs: { id: SearchTab; label: string; n: number }[] = [
    { id: 'all', label: '전체', n: total },
    { id: 'event', label: '일정', n: counts.event },
    { id: 'mail', label: '메일', n: counts.mail },
    { id: 'tx', label: '지출', n: counts.tx },
  ];
  const show = (k: 'event' | 'mail' | 'tx') => tab === 'all' || tab === k;
  const h = mobile ? 'min-h-11' : 'min-h-9';

  const cats = categoryOptions(src.finance?.categories ?? []);
  const summary = results ? expenseSummary(results.txs) : null;
  const mailError = mailRes.load.status === 'error' && (scope === 'all' || scope === 'mail');

  return (
    <div className="flex flex-col gap-4" data-testid="search-page">
      <h1 className="font-page-title">통합 검색</h1>
      {mobile && <SearchBox mobile focusOnMount={!q} />}

      <div className="flex flex-wrap items-center gap-2 border-b border-dashed border-border pb-2">
        <div role="tablist" aria-label="검색 결과 종류" className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              data-testid={`search-tab-${t.id}`}
              onClick={() => setParam('tab', t.id, 'all')}
              className={`rounded-full border px-3 text-sm ${h} ${tab === t.id ? 'border-ink bg-ink font-semibold text-canvas' : 'border-border text-text/70'}`}
            >
              {t.label} {t.n}
            </button>
          ))}
        </div>
        <label className="ml-auto flex items-center gap-1 text-xs text-text/70">
          기간
          <select
            aria-label="기간"
            value={period}
            onChange={(e) => setParam('period', e.target.value as SearchPeriod, 'all')}
            className={`rounded-control border border-border bg-canvas px-2 text-sm text-text ${h}`}
          >
            <option value="all">전체 기간</option>
            <option value="month">이번 달</option>
          </select>
        </label>
      </div>

      {!q ? (
        <EmptyState message="검색어를 입력하세요." />
      ) : loading ? (
        <div data-testid="search-loading" className="flex flex-col gap-2">
          <Skeleton className="h-8" />
          <Skeleton className="h-8" />
          <Skeleton className="h-8" />
        </div>
      ) : src.error ? (
        <InlineError
          message="검색 결과를 불러오지 못했습니다."
          retry={
            <button type="button" className="underline" onClick={src.retry}>
              다시 시도
            </button>
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {mailError && (
            <InlineError
              message="메일을 불러오지 못했습니다."
              retry={
                <button type="button" className="underline" onClick={mailRes.retry}>
                  다시 시도
                </button>
              }
            />
          )}
          {total === 0 ? (
            <EmptyState message="결과 없음" />
          ) : (
            <>
              {show('event') && counts.event > 0 && (
                <Group title="일정">
                  {results!.events.map((h2) => {
                    const e = h2.event;
                    const when = `${md(h2.date, todayStr)} ${e.allDay ? '종일' : (e.startTime ?? '')}`.trim();
                    return (
                      <button
                        key={e.id}
                        type="button"
                        data-testid="search-event"
                        onClick={() => openEventDetail({ eventId: e.id, date: h2.date })}
                        className={`flex items-center gap-2 border-b border-dotted border-border px-2 py-1 text-left text-sm hover:bg-surface-1 ${mobile ? 'min-h-11' : 'min-h-9'}`}
                      >
                        <span className="shrink-0 text-xs text-text/70">{when}</span>
                        <span className="min-w-0 flex-1 truncate md:truncate">{e.title}</span>
                      </button>
                    );
                  })}
                </Group>
              )}
              {show('mail') && counts.mail > 0 && (
                <Group title="메일">
                  {results!.mails.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      data-testid="search-mail"
                      onClick={(ev) => openMailDetail(m, ev.currentTarget)}
                      className={`flex items-center gap-2 border-b border-dotted border-border px-2 py-1 text-left text-sm hover:bg-surface-1 ${mobile ? 'min-h-11' : 'min-h-9'} ${m.read ? '' : 'font-semibold'}`}
                    >
                      <span className="max-w-[40%] shrink-0 truncate">{m.senderName}</span>
                      <span className="shrink-0">·</span>
                      <span className="min-w-0 flex-1 truncate">{m.subject}</span>
                      <span className="shrink-0 text-xs text-text/70">{formatListTime(m.receivedAt, today)}</span>
                    </button>
                  ))}
                </Group>
              )}
              {show('tx') && counts.tx > 0 && (
                <Group title="지출">
                  {results!.txs.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      data-testid="search-tx"
                      onClick={() => navigate(`/finance?tx=${encodeURIComponent(t.id)}`)}
                      className={`flex items-center gap-2 border-b border-dotted border-border px-2 py-1 text-left text-sm hover:bg-surface-1 ${mobile ? 'min-h-11' : 'min-h-9'}`}
                    >
                      <span className="shrink-0 text-xs text-text/70">{md(t.date, todayStr)}</span>
                      <span className="min-w-0 flex-1 truncate">
                        <b className="font-semibold">{t.title}</b> · {categoryName(cats, t.categoryId)}
                      </span>
                      <span className="shrink-0 font-mono">{formatWon(t.amount)}</span>
                    </button>
                  ))}
                  {summary && (
                    <div data-testid="search-tx-total" className="mt-1 flex justify-between border-t-2 border-ink px-2 py-1 text-sm font-semibold">
                      <span>지출 합계 {summary.count}건</span>
                      <span className="font-mono">{formatWon(summary.total)}</span>
                    </div>
                  )}
                </Group>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
