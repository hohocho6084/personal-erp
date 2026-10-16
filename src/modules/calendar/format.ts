import { WEEKDAY_KO, parseDateStr } from '../../domain/dates';
import type { Occurrence } from '../../domain/recurrence';

export function monthLabel(month: string, short = false): string {
  const [y, m] = month.split('-').map(Number);
  return short ? `${y}. ${m}` : `${y}년 ${m}월`;
}

export function dayLabel(date: string, withWeekday = true): string {
  const [, m, d] = date.split('-').map(Number);
  const wd = WEEKDAY_KO[parseDateStr(date).getDay()];
  return withWeekday ? `${m}월 ${d}일 ${wd}요일` : `${m}월 ${d}일`;
}

export function previewText(o: Occurrence): string {
  return o.event.allDay ? `종일 · ${o.event.title}` : `${o.event.startTime ?? ''} ${o.event.title}`.trim();
}

export function timeRange(o: Occurrence): string {
  const { startTime, endTime } = o.event;
  if (o.event.allDay || !startTime) return '종일';
  return endTime ? `${startTime}–${endTime}` : startTime;
}
