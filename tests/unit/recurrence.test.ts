import { describe, expect, it } from 'vitest';
import { expand, occurrencesByDate } from '../../src/domain/recurrence';
import { addDays, addMonths, monthGrid, validDateStr, validMonthStr } from '../../src/domain/dates';
import { calendarFixtures } from '../../src/platform/testFixtures';
import type { EventRecord } from '../../src/platform/storage/db';

const base: EventRecord = {
  id: 'e', title: 't', date: '2026-09-01', allDay: true, exdates: [], createdAt: '', updatedAt: '',
};
const dates = (e: EventRecord, a: string, b: string) => expand(e, a, b).map((o) => o.date);

describe('expand (AC14)', () => {
  it('non repeat: only in range', () => {
    expect(dates(base, '2026-09-01', '2026-09-30')).toEqual(['2026-09-01']);
    expect(dates(base, '2026-09-02', '2026-09-30')).toEqual([]);
  });
  it('daily with until (inclusive) and exdates', () => {
    const e = { ...base, repeat: { freq: 'daily' as const, until: '2026-09-04' }, exdates: ['2026-09-02'] };
    expect(dates(e, '2026-08-25', '2026-09-30')).toEqual(['2026-09-01', '2026-09-03', '2026-09-04']);
  });
  it('weekly Mon/Thu, never before start date', () => {
    const e = { ...base, repeat: { freq: 'weekly' as const, weekdays: [1, 4] } };
    expect(dates(e, '2026-08-01', '2026-09-14')).toEqual(['2026-09-03', '2026-09-07', '2026-09-10', '2026-09-14']);
  });
  it('weekly without weekdays falls back to the start weekday', () => {
    const e = { ...base, repeat: { freq: 'weekly' as const } }; // 2026-09-01 = 화
    expect(dates(e, '2026-09-01', '2026-09-20')).toEqual(['2026-09-01', '2026-09-08', '2026-09-15']);
  });
  it('monthly keeps the day, no end', () => {
    const e = { ...base, date: '2026-03-15', repeat: { freq: 'monthly' as const } };
    expect(dates(e, '2026-05-01', '2026-07-31')).toEqual(['2026-05-15', '2026-06-15', '2026-07-15']);
  });
  it('yearly', () => {
    const e = { ...base, date: '2020-09-16', repeat: { freq: 'yearly' as const } };
    expect(dates(e, '2026-01-01', '2027-12-31')).toEqual(['2026-09-16', '2027-09-16']);
  });
});

describe('expand boundaries (AC15)', () => {
  const m31 = { ...base, date: '2026-01-31', repeat: { freq: 'monthly' as const } };
  it('monthly 31 -> last day of short months (평년 2월 28, 4월 30)', () => {
    expect(dates(m31, '2026-02-01', '2026-04-30')).toEqual(['2026-02-28', '2026-03-31', '2026-04-30']);
  });
  it('monthly 31 -> 윤년 2월 29', () => {
    const e = { ...m31, date: '2028-01-31' };
    expect(dates(e, '2028-02-01', '2028-02-29')).toEqual(['2028-02-29']);
  });
  it('yearly 2/29 -> 평년 2/28', () => {
    const e = { ...base, date: '2024-02-29', repeat: { freq: 'yearly' as const } };
    expect(dates(e, '2024-01-01', '2028-12-31')).toEqual(['2024-02-29', '2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29']);
  });
  it('range crossing year end', () => {
    const e = { ...base, date: '2026-12-31', repeat: { freq: 'daily' as const } };
    expect(dates(e, '2026-12-30', '2027-01-02')).toEqual(['2026-12-31', '2027-01-01', '2027-01-02']);
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });
  it('monthly fixture counts match across a month', () => {
    const [{ events }] = [calendarFixtures['calendar-recurring']()];
    const map = occurrencesByDate(events, '2026-09-01', '2026-09-30');
    const total = [...map.values()].reduce((n, l) => n + l.length, 0);
    // 매일(9/1~9/7 중 9/3 제외 = 6) + 월목(9/3,7,10,14,17,21,24,28 = 8) + 월말정산(9/30 = 1) + 창립일(9/16 = 1)
    expect(total).toBe(16);
  });
});

describe('date helpers', () => {
  it('validators reject impossible values', () => {
    expect(validMonthStr('2026-13')).toBeNull();
    expect(validMonthStr('abc')).toBeNull();
    expect(validMonthStr('2026-09')).toBe('2026-09');
    expect(validDateStr('2026-02-30')).toBeNull();
    expect(validDateStr('0050-01-01')).toBeNull();
    expect(validDateStr('2026-09-05')).toBe('2026-09-05');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
  it('monthGrid honors week start', () => {
    const mon = monthGrid('2026-09', 'mon');
    const sun = monthGrid('2026-09', 'sun');
    expect(mon[0]).toBe('2026-08-31');
    expect(sun[0]).toBe('2026-08-30');
    expect(mon.length % 7).toBe(0);
  });
});
