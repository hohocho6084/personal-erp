import { describe, expect, it } from 'vitest';
import { deriveNotifications, NOTIFICATION_RULES, relativeDay, relativeTime, snoozeUntilFor, type NotificationInput } from '../../src/domain/notifications';
import type { EventRecord, RecurringRuleRecord } from '../../src/platform/storage/db';

const d = (s: string) => new Date(s);
const ev = (o: Partial<EventRecord>): EventRecord => ({ id: 'e1', title: '병원 예약', date: '2026-09-01', allDay: false, startTime: '11:00', endTime: '12:00', exdates: [], createdAt: 't', updatedAt: 't', ...o });
const base: NotificationInput = { events: [], rules: [], transactions: [], budgets: [], snoozeUntil: {} };
const run = (o: Partial<NotificationInput>, now: string) => deriveNotifications({ ...base, ...o }, d(now));
const rule = (o: Partial<RecurringRuleRecord> = {}): RecurringRuleRecord => ({ id: 'r1', title: '카드 대금', amount: 560320, categoryId: 'c', method: 'credit', freq: 'monthly', startDate: '2026-09-04', createdAt: '2026-08-01T00:00:00', ...o });

describe('NOTIFICATION_RULES 기본값 (TD-A01)', () => {
  it('상수', () => {
    expect(NOTIFICATION_RULES).toMatchObject({ eventLeadMinutes: 1440, eventEndedMinutes: 1440, paymentLeadDays: 7, budgetThresholdPct: 90, snoozeTime: '08:00' });
  });
});

describe('일정 알림 경계', () => {
  it('시작 24시간 이내(미래): 정확히 24h 포함, 24h 1분 초과 제외, 시작 순간 제외', () => {
    expect(run({ events: [ev({})] }, '2026-08-31T11:00')).toHaveLength(1);
    expect(run({ events: [ev({})] }, '2026-08-31T10:59')).toHaveLength(0);
    expect(run({ events: [ev({})] }, '2026-09-01T10:50')[0].label).toBe('10분 뒤 · 병원 예약');
    expect(run({ events: [ev({})] }, '2026-09-01T11:00')).toHaveLength(0);
    expect(run({ events: [ev({})] }, '2026-09-01T11:30')).toHaveLength(0); // 진행 중
  });
  it('종료 후 24시간 이내: 정확히 24h 포함, 초과 제외', () => {
    const e = ev({ title: '스터디 모임' });
    expect(run({ events: [e] }, '2026-09-01T12:00')[0].kind).toBe('event-ended');
    expect(run({ events: [e] }, '2026-09-02T12:00')).toHaveLength(1);
    expect(run({ events: [e] }, '2026-09-02T12:01')).toHaveLength(0);
    expect(run({ events: [e] }, '2026-09-02T09:00')[0].label).toBe('어제 · 스터디 모임 종료');
  });
  it('반복 일정 회차와 제외 날짜', () => {
    const r = ev({ date: '2026-08-01', repeat: { freq: 'daily' } });
    expect(run({ events: [r] }, '2026-09-01T10:00').filter((n) => n.kind === 'event')).toHaveLength(1);
    expect(run({ events: [{ ...r, exdates: ['2026-09-01'] }] }, '2026-09-01T10:00').filter((n) => n.date === '2026-09-01' && n.kind === 'event')).toHaveLength(0);
  });
  it('일정이 삭제되면 알림도 없다', () => {
    expect(run({ events: [] }, '2026-09-01T10:50')).toHaveLength(0);
  });
});

describe('결제 알림 경계', () => {
  const at = (day: string) => run({ rules: [rule()] }, `${day}T09:00`);
  it('예정일까지 7일 이내 포함, 8일 전은 제외', () => {
    expect(at('2026-08-28')).toHaveLength(1); // 7일 전
    expect(at('2026-08-27')).toHaveLength(0); // 8일 전
    expect(at('2026-09-01')[0].label).toBe('3일 뒤 · 카드 대금 ₩560,320');
  });
  it('지난 미기록은 표시, 기록하면 다음 회차로 넘어가 사라진다', () => {
    expect(at('2026-09-05')[0].label).toBe('어제 · 카드 대금 ₩560,320');
    const recorded = [{ type: 'expense' as const, amount: 1, date: '2026-09-04', recurringRuleId: 'r1', recurringOccurrence: '2026-09-04' }];
    expect(run({ rules: [rule()], transactions: recorded }, '2026-09-05T09:00')).toHaveLength(0);
  });
  it('나중에: 숨김 → 해제 시각부터 표시', () => {
    const snoozeUntil = { 'payment:r1:2026-09-04': '2026-09-04T08:00' };
    expect(run({ rules: [rule()], snoozeUntil }, '2026-09-03T20:00')).toHaveLength(0);
    expect(run({ rules: [rule()], snoozeUntil }, '2026-09-04T07:59')).toHaveLength(0);
    expect(run({ rules: [rule()], snoozeUntil }, '2026-09-04T08:00')).toHaveLength(1);
  });
  it('snoozeUntilFor: 당일 08:00, 이미 지났으면 다음 날 08:00', () => {
    expect(snoozeUntilFor('2026-09-04', d('2026-09-01T10:00'))).toBe('2026-09-04T08:00');
    expect(snoozeUntilFor('2026-09-04', d('2026-09-04T09:00'))).toBe('2026-09-05T08:00');
    expect(snoozeUntilFor('2026-09-04', d('2026-09-06T09:00'))).toBe('2026-09-07T08:00');
  });
});

describe('예산 알림 경계', () => {
  const tx = (amount: number) => [{ type: 'expense' as const, amount, date: '2026-09-10', recurringRuleId: undefined, recurringOccurrence: undefined }];
  const b = [{ effectiveMonth: '2026-09', amount: 1000 }];
  it('89.9% 제외 · 정확히 90% 포함 · 초과 포함 · 예산 없음 제외', () => {
    expect(run({ budgets: b, transactions: tx(899) }, '2026-09-10T09:00')).toHaveLength(0);
    const n = run({ budgets: b, transactions: tx(900) }, '2026-09-10T09:00');
    expect(n).toHaveLength(1);
    expect(n[0].label).toBe('예산 90% 사용');
    expect(n[0].detail).toBe('남은 기간 20일');
    expect(run({ budgets: b, transactions: tx(1200) }, '2026-09-10T09:00')[0].label).toBe('예산 초과 ₩200');
    expect(run({ transactions: tx(5000) }, '2026-09-10T09:00')).toHaveLength(0);
  });
  it('수입과 다른 달 지출은 사용률에 넣지 않는다', () => {
    const t = [{ type: 'income' as const, amount: 999, date: '2026-09-10' }, { type: 'expense' as const, amount: 999, date: '2026-08-31' }];
    expect(run({ budgets: b, transactions: t }, '2026-09-10T09:00')).toHaveLength(0);
  });
});

describe('정렬', () => {
  it('다가오는 일정·결제(가까운 순) → 예산 → 지난 항목(최근 순)', () => {
    const n = run(
      {
        events: [ev({ id: 'a', title: '곧', startTime: '11:00' }), ev({ id: 'b', title: '어제 일정', date: '2026-08-31', startTime: '15:00', endTime: '16:00' })],
        rules: [rule()],
        budgets: [{ effectiveMonth: '2026-09', amount: 100 }],
        transactions: [{ type: 'expense', amount: 95, date: '2026-09-01' }],
      },
      '2026-09-01T10:50',
    );
    expect(n.map((x) => x.kind)).toEqual(['event', 'payment', 'budget', 'event-ended']);
  });
});

describe('상대 시간', () => {
  it('분 · 시간 · 날짜', () => {
    expect(relativeTime(d('2026-09-01T11:00'), d('2026-09-01T10:50'))).toBe('10분 뒤');
    expect(relativeTime(d('2026-09-01T13:00'), d('2026-09-01T10:00'))).toBe('3시간 뒤');
    expect(relativeTime(d('2026-09-02T09:00'), d('2026-09-01T20:00'))).toBe('내일');
    expect(relativeTime(d('2026-08-31T23:00'), d('2026-09-01T10:00'))).toBe('어제');
    expect(relativeTime(d('2026-09-01T10:30'), d('2026-09-01T11:00'))).toBe('30분 전');
  });
  it('날짜', () => {
    const now = d('2026-09-01T09:00');
    expect([relativeDay('2026-09-01', now), relativeDay('2026-09-02', now), relativeDay('2026-09-04', now), relativeDay('2026-08-31', now), relativeDay('2026-08-29', now)]).toEqual(['오늘', '내일', '3일 뒤', '어제', '3일 전']);
  });
});
