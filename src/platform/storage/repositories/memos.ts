import { applyFault } from '../faultInjection';
import { db, type MemoRecord } from '../db';

export const memosRepo = {
  /** 전체 목록. Dexie 질의를 먼저 시작해 liveQuery 가 추적하게 한다. */
  async list(): Promise<MemoRecord[]> {
    const query = db.memos.toArray();
    await applyFault('memos.read');
    return query;
  },
  async get(id: string): Promise<MemoRecord | undefined> {
    await applyFault('memos.read');
    return db.memos.get(id);
  },
  /** 추가 · 수정 · 체크 · 복원(Undo)에 공통으로 쓴다. */
  async save(row: MemoRecord): Promise<void> {
    await applyFault('memos.write');
    await db.memos.put(row);
  },
  async remove(id: string): Promise<void> {
    await applyFault('memos.write');
    await db.memos.delete(id);
  },
};
