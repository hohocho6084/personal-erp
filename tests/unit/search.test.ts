import { describe, expect, it } from 'vitest';
import { expenseSummary, matches, normalizeQuery, parsePeriod, parseScope, searchEvents, searchMails, searchTransactions, searchUrl } from '../../src/domain/search';
import type { EventRecord, TransactionRecord } from '../../src/platform/storage/db';

const ev = (id: string, title: string, date: string, extra: Partial<EventRecord> = {}): EventRecord => ({
  id, title, date, allDay: false, startTime: '10:00', endTime: '11:00', exdates: [], createdAt: 't', updatedAt: 't', ...extra,
});
const tx = (id: string, title: string, date: string, extra: Partial<TransactionRecord> = {}): TransactionRecord => ({
  id, type: 'expense', title, amount: 1000, categoryId: 'cat_etc', date, method: 'cash', createdAt: id, updatedAt: 't', ...extra,
});

describe('search matching', () => {
  it('부분 일치 · 대소문자 무시 · 특수문자는 문자', () => {
    expect(matches('Dentist 치과', 'dent')).toBe(true);
    expect(matches('치과 진료', '치과')).toBe(true);
    expect(matches('a.b', '.*')).toBe(false);
    expect(matches('가(나)', '(')).toBe(true);
    expect(matches('x', '')).toBe(false);
  });
  it('normalize / parse', () => {
    expect(normalizeQuery('   ')).toBe('');
    expect(normalizeQuery(' 치과 ')).toBe('치과');
    expect(parseScope('zzz')).toBe('all');
    expect(parseScope('mail')).toBe('mail');
    expect(parsePeriod('month')).toBe('month');
    expect(parsePeriod(null)).toBe('all');
  });
  it('URL', () => {
    expect(searchUrl({ q: '치과', scope: 'all' })).toBe('/search?q=%EC%B9%98%EA%B3%BC&scope=all');
    expect(searchUrl({ q: 'a', scope: 'tx', tab: 'tx', period: 'month' })).toBe('/search?q=a&scope=tx&tab=tx&period=month');
  });
});

describe('searchEvents', () => {
  const today = '2026-09-16';
  it('반복 일정은 시리즈당 1건(가장 가까운 회차)', () => {
    const r = ev('r', '치과 정기', '2026-01-01', { repeat: { freq: 'weekly', weekdays: [3] } });
    const hits = searchEvents([r, ev('o', '치과', '2026-06-14')], '치과', today, 'all');
    expect(hits.filter((h) => h.eventId === 'r')).toHaveLength(1);
    expect(hits.find((h) => h.eventId === 'r')!.date).toBe('2026-09-16');
    expect(hits).toHaveLength(2);
  });
  it('이번 달 기간 필터', () => {
    const hits = searchEvents([ev('a', '치과', '2026-09-02'), ev('b', '치과', '2026-06-14')], '치과', today, 'month');
    expect(hits.map((h) => h.eventId)).toEqual(['a']);
  });
  it('끝난 반복(until) 일정도 가장 가까운 과거 회차 1건', () => {
    const r = ev('r', '치과', '2026-01-01', { repeat: { freq: 'daily', until: '2026-01-03' } });
    expect(searchEvents([r], '치과', today, 'all').map((h) => h.date)).toEqual(['2026-01-03']);
  });
});

describe('searchMails', () => {
  const now = new Date('2026-09-30T12:00');
  const m = (id: string, subject: string, receivedAt: string, read: boolean) => ({ id, subject, receivedAt, read });
  it('가시 범위 밖(7일 넘은 읽은 메일) 제외 · 제목만 매칭', () => {
    const r = searchMails(
      [m('u', '치과 예약', '2026-09-10T10:00', false), m('old', '치과 영수증', '2026-09-10T10:00', true), m('new', '치과 영수증', '2026-09-29T10:00', true), m('x', '회의', '2026-09-29T10:00', false)],
      '치과', now, 'all',
    );
    expect(r.map((x) => x.id)).toEqual(['new', 'u']);
  });
  it('이번 달 필터', () => {
    const r = searchMails([m('a', '치과', '2026-09-29T10:00', false), m('b', '치과', '2026-08-29T10:00', false)], '치과', now, 'month');
    expect(r.map((x) => x.id)).toEqual(['a']);
  });
});

describe('searchTransactions / summary', () => {
  it('지출만 · 최신순 · 합계는 2건 이상', () => {
    const list = searchTransactions(
      [tx('a', '치과', '2026-03-02', { amount: 120000 }), tx('b', '치과', '2026-06-14', { amount: 48000 }), tx('c', '치과 환급', '2026-06-15', { type: 'income' })],
      '치과', '2026-09-16', 'all',
    );
    expect(list.map((t) => t.id)).toEqual(['b', 'a']);
    expect(expenseSummary(list)).toEqual({ count: 2, total: 168000 });
    expect(expenseSummary(list.slice(0, 1))).toBeNull();
  });
});
