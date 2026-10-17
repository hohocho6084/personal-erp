import { addMonths, daysInMonth, monthOf } from './dates';
import type { TransactionRecord } from '../platform/storage/db';

// 4-4 리포트 순수 계산. 기간 = 이번 달 포함 최근 N개월(6 | 12).
export type ReportRange = 6 | 12;

export interface MonthRow {
  month: string;
  income: number;
  expense: number;
  /** 진행 중(이번 달) */
  current: boolean;
}

export interface CategoryRow {
  id: string;
  amount: number;
  pct: number;
}

export interface Report {
  /** 'YYYY-MM' 시작 ~ 끝(이번 달) */
  fromMonth: string;
  toMonth: string;
  /** 거래 목록 Range 로 전달할 날짜 */
  fromDate: string;
  toDate: string;
  months: MonthRow[];
  categories: CategoryRow[];
  totalExpense: number;
  /** 거래가 있는 달 수 */
  activeMonths: number;
  txCount: number;
  hasExpense: boolean;
}

export function buildReport(all: TransactionRecord[], today: string, range: ReportRange): Report {
  const toMonth = monthOf(today);
  const fromMonth = addMonths(toMonth, -(range - 1));
  const months: MonthRow[] = Array.from({ length: range }, (_, i) => {
    const month = addMonths(fromMonth, i);
    return { month, income: 0, expense: 0, current: month === toMonth };
  });
  const idx = new Map(months.map((m, i) => [m.month, i]));
  const active = new Set<string>();
  const byCat = new Map<string, number>();
  let totalExpense = 0;
  let txCount = 0;
  for (const t of all) {
    const i = idx.get(monthOf(t.date));
    if (i === undefined) continue;
    txCount++;
    active.add(t.date.slice(0, 7));
    if (t.type === 'income') months[i].income += t.amount;
    else {
      months[i].expense += t.amount;
      totalExpense += t.amount;
      byCat.set(t.categoryId, (byCat.get(t.categoryId) ?? 0) + t.amount);
    }
  }
  const categories = [...byCat]
    .map(([id, amount]) => ({ id, amount, pct: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0 }))
    .sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id));
  return {
    fromMonth,
    toMonth,
    fromDate: `${fromMonth}-01`,
    toDate: `${toMonth}-${String(daysInMonth(...(toMonth.split('-').map(Number) as [number, number]))).padStart(2, '0')}`,
    months,
    categories,
    totalExpense,
    activeMonths: active.size,
    txCount,
    hasExpense: totalExpense > 0,
  };
}

/** 압축 금액: 0 · 520k · 1.24M · 3.5M (소수 끝 0 제거) */
export function compactAmount(n: number): string {
  const a = Math.abs(Math.trunc(n));
  const trim = (v: number, d: number) => String(Number(v.toFixed(d)));
  if (a >= 1_000_000) return `${trim(a / 1_000_000, 2)}M`;
  if (a >= 1_000) return `${trim(a / 1_000, 0)}k`;
  return String(a);
}

/** 월 라벨: '04월' · 첫 달/1월은 연도를 붙여 연도 경계를 드러낸다('2027.01월') */
export function monthLabel(month: string, first: boolean): string {
  const [y, m] = month.split('-');
  return first || m === '01' ? `${y}.${m}월` : `${m}월`;
}
