import { describe, expect, it } from 'vitest';
import { formatDetailTime, formatListTime, parseMailFilter, unreadCount, visibleMails } from '../../src/domain/mailVisibility';

const NOW = new Date('2026-09-30T12:00');
const mk = (id: string, receivedAt: string, read: boolean) => ({ id, receivedAt, read });
const mails = [
  mk('u20', '2026-09-10T10:00', false),
  mk('r20', '2026-09-10T10:00', true),
  mk('r3', '2026-09-27T10:00', true),
  mk('r7', '2026-09-23T00:00', true),
  mk('r8', '2026-09-22T23:59', true),
  mk('u0', '2026-09-30T09:00', false),
];
const ids = (l: { id: string }[]) => l.map((m) => m.id);

describe('mailVisibility (AC02)', () => {
  it('전체 = 안 읽음 전체 + 최근 7일 읽음, 최신순, 안 읽음 고정 없음', () => {
    expect(ids(visibleMails(mails, 'all', NOW))).toEqual(['u0', 'r3', 'r7', 'u20']);
  });
  it('안 읽음은 기간 제한 없음', () => {
    expect(ids(visibleMails(mails, 'unread', NOW))).toEqual(['u0', 'u20']);
  });
  it('읽음 = 최근 7일 읽음만 (7일 전 날짜 포함, 8일 전 제외)', () => {
    expect(ids(visibleMails(mails, 'read', NOW))).toEqual(['r3', 'r7']);
  });
  it('unreadCount', () => {
    expect(unreadCount(visibleMails(mails, 'all', NOW))).toBe(2);
  });
  it('filter 파싱: 잘못된 값 = all', () => {
    expect(parseMailFilter('unread')).toBe('unread');
    expect(parseMailFilter('read')).toBe('read');
    expect(parseMailFilter('x')).toBe('all');
    expect(parseMailFilter(null)).toBe('all');
  });
});

describe('mail time format (AC15)', () => {
  it('자정 직전/직후', () => {
    const n = new Date('2026-09-30T00:05');
    expect(formatListTime('2026-09-29T23:59', n)).toBe('09.29');
    expect(formatListTime('2026-09-30T00:00', n)).toBe('오늘 00:00');
  });
  it('Clock 이 바뀌면 전환', () => {
    expect(formatListTime('2026-09-30T09:12', new Date('2026-10-01T00:00'))).toBe('09.30');
  });
  it('상세 포맷', () => {
    expect(formatDetailTime('2026-09-30T09:12')).toBe('2026.09.30 (수) 09:12');
  });
});
