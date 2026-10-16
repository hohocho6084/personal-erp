import { WEEKDAY_KO } from '../../../domain/dates';
import type { EventRecord } from '../../../platform/storage/db';

export type RepeatRule = NonNullable<EventRecord['repeat']>;

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** "매주 월·목, 12/31까지" 형태의 요약. 날짜의 연도가 다르면 연도를 붙인다. */
export function repeatSummary(rule: RepeatRule | undefined, date: string): string {
  if (!rule) return '반복 안 함';
  const [y, m, d] = date.split('-').map(Number);
  let base: string;
  if (rule.freq === 'daily') base = '매일';
  else if (rule.freq === 'weekly') {
    const days = rule.weekdays?.length ? rule.weekdays : [new Date(y, m - 1, d).getDay()];
    base = `매주 ${WEEK_ORDER.filter((w) => days.includes(w)).map((w) => WEEKDAY_KO[w]).join('·')}`;
  } else if (rule.freq === 'monthly') base = `매월 ${d}일`;
  else base = `매년 ${m}/${d}`;
  if (!rule.until) return base;
  const [uy, um, ud] = rule.until.split('-').map(Number);
  return `${base}, ${uy === y ? '' : `${uy}/`}${um}/${ud}까지`;
}

export { WEEK_ORDER };
