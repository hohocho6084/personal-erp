import { now } from '../platform/clock';

const pad = (n: number) => String(n).padStart(2, '0');

/** Date -> 'YYYY-MM-DD' (로컬 기준, TimeZone 변환 없음) */
export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Date -> 'HH:mm' */
export function toTimeStr(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 'YYYY-MM-DD' -> Date (로컬 자정) */
export function parseDateStr(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayStr(): string {
  return toDateStr(now());
}

/** 엄격한 'YYYY-MM-DD' 검증(존재하지 않는 날짜는 null). */
export function validDateStr(s: string | null | undefined): string | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  return toDateStr(parseDateStr(s)) === s ? s : null;
}

/** 엄격한 'YYYY-MM' 검증. */
export function validMonthStr(s: string | null | undefined): string | null {
  if (!s || !/^\d{4}-(0[1-9]|1[0-2])$/.test(s)) return null;
  return Number(s.slice(0, 4)) < 1000 ? null : s;
}

export function addDays(s: string, n: number): string {
  const [y, m, d] = s.split('-').map(Number);
  return toDateStr(new Date(y, m - 1, d + n));
}

export function monthOf(dateStr: string): string {
  return dateStr.slice(0, 7);
}

/** 'YYYY-MM' + n개월 */
export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function daysInMonth(y: number, m1: number): number {
  return new Date(y, m1, 0).getDate();
}

/** 0=일 … 6=토 */
export function weekdayOf(dateStr: string): number {
  return parseDateStr(dateStr).getDay();
}

/** 월 Grid가 그리는 날짜들(주 단위, 주 시작일 반영). */
export function monthGrid(month: string, weekStart: 'mon' | 'sun'): string[] {
  const first = `${month}-01`;
  const offset = (weekdayOf(first) - (weekStart === 'mon' ? 1 : 0) + 7) % 7;
  const [y, m] = month.split('-').map(Number);
  const total = Math.ceil((offset + daysInMonth(y, m)) / 7) * 7;
  const start = addDays(first, -offset);
  return Array.from({ length: total }, (_, i) => addDays(start, i));
}

export const WEEKDAY_KO = ['일', '월', '화', '수', '목', '금', '토'];
