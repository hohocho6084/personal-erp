import { WEEKDAY_KO, parseDateStr } from './dates';
import { formatSigned } from './money';
import type { EventRecord, TransactionRecord } from '../platform/storage/db';

// 6-2 메모 ↔ 일정/거래 연결의 순수 규칙(MEMO1 6-2 S6 S9 · 6-2-1 C1–C5, TD §11.2).
const md = (date: string): string => {
  const [, m, d] = date.split('-').map(Number);
  return `${m}/${d}`;
};
const wd = (date: string): string => WEEKDAY_KO[parseDateStr(date).getDay()];
const dotted = (date: string): string => date.replaceAll('-', '.');

/** 연결 요약: "9/18 (목) 치과 진료" */
export const eventSummary = (e: Pick<EventRecord, 'date' | 'title'>): string => `${md(e.date)} (${wd(e.date)}) ${e.title}`;
/** 6-1 Mobile 에서도 같은 요약을 쓴다 */
export const eventDateLabel = (e: Pick<EventRecord, 'date'>): string => dotted(e.date);
/** 거래 요약: "스타벅스 −₩5,500" */
export const txSummary = (t: Pick<TransactionRecord, 'type' | 'title' | 'amount'>): string => `${t.title} ${formatSigned(t.type, t.amount)}`;
/** 6-2-1 일정 Row 의 날짜 · 시간: "2026.09.18 (목) 10:00" / "2026.03.12 (목) 종일" */
export const eventWhen = (e: Pick<EventRecord, 'date' | 'allDay' | 'startTime'>): string =>
  `${dotted(e.date)} (${wd(e.date)}) ${e.allDay || !e.startTime ? '종일' : e.startTime}`;

const norm = (s: string): string => s.trim().toLowerCase();

/** 일정 제목 부분 일치(대소문자 무시) · 날짜 최신순. 입력은 Regex 가 아닌 문자열로 비교한다. */
export function searchEvents(events: EventRecord[], q: string): EventRecord[] {
  const n = norm(q);
  return events
    .filter((e) => !n || e.title.toLowerCase().includes(n))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.startTime ?? '').localeCompare(a.startTime ?? ''));
}

/** 거래명 부분 일치(대소문자 무시) · 날짜 최신순 */
export function searchTransactions(txs: TransactionRecord[], q: string): TransactionRecord[] {
  const n = norm(q);
  return txs.filter((t) => !n || t.title.toLowerCase().includes(n)).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}
