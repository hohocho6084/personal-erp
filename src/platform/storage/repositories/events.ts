import { applyFault } from '../faultInjection';
import { addDays } from '../../../domain/dates';
import { expand } from '../../../domain/recurrence';
import { db, type EventRecord } from '../db';

// 일정 조회: 반복 일정은 시작일이 범위보다 앞설 수 있으므로 "범위 끝 이전에 시작한 일정"을 모두 가져온다.
export const eventsRepo = {
  async snapshotUntil(rangeEnd: string): Promise<{ rows: EventRecord[]; total: number }> {
    // liveQuery 가 추적하도록 Dexie 질의를 먼저 시작한다(Dexie 가 아닌 Promise 를 await 하면 추적이 끊긴다).
    const query = Promise.all([db.events.where('date').belowOrEqual(rangeEnd).toArray(), db.events.count()]);
    await applyFault('events.read');
    const [rows, total] = await query;
    return { rows, total };
  },
  async get(id: string): Promise<EventRecord | undefined> {
    await applyFault('events.read');
    return db.events.get(id);
  },
  /** 추가/수정/복원(Undo)에 공통으로 쓴다. */
  async save(row: EventRecord): Promise<void> {
    await applyFault('events.write');
    await db.events.put(row);
  },
  async remove(id: string): Promise<void> {
    await applyFault('events.write');
    await db.events.delete(id);
  },
  /** 반복 일정에서 한 회차만 제거(exdates). */
  async excludeDate(id: string, date: string): Promise<void> {
    await applyFault('events.write');
    await db.transaction('rw', db.events, async () => {
      const row = await db.events.get(id);
      if (row && !row.exdates.includes(date)) await db.events.put({ ...row, exdates: [...row.exdates, date] });
    });
  },
  /** 반복 일정에서 date 및 이후 회차 제거: 앞선 회차가 없으면(첫 회차) 전체 삭제, 아니면 until = 전날. */
  async endBefore(id: string, date: string): Promise<void> {
    await applyFault('events.write');
    await db.transaction('rw', db.events, async () => {
      const row = await db.events.get(id);
      if (!row) return;
      if (date <= row.date || expand(row, row.date, addDays(date, -1)).length === 0) await db.events.delete(id);
      else await db.events.put({ ...row, repeat: row.repeat && { ...row.repeat, until: addDays(date, -1) } });
    });
  },
};
