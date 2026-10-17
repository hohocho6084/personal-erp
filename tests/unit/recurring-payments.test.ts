import { afterEach, describe, expect, it } from 'vitest';
import {
  cadenceHint, formatDue, nextOccurrence, occurrenceDate, schedule, upcomingPayments,
} from '../../src/domain/recurringPayments';
import type { RecurringRuleRecord } from '../../src/platform/storage/db';
import { db } from '../../src/platform/storage/db';
import { fault } from '../../src/platform/storage/faultInjection';
import { getUpcomingPayments, recurringRulesRepo } from '../../src/platform/storage/repositories/recurringRules';
import { testHooks } from '../../src/platform/testHooks';
import { initialRuleValues, toRuleRecord, validateRule } from '../../src/modules/finance/recurring/ruleForm';

afterEach(() => testHooks.reset());

const rule = (p: Partial<RecurringRuleRecord> & Pick<RecurringRuleRecord, 'freq' | 'startDate'>): RecurringRuleRecord => ({
  id: 'r1', title: '월세', amount: 700000, categoryId: 'cat_housing', method: 'transfer', createdAt: '2020-01-01T00:00:00', ...p,
});
const none = new Set<string>();

describe('occurrenceDate 말일 처리 (AC02)', () => {
  it('매월 31일 -> 4/30, 평년 2/28, 윤년 2/29, 다음 달은 원래 지정일 기준', () => {
    const r = rule({ freq: 'monthly', startDate: '2026-01-31' });
    expect([0, 1, 2, 3, 4].map((k) => occurrenceDate(r, k))).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30', '2026-05-31']);
    expect(occurrenceDate(rule({ freq: 'monthly', startDate: '2027-12-31' }), 2)).toBe('2028-02-29');
    expect(r.startDate).toBe('2026-01-31'); // Rule 기준일 불변
  });
  it('매주 = 시작일 요일 · 매년 = 월일, 2/29 는 평년 2/28', () => {
    expect(occurrenceDate(rule({ freq: 'weekly', startDate: '2026-09-07' }), 3)).toBe('2026-09-28');
    const y = rule({ freq: 'yearly', startDate: '2024-02-29' });
    expect([0, 1, 2, 3, 4].map((k) => occurrenceDate(y, k))).toEqual(['2024-02-29', '2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29']);
  });
});

describe('nextOccurrence 추적 (AC03 AC12 TD-A10)', () => {
  it('과거 시작일 = 등록일 이전 회차는 쌓이지 않는다', () => {
    const r = rule({ freq: 'monthly', startDate: '2026-01-01', createdAt: '2026-09-01T09:00:00' });
    expect(nextOccurrence(r, none)).toBe('2026-09-01');
    expect(nextOccurrence(r, new Set(['2026-09-01']))).toBe('2026-10-01');
  });
  it('가장 이른 미기록 1건만, 기록하면 다음 회차로', () => {
    const r = rule({ freq: 'weekly', startDate: '2026-09-07', createdAt: '2026-09-01T09:00:00' });
    expect(nextOccurrence(r, none)).toBe('2026-09-07');
    expect(nextOccurrence(r, new Set(['2026-09-07', '2026-09-14']))).toBe('2026-09-21');
  });
  it('시작일이 등록일보다 미래면 시작일부터', () => {
    expect(nextOccurrence(rule({ freq: 'yearly', startDate: '2027-03-14', createdAt: '2026-09-01T09:00:00' }), none)).toBe('2027-03-14');
  });
  it('아주 오래된 시작일도 빠르게 계산한다', () => {
    const r = rule({ freq: 'weekly', startDate: '2000-01-03', createdAt: '2026-09-01T09:00:00' });
    expect(nextOccurrence(r, none) >= '2026-09-01').toBe(true);
  });
});

describe('schedule · upcomingPayments (AC01 AC12)', () => {
  const rules = [
    rule({ id: 'a', title: '넷플릭스', amount: 17000, freq: 'monthly', startDate: '2026-08-05', createdAt: '2026-09-01T09:00:00' }),
    rule({ id: 'b', title: '도시락', amount: 45000, freq: 'weekly', startDate: '2026-09-07', createdAt: '2026-09-01T09:00:00' }),
    rule({ id: 'c', title: '보험', amount: 820000, freq: 'yearly', startDate: '2025-03-14', createdAt: '2026-09-01T09:00:00' }),
  ];
  const txs = [
    { recurringRuleId: 'b', recurringOccurrence: '2026-09-07' },
    { recurringRuleId: 'b', recurringOccurrence: '2026-09-14' },
    { recurringRuleId: 'b', recurringOccurrence: '2026-09-21' },
    { recurringRuleId: 'a', recurringOccurrence: '2026-09-05' },
    { recurringRuleId: undefined, recurringOccurrence: undefined },
  ];
  it('지난 미기록이 맨 위, 날짜 순', () => {
    const s = schedule(rules, txs, '2026-09-29');
    expect(s.map((x) => [x.ruleId, x.date, x.overdue])).toEqual([
      ['b', '2026-09-28', true],
      ['a', '2026-10-05', false],
      ['c', '2027-03-14', false],
    ]);
  });
  it('getUpcoming = Rule 당 1건 · 이번 달 말일까지 + 지난 미기록 · 합계', () => {
    const u = upcomingPayments(rules, txs, '2026-09-29');
    expect(u.items.map((x) => x.ruleId)).toEqual(['b']);
    expect(u.count).toBe(1);
    expect(u.total).toBe(45000);
    const u2 = upcomingPayments(rules, txs, '2026-10-01');
    expect(u2.items.map((x) => x.ruleId)).toEqual(['b', 'a']);
    expect(u2.total).toBe(62000);
  });
  it('규칙 0개', () => {
    expect(upcomingPayments([], [], '2026-09-29')).toEqual({ items: [], count: 0, total: 0 });
  });
});

describe('표기 (AC02)', () => {
  it('올해 = MM.DD (요일), 아니면 YYYY.MM.DD', () => {
    expect(formatDue('2026-10-01', '2026-09-29')).toBe('10.01 (목)');
    expect(formatDue('2027-03-14', '2026-09-29')).toBe('2027.03.14');
  });
  it('보조 Text', () => {
    expect(cadenceHint('monthly', '2026-01-01')).toBe('매월 1일마다 예정');
    expect(cadenceHint('weekly', '2026-01-01')).toBe('매주 목요일마다 예정');
    expect(cadenceHint('yearly', '2026-03-14')).toBe('매년 3월 14일마다 예정');
    expect(cadenceHint('monthly', '2026-01-31')).toContain('말일');
  });
});

describe('Rule Form 검증 (AC07)', () => {
  it('필수 누락 · 금액 0', () => {
    const e = validateRule(initialRuleValues());
    expect(Object.keys(e).sort()).toEqual(['amount', 'category', 'freq', 'method', 'startDate', 'title']);
    const z = validateRule({ ...initialRuleValues(), title: 'a', amount: '0', categoryId: 'c', method: 'cash', freq: 'weekly', startDate: '2026.09.01' });
    expect(z).toEqual({ amount: '0보다 큰 금액을 입력해주세요.' });
  });
  it('Record 변환 · 수정 Prefill 왕복', () => {
    const r = rule({ freq: 'monthly', startDate: '2026-01-01' });
    const v = initialRuleValues(r);
    expect(validateRule(v)).toEqual({});
    expect(toRuleRecord(v, { id: r.id, createdAt: r.createdAt })).toEqual(r);
  });
});

describe('recurringRulesRepo (AC13)', () => {
  it('저장 · 삭제 후에도 기록한 거래는 유지', async () => {
    await recurringRulesRepo.save(rule({ freq: 'monthly', startDate: '2026-01-01' }));
    await db.transactions.put({
      id: 't1', type: 'expense', title: '월세', amount: 1, categoryId: 'c', date: '2026-09-01', method: 'cash',
      recurringRuleId: 'r1', recurringOccurrence: '2026-09-01', createdAt: '', updatedAt: '',
    });
    expect((await getUpcomingPayments('2026-09-29')).count).toBe(1);
    await recurringRulesRepo.remove('r1');
    expect(await db.recurringRules.count()).toBe(0);
    expect(await db.transactions.count()).toBe(1);
    expect((await getUpcomingPayments('2026-09-29')).items).toEqual([]);
  });
  it('쓰기 Fault 면 저장하지 않는다', async () => {
    fault.set({ target: 'recurringRules.write', mode: 'fail' });
    await expect(recurringRulesRepo.save(rule({ freq: 'weekly', startDate: '2026-01-01' }))).rejects.toThrow();
    expect(await db.recurringRules.count()).toBe(0);
  });
});
