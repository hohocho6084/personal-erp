import type { EventRecord } from '../platform/storage/db';
import { addDays, daysInMonth, parseDateStr, weekdayOf } from './dates';

// 반복 일정 전개 엔진 (TD §8). Month/Day/Dashboard/알림/검색이 모두 이 함수를 쓴다.
export interface Occurrence {
  eventId: string;
  date: string;
  event: EventRecord;
}

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (y: number, m1: number, d: number) => `${y}-${pad(m1)}-${pad(d)}`;

/** start~end(포함) 범위의 회차. until 포함, exdates 제외. */
export function expand(event: EventRecord, rangeStart: string, rangeEnd: string): Occurrence[] {
  const out: Occurrence[] = [];
  const skip = new Set(event.exdates);
  const push = (date: string) => {
    if (date < rangeStart || date > rangeEnd || date < event.date) return;
    if (event.repeat?.until && date > event.repeat.until) return;
    if (skip.has(date)) return;
    out.push({ eventId: event.id, date, event });
  };

  const rep = event.repeat;
  if (!rep) {
    push(event.date);
    return out;
  }
  const from = rangeStart > event.date ? rangeStart : event.date;
  let to = rangeEnd;
  if (rep.until && rep.until < to) to = rep.until;
  if (from > to) return out;

  if (rep.freq === 'daily') {
    for (let d = from; d <= to; d = addDays(d, 1)) push(d);
  } else if (rep.freq === 'weekly') {
    const days = rep.weekdays?.length ? rep.weekdays : [weekdayOf(event.date)];
    for (let d = from; d <= to; d = addDays(d, 1)) if (days.includes(weekdayOf(d))) push(d);
  } else {
    const [, om, od] = event.date.split('-').map(Number);
    const a = parseDateStr(from);
    const b = parseDateStr(to);
    if (rep.freq === 'monthly') {
      for (let y = a.getFullYear(), m = a.getMonth() + 1; ymd(y, m, 1) <= to; m === 12 ? ((m = 1), y++) : m++) {
        push(ymd(y, m, Math.min(od, daysInMonth(y, m))));
      }
    } else {
      for (let y = a.getFullYear(); y <= b.getFullYear(); y++) {
        // 평년 2/29 -> 2/28, 지정일이 없으면 말일
        push(ymd(y, om, Math.min(od, daysInMonth(y, om))));
      }
    }
  }
  return out;
}

/** 여러 일정의 회차를 날짜별로 묶고 종일 -> 시작시각 -> 제목 순으로 정렬한다. */
export function occurrencesByDate(
  events: EventRecord[],
  rangeStart: string,
  rangeEnd: string,
): Map<string, Occurrence[]> {
  const map = new Map<string, Occurrence[]>();
  for (const ev of events) {
    for (const o of expand(ev, rangeStart, rangeEnd)) {
      const list = map.get(o.date);
      if (list) list.push(o);
      else map.set(o.date, [o]);
    }
  }
  for (const list of map.values()) list.sort(compareOccurrence);
  return map;
}

export function compareOccurrence(a: Occurrence, b: Occurrence): number {
  if (a.event.allDay !== b.event.allDay) return a.event.allDay ? -1 : 1;
  const ta = a.event.startTime ?? '';
  const tb = b.event.startTime ?? '';
  return ta.localeCompare(tb) || a.event.title.localeCompare(b.event.title);
}
