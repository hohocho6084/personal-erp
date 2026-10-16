import { afterEach, describe, expect, it } from 'vitest';
import { expand } from '../../src/domain/recurrence';
import type { EventRecord } from '../../src/platform/storage/db';
import { fault } from '../../src/platform/storage/faultInjection';
import { eventsRepo } from '../../src/platform/storage/repositories/events';
import { repeatSummary } from '../../src/modules/calendar/forms/repeat';
import { testHooks } from '../../src/platform/testHooks';

afterEach(() => testHooks.reset());

const weekly: EventRecord = {
  id: 'w', title: '운동', date: '2026-09-07', allDay: false, startTime: '19:00', exdates: [],
  repeat: { freq: 'weekly', weekdays: [1, 4] }, createdAt: '', updatedAt: '',
};
const dates = (e: EventRecord) => expand(e, '2026-09-01', '2026-09-30').map((o) => o.date);

describe('events repository (DEV-2-3)', () => {
  it('save/get/remove round trip and Undo restore', async () => {
    await eventsRepo.save(weekly);
    expect((await eventsRepo.get('w'))?.title).toBe('운동');
    await eventsRepo.remove('w');
    expect(await eventsRepo.get('w')).toBeUndefined();
    await eventsRepo.save(weekly);
    expect(await eventsRepo.get('w')).toEqual(weekly);
  });
  it('excludeDate removes only that occurrence', async () => {
    await eventsRepo.save(weekly);
    await eventsRepo.excludeDate('w', '2026-09-10');
    const e = (await eventsRepo.get('w'))!;
    expect(dates(e)).not.toContain('2026-09-10');
    expect(dates(e)).toContain('2026-09-14');
  });
  it('endBefore keeps past occurrences; first occurrence deletes all (AC14, AC22)', async () => {
    await eventsRepo.save(weekly);
    await eventsRepo.endBefore('w', '2026-09-17');
    const e = (await eventsRepo.get('w'))!;
    expect(dates(e)).toEqual(['2026-09-07', '2026-09-10', '2026-09-14']);
    await eventsRepo.save(weekly);
    await eventsRepo.endBefore('w', '2026-09-07');
    expect(await eventsRepo.get('w')).toBeUndefined();
    // 시작일 이후 첫 실제 회차도 전체 삭제로 본다(시작일이 반복 요일이 아닌 경우)
    await eventsRepo.save({ ...weekly, date: '2026-09-08' });
    await eventsRepo.endBefore('w', '2026-09-10');
    expect(await eventsRepo.get('w')).toBeUndefined();
  });
  it('write fault leaves data untouched (AC07, AC16)', async () => {
    await eventsRepo.save(weekly);
    fault.set({ target: 'events.write', mode: 'fail' });
    await expect(eventsRepo.excludeDate('w', '2026-09-10')).rejects.toThrow();
    await expect(eventsRepo.remove('w')).rejects.toThrow();
    fault.clear();
    expect((await eventsRepo.get('w'))?.exdates).toEqual([]);
  });
  it('repeat summary text (AC10)', () => {
    expect(repeatSummary(undefined, '2026-09-05')).toBe('반복 안 함');
    expect(repeatSummary({ freq: 'weekly', weekdays: [4, 1], until: '2026-12-31' }, '2026-09-07')).toBe('매주 월·목, 12/31까지');
    expect(repeatSummary({ freq: 'monthly' }, '2026-01-31')).toBe('매월 31일');
    expect(repeatSummary({ freq: 'yearly', until: '2027-03-01' }, '2026-02-28')).toBe('매년 2/28, 2027/3/1까지');
  });
});
