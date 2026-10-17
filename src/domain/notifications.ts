import type { BudgetRecord, EventRecord, RecurringRuleRecord, TransactionRecord } from '../platform/storage/db';
import { budgetForMonth, budgetView } from './budget';
import { addDays, daysInMonth, monthOf, parseDateStr, toDateStr, toTimeStr } from './dates';
import { formatWon } from './money';
import { expand } from './recurrence';
import { schedule, type ScheduledPayment } from './recurringPayments';

// 알림은 저장하지 않고 현재 데이터에서 파생한다(TD-D21). 임계값은 이 상수 한 곳에서만 관리한다(TD-A01).
export const NOTIFICATION_RULES = {
  /** 일정: 시작 N분 이내(미래)이면 알림 */
  eventLeadMinutes: 24 * 60,
  /** 일정: 종료 후 N분 이내이면 "종료" 알림 */
  eventEndedMinutes: 24 * 60,
  /** 결제: 예정일까지 N일 이내(지난 미기록은 항상) */
  paymentLeadDays: 7,
  /** 예산: 사용률(지출 ÷ 예산, %)이 이 값 이상 */
  budgetThresholdPct: 90,
  /** 나중에(Snooze) 해제 시각 = 결제 당일 이 시각(로컬) */
  snoozeTime: '08:00',
} as const;

export type NotificationKind = 'event' | 'event-ended' | 'payment' | 'budget';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  /** 목록에 보이는 한 줄 ("10분 뒤 · 병원 예약") */
  label: string;
  /** 보조 Text (일정 시각 · 예산 남은 기간) */
  detail?: string;
  /** 정렬 그룹: 0 = 다가오는 일정·결제 · 1 = 예산 · 2 = 지난 일정·결제 */
  group: 0 | 1 | 2;
  /** 그룹 안 정렬 기준(ms) */
  time: number;
  eventId?: string;
  /** 일정 회차 날짜 */
  date?: string;
  payment?: ScheduledPayment;
}

export interface NotificationInput {
  events: EventRecord[];
  rules: RecurringRuleRecord[];
  transactions: Pick<TransactionRecord, 'type' | 'amount' | 'date' | 'recurringRuleId' | 'recurringOccurrence'>[];
  budgets: BudgetRecord[];
  /** 나중에 해제 시각 'YYYY-MM-DDTHH:mm' (로컬) */
  snoozeUntil: Record<string, string>;
}

const MIN = 60_000;

const at = (date: string, time = '00:00') => {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm);
};

const dayDiff = (target: string, today: string) =>
  Math.round((parseDateStr(target).getTime() - parseDateStr(today).getTime()) / 86_400_000);

const dayWord = (d: number) => (d === 0 ? '오늘' : d === 1 ? '내일' : d === -1 ? '어제' : d > 0 ? `${d}일 뒤` : `${-d}일 전`);

/** 날짜만 있는 대상(결제 예정일): 오늘 · 내일 · 어제 · N일 뒤 · N일 전 */
export function relativeDay(target: string, now: Date): string {
  return dayWord(dayDiff(target, toDateStr(now)));
}

/** 시각이 있는 대상: 1시간 미만 = N분 뒤/전, 같은 날 = N시간 뒤/전, 그 밖 = 날짜 기준(내일 · 어제 · N일 뒤) */
export function relativeTime(target: Date, now: Date): string {
  const diff = target.getTime() - now.getTime();
  const abs = Math.abs(diff);
  const dir = diff >= 0 ? '뒤' : '전';
  if (abs < 60 * MIN) {
    const m = Math.floor(abs / MIN);
    return m === 0 ? (diff >= 0 ? '곧' : '방금') : `${m}분 ${dir}`;
  }
  const t = toDateStr(target);
  const today = toDateStr(now);
  if (t === today) return `${Math.floor(abs / (60 * MIN))}시간 ${dir}`;
  return dayWord(dayDiff(t, today));
}

/** 나중에: 결제 당일 08:00(로컬). 이미 지났으면 다음 날 08:00. */
export function snoozeUntilFor(paymentDate: string, now: Date): string {
  const candidate = `${paymentDate}T${NOTIFICATION_RULES.snoozeTime}`;
  return candidate > nowKey(now) ? candidate : `${addDays(toDateStr(now), 1)}T${NOTIFICATION_RULES.snoozeTime}`;
}

const nowKey = (now: Date) => `${toDateStr(now)}T${toTimeStr(now)}`;

function eventNotifications(events: EventRecord[], now: Date): AppNotification[] {
  const today = toDateStr(now);
  const out: AppNotification[] = [];
  for (const ev of events) {
    for (const occ of expand(ev, addDays(today, -2), addDays(today, 2))) {
      const timed = !ev.allDay && !!ev.startTime;
      const start = at(occ.date, timed ? ev.startTime : '00:00');
      const end = timed ? at(occ.date, ev.endTime && ev.endTime > ev.startTime! ? ev.endTime : ev.startTime) : at(addDays(occ.date, 1));
      const until = start.getTime() - now.getTime();
      const since = now.getTime() - end.getTime();
      const base = { eventId: ev.id, date: occ.date };
      if (until > 0 && until <= NOTIFICATION_RULES.eventLeadMinutes * MIN) {
        out.push({ ...base, id: `event:${ev.id}:${occ.date}:start`, kind: 'event', label: `${relativeTime(start, now)} · ${ev.title}`, detail: timed ? ev.startTime : '종일', group: 0, time: start.getTime() });
      } else if (since >= 0 && since <= NOTIFICATION_RULES.eventEndedMinutes * MIN) {
        out.push({ ...base, id: `event:${ev.id}:${occ.date}:end`, kind: 'event-ended', label: `${relativeTime(end, now)} · ${ev.title} 종료`, group: 2, time: end.getTime() });
      }
    }
  }
  return out;
}

function paymentNotifications(input: NotificationInput, now: Date): AppNotification[] {
  const today = toDateStr(now);
  const key = nowKey(now);
  return schedule(input.rules, input.transactions, today)
    .filter((p) => dayDiff(p.date, today) <= NOTIFICATION_RULES.paymentLeadDays)
    .map((p) => ({ p, id: `payment:${p.ruleId}:${p.date}` }))
    .filter(({ id }) => !(input.snoozeUntil[id] && key < input.snoozeUntil[id]))
    .map(({ p, id }): AppNotification => ({
      id,
      kind: 'payment',
      label: `${relativeDay(p.date, now)} · ${p.title} ${formatWon(p.amount)}`,
      group: p.date < today ? 2 : 0,
      time: at(p.date).getTime(),
      payment: p,
    }));
}

function budgetNotification(input: NotificationInput, now: Date): AppNotification[] {
  const today = toDateStr(now);
  const month = monthOf(today);
  const budget = budgetForMonth(input.budgets, month);
  if (budget === null) return [];
  const spent = input.transactions.reduce((s, t) => (t.type === 'expense' && t.date.startsWith(month) ? s + t.amount : s), 0);
  // 정수 비교(부동소수점 경계 방지): spent / budget >= threshold
  if (spent * 100 < budget * NOTIFICATION_RULES.budgetThresholdPct) return [];
  const view = budgetView(spent, budget);
  if (view.kind !== 'set') return [];
  const [y, m, d] = today.split('-').map(Number);
  const left = daysInMonth(y, m) - d;
  return [
    {
      id: `budget:${month}`,
      kind: 'budget',
      label: view.state === 'over' ? `예산 초과 ${formatWon(view.over)}` : `예산 ${view.pct}% 사용`,
      detail: `남은 기간 ${left}일`,
      group: 1,
      time: now.getTime(),
    },
  ];
}

const byOrder = (a: AppNotification, b: AppNotification) => a.group - b.group || (a.group === 2 ? b.time - a.time : a.time - b.time) || a.id.localeCompare(b.id);

/** 현재 시각 기준 알림 목록. 정렬 = 다가오는 일정·결제(가까운 순) → 예산 → 지난 일정·결제(최근 순). */
export function deriveNotifications(input: NotificationInput, now: Date): AppNotification[] {
  return [...eventNotifications(input.events, now), ...paymentNotifications(input, now), ...budgetNotification(input, now)].sort(byOrder);
}

export const unreadIds = (list: AppNotification[], read: ReadonlySet<string>) => list.filter((n) => !read.has(n.id)).map((n) => n.id);
