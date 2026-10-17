import { applyFault } from '../faultInjection';
import { db } from '../db';

export const budgetsRepo = {
  /** 예산을 `month`(= 당월)부터 적용한다. 같은 월 값은 덮어쓰고 이전 월 Record 는 건드리지 않는다(소급 없음, FIN3 B5). */
  async setFrom(month: string, amount: number): Promise<void> {
    await applyFault('budgets.write');
    await db.budgets.put({ effectiveMonth: month, amount });
  },
};
