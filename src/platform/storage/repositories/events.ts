import { applyFault } from '../faultInjection';
import { db, type EventRecord } from '../db';

// 일정 조회: 반복 일정은 시작일이 범위보다 앞설 수 있으므로 "범위 끝 이전에 시작한 일정"을 모두 가져온다.
export const eventsRepo = {
  async snapshotUntil(rangeEnd: string): Promise<{ rows: EventRecord[]; total: number }> {
    await applyFault('events.read');
    const [rows, total] = await Promise.all([
      db.events.where('date').belowOrEqual(rangeEnd).toArray(),
      db.events.count(),
    ]);
    return { rows, total };
  },
};
