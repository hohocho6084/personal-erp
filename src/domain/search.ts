import type { EventRecord, TransactionRecord } from '../platform/storage/db';
import { addDays, monthOf, toDateStr } from './dates';
import { isVisible } from './mailVisibility';
import { expand } from './recurrence';

// 통합 검색 규칙 (TD §11.4 · TD-A02). 입력은 Regex 가 아닌 문자열로 처리한다.
export type SearchScope = 'all' | 'event' | 'mail' | 'tx';
export type SearchTab = SearchScope;
export type SearchPeriod = 'all' | 'month';

export const SCOPE_LABEL: Record<SearchScope, string> = { all: '전체', event: '일정', mail: '메일', tx: '지출' };

const parse = <T extends string>(v: string | null | undefined, allowed: readonly T[], fallback: T): T =>
  allowed.includes(v as T) ? (v as T) : fallback;
export const parseScope = (v: string | null | undefined) => parse<SearchScope>(v, ['all', 'event', 'mail', 'tx'], 'all');
export const parsePeriod = (v: string | null | undefined) => parse<SearchPeriod>(v, ['all', 'month'], 'all');

/** 앞뒤 공백 제거. 빈 문자열이면 검색하지 않는다. */
export const normalizeQuery = (q: string | null | undefined): string => (q ?? '').trim();

/** 부분 일치 · 대소문자 무시 · 문자열 그대로(특수문자 포함) */
export function matches(text: string, query: string): boolean {
  return query !== '' && text.toLocaleLowerCase().includes(query.toLocaleLowerCase());
}

export interface SearchEventHit {
  eventId: string;
  date: string;
  event: EventRecord;
}

const monthRange = (today: string) => ({ start: `${monthOf(today)}-01`, end: `${monthOf(today)}-31` });
const dayDiff = (a: string, b: string) => Math.abs(new Date(a).getTime() - new Date(b).getTime());

/** 시리즈당 1건: 기간 안에서 오늘과 가장 가까운 회차(같으면 미래 우선). 최근 날짜순. */
export function searchEvents(events: EventRecord[], query: string, today: string, period: SearchPeriod): SearchEventHit[] {
  const hits: SearchEventHit[] = [];
  const range = period === 'month' ? monthRange(today) : null;
  for (const ev of events) {
    if (!matches(ev.title, query)) continue;
    const start = range ? range.start : ev.date;
    const end = range ? range.end : ev.repeat ? addDays(today, 366) : ev.date;
    let best: SearchEventHit | null = null;
    for (const o of expand(ev, start, end)) {
      const better =
        !best ||
        dayDiff(o.date, today) < dayDiff(best.date, today) ||
        (dayDiff(o.date, today) === dayDiff(best.date, today) && o.date > best.date);
      if (better) best = { eventId: ev.id, date: o.date, event: ev };
    }
    if (best) hits.push(best);
  }
  return hits.sort((a, b) => b.date.localeCompare(a.date) || (b.event.startTime ?? '').localeCompare(a.event.startTime ?? ''));
}

interface MailItem {
  subject: string;
  receivedAt: string;
  read: boolean;
}

/** 메일 제목 일치 · 가시 범위(7일 규칙) 내만 · 수신 최신순 */
export function searchMails<T extends MailItem>(mails: T[], query: string, now: Date, period: SearchPeriod): T[] {
  const month = monthOf(toDateStr(now));
  return mails
    .filter((m) => isVisible(m, now) && matches(m.subject, query))
    .filter((m) => period === 'all' || monthOf(toDateStr(new Date(m.receivedAt))) === month)
    .sort((a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime());
}

/** 거래명(가맹점명) 일치 · 지출만 · 날짜 최신순 */
export function searchTransactions(txs: TransactionRecord[], query: string, today: string, period: SearchPeriod): TransactionRecord[] {
  return txs
    .filter((t) => t.type === 'expense' && matches(t.title, query))
    .filter((t) => period === 'all' || monthOf(t.date) === monthOf(today))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

/** 지출 합계 줄: 2건 이상일 때만 */
export function expenseSummary(txs: TransactionRecord[]): { count: number; total: number } | null {
  if (txs.length < 2) return null;
  return { count: txs.length, total: txs.reduce((s, t) => s + t.amount, 0) };
}

/** 검색 결과 URL */
export function searchUrl(p: { q: string; scope: SearchScope; tab?: SearchTab; period?: SearchPeriod }): string {
  const sp = new URLSearchParams({ q: p.q, scope: p.scope });
  if (p.tab && p.tab !== 'all') sp.set('tab', p.tab);
  if (p.period && p.period !== 'all') sp.set('period', p.period);
  return `/search?${sp.toString()}`;
}
