import { addDays, daysInMonth, monthOf, validDateStr } from '../../../domain/dates';
import { methodOptions, type TxType } from '../../../domain/categories';
import type { PayMethod, TransactionRecord } from '../../../platform/storage/db';

// 4-1 거래 목록의 순수 계산(Filter · 기간 · 그룹 · 요약). URL Query 가 Filter 상태의 유일한 원천이다(AC20).
export type Period = 'month' | '30d' | 'custom';

export interface FinanceQuery {
  period: Period;
  /** period=custom 일 때만 */
  from: string | null;
  to: string | null;
  type: TxType | 'all';
  category: string | null;
  method: PayMethod | null;
  q: string;
  tx: string | null;
}

export const DEFAULT_QUERY: FinanceQuery = {
  period: 'month', from: null, to: null, type: 'all', category: null, method: null, q: '', tx: null,
};

const PERIODS: Period[] = ['month', '30d', 'custom'];
const TYPES: FinanceQuery['type'][] = ['all', 'income', 'expense'];

/** URL → 상태. 알 수 없거나 불가능한 값은 기본값으로 되돌린다(예: from > to 는 거부). */
export function parseQuery(sp: URLSearchParams, categoryIds: string[]): FinanceQuery {
  let period = PERIODS.find((p) => p === sp.get('period')) ?? 'month';
  let from: string | null = null;
  let to: string | null = null;
  if (period === 'custom') {
    from = validDateStr(sp.get('from'));
    to = validDateStr(sp.get('to'));
    if (!from || !to || from > to) {
      period = 'month';
      from = to = null;
    }
  }
  const type = TYPES.find((t) => t === sp.get('type')) ?? 'all';
  const cat = sp.get('category');
  const m = sp.get('method') as PayMethod | null;
  return {
    period, from, to, type,
    category: cat && categoryIds.includes(cat) ? cat : null,
    method: m && methodOptions(type).includes(m) ? m : null,
    q: sp.get('q') ?? '',
    tx: sp.get('tx'),
  };
}

/** 상태 → URL (기본값은 생략). 현재 URL 의 다른 파라미터는 건드리지 않는다. */
export function applyQuery(sp: URLSearchParams, patch: Partial<FinanceQuery>): URLSearchParams {
  const next = new URLSearchParams(sp);
  const set = (k: string, v: string | null | undefined, def: string | null = null) => {
    if (v === null || v === undefined || v === '' || v === def) next.delete(k);
    else next.set(k, v);
  };
  if ('period' in patch) set('period', patch.period, 'month');
  if ('from' in patch) set('from', patch.from);
  if ('to' in patch) set('to', patch.to);
  if ('type' in patch) set('type', patch.type, 'all');
  if ('category' in patch) set('category', patch.category);
  if ('method' in patch) set('method', patch.method);
  if ('q' in patch) set('q', patch.q);
  if ('tx' in patch) set('tx', patch.tx);
  return next;
}

export function monthRange(month: string): [string, string] {
  const [y, m] = month.split('-').map(Number);
  return [`${month}-01`, `${month}-${String(daysInMonth(y, m)).padStart(2, '0')}`];
}

/** 선택 기간 [from, to] (양 끝 포함). 최근 30일 = today−29 ~ today. */
export function periodRange(q: FinanceQuery, today: string): [string, string] {
  if (q.period === 'custom' && q.from && q.to) return [q.from, q.to];
  if (q.period === '30d') return [addDays(today, -29), today];
  return monthRange(monthOf(today));
}

export const dotted = (d: string) => d.replaceAll('-', '.');

export function inRange(t: TransactionRecord, [from, to]: [string, string]): boolean {
  return t.date >= from && t.date <= to;
}

export interface FilterResult {
  /** 기간만 적용 */
  inPeriod: TransactionRecord[];
  /** 기간 + 유형 + 카테고리 + 방식 + 검색 */
  rows: TransactionRecord[];
}

export const hasFilter = (q: FinanceQuery) => q.type !== 'all' || q.category !== null || q.method !== null;

export function filterTransactions(all: TransactionRecord[], q: FinanceQuery, today: string): FilterResult {
  const range = periodRange(q, today);
  const inPeriod = all.filter((t) => inRange(t, range));
  const needle = q.q.trim().toLowerCase();
  const rows = inPeriod.filter(
    (t) =>
      (q.type === 'all' || t.type === q.type) &&
      (!q.category || t.categoryId === q.category) &&
      (!q.method || t.method === q.method) &&
      (!needle || t.title.toLowerCase().includes(needle) || (t.memo ?? '').toLowerCase().includes(needle)),
  );
  return { inPeriod, rows };
}

export type EmptyKind = 'period' | 'filter' | 'search' | 'both';

/** 판단 순서: 기간 → Filter → Search → 동시 (FIN3 State B C D Combination). */
export function emptyKind(res: FilterResult, q: FinanceQuery): EmptyKind | null {
  if (res.rows.length > 0) return null;
  if (res.inPeriod.length === 0) return 'period';
  const f = hasFilter(q);
  const s = q.q.trim() !== '';
  return f && s ? 'both' : f ? 'filter' : 'search';
}

export interface DayGroup {
  date: string;
  /** 해당 날짜 지출 합계(수입 제외). 0이면 금액을 숨긴다. */
  spending: number;
  rows: TransactionRecord[];
}

/** 최신 날짜 → 과거, 같은 날은 최근 입력 순. */
export function groupByDate(rows: TransactionRecord[]): DayGroup[] {
  const sorted = [...rows].sort((a, b) =>
    a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.createdAt !== b.createdAt ? (a.createdAt < b.createdAt ? 1 : -1) : a.id < b.id ? 1 : -1,
  );
  const groups: DayGroup[] = [];
  for (const t of sorted) {
    let g = groups.at(-1);
    if (!g || g.date !== t.date) groups.push((g = { date: t.date, spending: 0, rows: [] }));
    g.rows.push(t);
    if (t.type === 'expense') g.spending += t.amount;
  }
  return groups;
}

export function groupLabel(date: string, today: string): string {
  const [, m, d] = date.split('-').map(Number);
  const base = `${m}월 ${d}일`;
  return date === today ? `${base} · 오늘` : date === addDays(today, -1) ? `${base} · 어제` : base;
}

export interface MonthTotals {
  income: number;
  expense: number;
  categories: { id: string; amount: number; pct: number }[];
}

/** KPI · 카테고리 요약: Filter 와 무관한 당월 기준. 비율 분모 = 이번 달 전체 지출. */
export function monthTotals(all: TransactionRecord[], month: string): MonthTotals {
  const range = monthRange(month);
  let income = 0;
  let expense = 0;
  const byCat = new Map<string, number>();
  for (const t of all) {
    if (!inRange(t, range)) continue;
    if (t.type === 'income') income += t.amount;
    else {
      expense += t.amount;
      byCat.set(t.categoryId, (byCat.get(t.categoryId) ?? 0) + t.amount);
    }
  }
  const categories = [...byCat]
    .map(([id, amount]) => ({ id, amount, pct: expense > 0 ? Math.round((amount / expense) * 100) : 0 }))
    .sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id));
  return { income, expense, categories };
}
