import { applyFault } from '../faultInjection';
import { db, type CategoryRecord, type RecurringRuleRecord, type TransactionRecord } from '../db';
import { upcomingPayments, type UpcomingPayments } from '../../../domain/recurringPayments';
import { todayStr } from '../../../domain/dates';

export interface RecurringSnapshot {
  rules: RecurringRuleRecord[];
  /** 반복 결제에서 생성된 거래만(회차 기록 판정용) */
  recorded: TransactionRecord[];
  categories: CategoryRecord[];
}

async function readRecorded(): Promise<Pick<TransactionRecord, 'recurringRuleId' | 'recurringOccurrence'>[]> {
  return (await db.transactions.toArray()).filter((t) => t.recurringRuleId);
}

export const recurringRulesRepo = {
  /** 4-5 화면의 읽기 묶음. Dexie 질의를 먼저 시작해 liveQuery 가 추적하게 한다. */
  async snapshot(): Promise<RecurringSnapshot> {
    const query = Promise.all([db.recurringRules.toArray(), db.transactions.toArray(), db.categories.toArray()]);
    await applyFault('recurringRules.read');
    const [rules, txs, categories] = await query;
    return { rules, recorded: txs.filter((t) => t.recurringRuleId), categories };
  },
  async save(rule: RecurringRuleRecord): Promise<void> {
    await applyFault('recurringRules.write');
    await db.recurringRules.put(rule);
  },
  /** Rule 만 삭제한다. 이미 기록한 거래는 유지된다. */
  async remove(id: string): Promise<void> {
    await applyFault('recurringRules.write');
    await db.recurringRules.delete(id);
  },
};

/** 알림 · Dashboard 가 쓰는 "다가오는 결제" (Rule 당 1건 + 합계). today 기본값 = 현재 시계의 오늘. */
export async function getUpcomingPayments(today: string = todayStr()): Promise<UpcomingPayments> {
  await applyFault('recurringRules.read');
  const [rules, recorded] = await Promise.all([db.recurringRules.toArray(), readRecorded()]);
  return upcomingPayments(rules, recorded, today);
}
