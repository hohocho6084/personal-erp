import { addDays, toDateStr, toTimeStr, weekdayOf } from './dates';

// 메일 표시 범위 규칙 (MAIL1 표시 범위 · TD §10). Provider 밖에 둔다.
// 안 읽음 = 기간 제한 없음 · 읽음 = 수신일 기준 최근 7일(오늘 포함, 7일 전 날짜까지) · 전체 = 합집합 · 수신 최신순.
export type MailFilter = 'all' | 'unread' | 'read';
export const MAIL_READ_WINDOW_DAYS = 7;

export interface MailLike {
  receivedAt: string;
  read: boolean;
}

export function parseMailFilter(v: string | null | undefined): MailFilter {
  return v === 'unread' || v === 'read' ? v : 'all';
}

const dateOf = (iso: string) => toDateStr(new Date(iso));

/** 수신일(로컬 날짜)이 오늘 기준 최근 7일 안인가 */
export function isWithinReadWindow(receivedAt: string, now: Date): boolean {
  return dateOf(receivedAt) >= addDays(toDateStr(now), -MAIL_READ_WINDOW_DAYS);
}

export function isVisible<T extends MailLike>(m: T, now: Date): boolean {
  return !m.read || isWithinReadWindow(m.receivedAt, now);
}

/** 가시성 규칙 + Filter + 수신 최신순(안 읽음 상단 고정 없음) */
export function visibleMails<T extends MailLike>(mails: T[], filter: MailFilter, now: Date): T[] {
  return mails
    .filter((m) => isVisible(m, now))
    .filter((m) => (filter === 'all' ? true : filter === 'unread' ? !m.read : m.read))
    .sort((a, b) => new Date(b.receivedAt).getTime() - new Date(a.receivedAt).getTime());
}

export function unreadCount<T extends MailLike>(mails: T[]): number {
  return mails.filter((m) => !m.read).length;
}

/** 목록 수신 시각: 오늘 "오늘 HH:MM" · 그 외 "MM.DD" */
export function formatListTime(receivedAt: string, now: Date): string {
  const d = new Date(receivedAt);
  const ds = toDateStr(d);
  return ds === toDateStr(now) ? `오늘 ${toTimeStr(d)}` : `${ds.slice(5, 7)}.${ds.slice(8, 10)}`;
}

const DOW = ['일', '월', '화', '수', '목', '금', '토'];

/** 상세 수신 시각: "YYYY.MM.DD (요일) HH:MM" */
export function formatDetailTime(receivedAt: string): string {
  const d = new Date(receivedAt);
  const ds = toDateStr(d);
  return `${ds.replaceAll('-', '.')} (${DOW[weekdayOf(ds)]}) ${toTimeStr(d)}`;
}
