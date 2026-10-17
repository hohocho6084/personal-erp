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
  /** 저장된 메모의 연결만 바꾼다(없는 메모는 무시). 값 undefined = 연결 해제. */
  async setLink(id: string, patch: { linkedEventId?: string; linkedTransactionId?: string }): Promise<void> {
    await applyFault('memos.write');
    await db.transaction('rw', db.memos, async () => {
      const row = await db.memos.get(id);
      if (row) await db.memos.put({ ...row, ...patch });
    });
  },
  async remove(id: string): Promise<void> {
    await applyFault('memos.write');
    await db.memos.delete(id);
  },
};
