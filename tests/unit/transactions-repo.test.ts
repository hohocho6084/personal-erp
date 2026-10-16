import { afterEach, describe, expect, it } from 'vitest';
import { db, type TransactionRecord } from '../../src/platform/storage/db';
import { fault } from '../../src/platform/storage/faultInjection';
import { transactionsRepo } from '../../src/platform/storage/repositories/transactions';
import { testHooks } from '../../src/platform/testHooks';

afterEach(() => testHooks.reset());

const tx: TransactionRecord = {
  id: 'a', type: 'expense', title: '스타벅스', amount: 5500, categoryId: 'cat_food', date: '2026-09-16',
  method: 'credit', receiptId: 'r1', createdAt: '', updatedAt: '',
};
const receipt = { id: 'r1', blob: new Blob(['x']), mime: 'image/png', name: 'r', size: 1, createdAt: '' };
const memo = { id: 'm1', body: '메모', isTask: false, done: false, linkedTransactionId: 'a', createdAt: '', updatedAt: '' };

describe('transactionsRepo 삭제/Undo (AC14-16)', () => {
  it('삭제 → 복원: 거래 · 연결 메모 복원, 영수증은 확정 전까지 유지', async () => {
    await testHooks.seed({ transactions: [tx], receipts: [receipt], memos: [memo] });
    const snap = await transactionsRepo.remove('a');
    expect(snap?.linkedMemoIds).toEqual(['m1']);
    expect(await db.transactions.count()).toBe(0);
    expect((await db.memos.get('m1'))?.linkedTransactionId).toBeUndefined();
    expect(await db.receipts.count()).toBe(1);
    await transactionsRepo.restore(snap!);
    expect(await db.transactions.get('a')).toMatchObject({ title: '스타벅스' });
    expect((await db.memos.get('m1'))?.linkedTransactionId).toBe('a');
    expect(await db.receipts.count()).toBe(1);
  });

  it('확정(finalize) 시 영수증 삭제, 없는 거래는 null', async () => {
    await testHooks.seed({ transactions: [tx], receipts: [receipt] });
    const snap = await transactionsRepo.remove('a');
    await transactionsRepo.finalize(snap!);
    expect(await db.receipts.count()).toBe(0);
    expect(await transactionsRepo.remove('nope')).toBeNull();
  });

  it('orphan sweep: 참조 없는 영수증만 삭제 (TD-A25)', async () => {
    await testHooks.seed({ transactions: [tx], receipts: [receipt, { ...receipt, id: 'r2' }] });
    await transactionsRepo.sweepOrphanReceipts();
    expect((await db.receipts.toArray()).map((r) => r.id)).toEqual(['r1']);
  });

  it('쓰기 장애 시 거래는 그대로', async () => {
    await testHooks.seed({ transactions: [tx] });
    fault.set({ target: 'transactions.write', mode: 'fail' });
    await expect(transactionsRepo.remove('a')).rejects.toThrow();
    expect(await db.transactions.count()).toBe(1);
  });
});
