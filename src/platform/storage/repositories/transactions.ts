import { applyFault } from '../faultInjection';
import { newId } from '../../ids';
import { db, type BudgetRecord, type CategoryRecord, type TransactionRecord } from '../db';

export interface FinanceSnapshot {
  transactions: TransactionRecord[];
  categories: CategoryRecord[];
  budgets: BudgetRecord[];
}

/** 삭제 직전 Snapshot(TD-D16). 메모의 연결은 그대로 둔다(MEMO1 State D: "삭제된 거래"로 표시) — Undo 시 거래만 복원하면 연결이 다시 유효해진다. 영수증 Blob 은 확정(finalize) 전까지 DB 에 그대로 둔다. */
export interface DeletedTx {
  tx: TransactionRecord;
}

export interface SaveTxInput {
  tx: TransactionRecord;
  /** 새로 첨부한 영수증(교체 포함). 있으면 tx.receiptId 는 새 id 로 바뀐다. */
  newReceipt?: File;
  /** 이번 저장으로 더는 참조하지 않는 이전 영수증(교체·제거) */
  dropReceiptId?: string;
}

export const transactionsRepo = {
  /** 거래 생성/수정 + 영수증 추가·교체·제거를 한 Transaction 으로(TD-D15). */
  async save(input: SaveTxInput): Promise<TransactionRecord> {
    await applyFault('transactions.write');
    return db.transaction('rw', db.transactions, db.receipts, async () => {
      const tx = { ...input.tx };
      if (input.newReceipt) {
        const f = input.newReceipt;
        const id = newId();
        await db.receipts.put({ id, blob: f, mime: f.type, name: f.name, size: f.size, createdAt: tx.updatedAt });
        tx.receiptId = id;
      }
      await db.transactions.put(tx);
      if (input.dropReceiptId && input.dropReceiptId !== tx.receiptId) await db.receipts.delete(input.dropReceiptId);
      return tx;
    });
  },
  /** 목록 화면의 읽기 묶음. Dexie 질의를 먼저 시작해 liveQuery 가 추적하게 한다. */
  async snapshot(): Promise<FinanceSnapshot> {
    const query = Promise.all([db.transactions.toArray(), db.categories.toArray(), db.budgets.toArray()]);
    await applyFault('transactions.read');
    const [transactions, categories, budgets] = await query;
    return { transactions, categories, budgets };
  },
  /** 거래 삭제. 연결된 메모의 Link 는 남겨 둔다. 영수증은 남겨 둔다. */
  async remove(id: string): Promise<DeletedTx | null> {
    await applyFault('transactions.write');
    return db.transaction('rw', db.transactions, async () => {
      const tx = await db.transactions.get(id);
      if (!tx) return null;
      await db.transactions.delete(id);
      return { tx };
    });
  },
  /** [되돌리기]: 거래 복원. */
  async restore(s: DeletedTx): Promise<void> {
    await applyFault('transactions.write');
    await db.transactions.put(s.tx);
  },
  /** 삭제 확정: 영수증 Blob 영구 삭제. */
  async finalize(s: DeletedTx): Promise<void> {
    if (!s.tx.receiptId) return;
    try {
      await db.receipts.delete(s.tx.receiptId);
    } catch {
      /* 다음 orphan sweep 이 정리한다 */
    }
  },
  /** 시작 시 정리(TD-D16 · TD-A25): 어떤 거래도 참조하지 않는 영수증 삭제. */
  async sweepOrphanReceipts(): Promise<void> {
    try {
      const used = new Set((await db.transactions.toArray()).map((t) => t.receiptId).filter(Boolean));
      const keys = (await db.receipts.toCollection().primaryKeys()) as string[];
      const orphans = keys.filter((k) => !used.has(k));
      if (orphans.length) await db.receipts.bulkDelete(orphans);
    } catch {
      /* 다음 기회에 */
    }
  },
};
