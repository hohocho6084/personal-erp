import type { PayMethod, RecurringRuleRecord, TransactionRecord } from '../platform/storage/db';
import { addDays, addMonths, daysInMonth, parseDateStr, toDateStr, WEEKDAY_KO, weekdayOf } from './dates';

// 예정·반복 결제 도메인(TD §반복 결제 · TD-A10 · TD-A11). 자동 거래 생성은 없다.
// 회차 = 규칙 기준일(startDate)에서 계산한 날짜. 기록 여부는 Transaction.recurringRuleId + recurringOccurrence 로만 판정한다.

export type Freq = RecurringRuleRecord['freq'];
export const FREQ_LABEL: Record<Freq, string> = { weekly: '매주', monthly: '매월', yearly: '매년' };

const pad = (n: number) => String(n).padStart(2, '0');

/** k번째(0부터) 회차 날짜. 지정일이 없는 달은 말일, 다음 회차는 항상 원래 지정일 기준(Rule 기준일은 변하지 않는다). */
export function occurrenceDate(rule: Pick<RecurringRuleRecord, 'freq' | 'startDate'>, k: number): string {
  const [sy, sm, sd] = rule.startDate.split('-').map(Number);
  if (rule.freq === 'weekly') return addDays(rule.startDate, 7 * k);
  if (rule.freq === 'monthly') {
    const month = addMonths(`${sy}-${pad(sm)}`, k);
    const [y, m] = month.split('-').map(Number);
    return `${month}-${pad(Math.min(sd, daysInMonth(y, m)))}`;
  }
  const y = sy + k;
  return `${y}-${pad(sm)}-${pad(Math.min(sd, daysInMonth(y, sm)))}`;
}

/** 추적 시작 = max(시작일, 등록일) (TD-A10) */
export function trackStart(rule: Pick<RecurringRuleRecord, 'startDate' | 'createdAt'>): string {
  const registered = toDateStr(new Date(rule.createdAt));
  return registered > rule.startDate ? registered : rule.startDate;
}

/** 추적 시작 이후 아직 기록되지 않은 가장 이른 회차(= 한 Row 에 표시되는 "다음 예정일"). */
export function nextOccurrence(rule: RecurringRuleRecord, recorded: ReadonlySet<string>): string {
  const from = trackStart(rule);
  const [sy, sm] = rule.startDate.split('-').map(Number);
  const [fy, fm] = from.split('-').map(Number);
  const est =
    rule.freq === 'weekly'
      ? Math.floor((parseDateStr(from).getTime() - parseDateStr(rule.startDate).getTime()) / (7 * 86_400_000))
      : rule.freq === 'monthly'
        ? (fy - sy) * 12 + (fm - sm)
        : fy - sy;
  for (let k = Math.max(0, est - 1); ; k++) {
    const d = occurrenceDate(rule, k);
    if (d >= from && !recorded.has(d)) return d;
  }
}

export interface ScheduledPayment {
  ruleId: string;
  title: string;
  amount: number;
  categoryId: string;
  method: PayMethod;
  freq: Freq;
  /** 다음 예정일 'YYYY-MM-DD' (= 기록 시 recurringOccurrence) */
  date: string;
  /** 예정일이 지났고 기록하지 않음 */
  overdue: boolean;
}

type Recorded = Pick<TransactionRecord, 'recurringRuleId' | 'recurringOccurrence'>;

/** 규칙마다 1건. 정렬 = 다음 예정일 가까운 순(지난 미기록이 자연스럽게 가장 위), 같은 날은 거래명 순. */
export function schedule(rules: RecurringRuleRecord[], txs: Recorded[], today: string): ScheduledPayment[] {
  const byRule = new Map<string, Set<string>>();
  for (const t of txs) {
    if (!t.recurringRuleId || !t.recurringOccurrence) continue;
    const s = byRule.get(t.recurringRuleId) ?? new Set<string>();
    s.add(t.recurringOccurrence);
    byRule.set(t.recurringRuleId, s);
  }
  return rules
    .map((r) => {
      const date = nextOccurrence(r, byRule.get(r.id) ?? new Set());
      return { ruleId: r.id, title: r.title, amount: r.amount, categoryId: r.categoryId, method: r.method, freq: r.freq, date, overdue: date < today };
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'ko'));
}

export interface UpcomingPayments {
  /** Rule 당 1건. 지난 미기록 + 오늘 이후 이번 달 말일까지(TD-A11). 예정일 순 */
  items: ScheduledPayment[];
  count: number;
  /** items 금액 합계(KRW 정수) */
  total: number;
}

/** 알림 · Dashboard "다가오는 결제" 소비용 순수 선택자. DB 읽기는 repositories/recurringRules 의 `getUpcomingPayments(today)`. */
export function upcomingPayments(rules: RecurringRuleRecord[], txs: Recorded[], today: string): UpcomingPayments {
  const [y, m] = today.split('-').map(Number);
  const monthEnd = `${y}-${pad(m)}-${pad(daysInMonth(y, m))}`;
  const items = schedule(rules, txs, today).filter((p) => p.date <= monthEnd);
  return { items, count: items.length, total: items.reduce((s, p) => s + p.amount, 0) };
}

/** 표기: 올해 = MM.DD (요일), 아니면 YYYY.MM.DD */
export function formatDue(date: string, today: string): string {
  const [y, m, d] = date.split('-');
  return y === today.slice(0, 4) ? `${m}.${d} (${WEEKDAY_KO[weekdayOf(date)]})` : `${y}.${m}.${d}`;
}

/** 시작일 선택 즉시 보조 Text (RS7) */
export function cadenceHint(freq: Freq, startDate: string): string {
  const [, m, d] = startDate.split('-').map(Number);
  if (freq === 'weekly') return `매주 ${WEEKDAY_KO[weekdayOf(startDate)]}요일마다 예정`;
  if (freq === 'monthly') return `매월 ${d}일마다 예정${d > 28 ? ' (해당 일이 없는 달은 말일)' : ''}`;
  return `매년 ${m}월 ${d}일마다 예정${m === 2 && d === 29 ? ' (평년은 2월 28일)' : ''}`;
}
