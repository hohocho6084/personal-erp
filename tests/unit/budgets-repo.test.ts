import { afterEach, describe, expect, it } from 'vitest';
import { budgetForMonth } from '../../src/domain/budget';
import { db } from '../../src/platform/storage/db';
import { fault } from '../../src/platform/storage/faultInjection';
import { budgetsRepo } from '../../src/platform/storage/repositories/budgets';
import { testHooks } from '../../src/platform/testHooks';

afterEach(() => testHooks.reset());

describe('budgetsRepo.setFrom 월 적용 모델 (AC07)', () => {
  it('9월 수정은 소급되지 않고 10월 이후로 이어진다', async () => {
    await testHooks.seed({ budgets: [{ effectiveMonth: '2026-01', amount: 2_000_000 }] });
    await budgetsRepo.setFrom('2026-09', 3_000_000);
    const all = await db.budgets.toArray();
    expect(budgetForMonth(all, '2026-08')).toBe(2_000_000);
    expect(budgetForMonth(all, '2026-09')).toBe(3_000_000);
    expect(budgetForMonth(all, '2026-10')).toBe(3_000_000);
    expect(budgetForMonth(all, '2027-03')).toBe(3_000_000);
  });

  it('같은 달 재수정은 덮어쓴다(Record 1개)', async () => {
    await budgetsRepo.setFrom('2026-09', 1_000_000);
    await budgetsRepo.setFrom('2026-09', 1_500_000);
    expect(await db.budgets.count()).toBe(1);
    expect(budgetForMonth(await db.budgets.toArray(), '2026-09')).toBe(1_500_000);
  });

  it('최초 설정 이전 월은 미설정', async () => {
    await budgetsRepo.setFrom('2026-09', 1_000_000);
    expect(budgetForMonth(await db.budgets.toArray(), '2026-08')).toBeNull();
  });

  it('쓰기 Fault 면 저장하지 않는다', async () => {
    fault.set({ target: 'budgets.write', mode: 'fail' });
    await expect(budgetsRepo.setFrom('2026-09', 1)).rejects.toThrow();
    expect(await db.budgets.count()).toBe(0);
  });
});
