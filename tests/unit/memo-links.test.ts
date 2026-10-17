import { afterEach, describe, expect, it } from 'vitest';
import { eventSummary, eventWhen, searchEvents, searchTransactions, txSummary } from '../../src/domain/memoLinks';
import { initialMemoValues, isMemoDirty, toMemoRecord } from '../../src/domain/memoRules';
import { db, type EventRecord, type MemoRecord, type TransactionRecord } from '../../src/platform/storage/db';
import { memosRepo } from '../../src/platform/storage/repositories/memos';
import { transactionsRepo } from '../../src/platform/storage/repositories/transactions';
import { testHooks } from '../../src/platform/testHooks';

afterEach(() => testHooks.reset());

const ev = (id: string, title: string, date: string, p: Partial<EventRecord> = {}): EventRecord => ({ id, title, date, allDay: true, exdates: [], createdAt: '', updatedAt: '', ...p });
const tx = (id: string, title: string, amount: number, date: string): TransactionRecord => ({ id, type: 'expense', title, amount, categoryId: 'cat_food', date, method: 'credit', createdAt: date, updatedAt: date });
const memo: MemoRecord = { id: 'm1', body: '본문', isTask: false, done: false, createdAt: '2026-09-01T00:00:00.000', updatedAt: '2026-09-01T00:00:00.000' };

describe('memoLinks 표시/검색 (AC05 AC07 AC12)', () => {
  it('요약 문구', () => {
    expect(eventSummary(ev('a', '치과 진료', '2026-09-18'))).toBe('9/18 (금) 치과 진료');
    expect(txSummary(tx('t', '스타벅스', 5500, '2026-09-16'))).toBe('스타벅스 −₩5,500');
    expect(eventWhen(ev('a', 'x', '2026-09-18', { allDay: false, startTime: '10:00' }))).toBe('2026.09.18 (금) 10:00');
    expect(eventWhen(ev('a', 'x', '2026-03-12'))).toBe('2026.03.12 (목) 종일');
  });
  it('부분 일치 · 대소문자 무시 · 최신순 · Regex 문자 그대로', () => {
    const evs = [ev('1', '치과 정기검진', '2026-03-12'), ev('2', '치과 진료', '2026-09-18'), ev('3', 'A+B (회의)', '2026-01-01')];
    expect(searchEvents(evs, '치과').map((e) => e.id)).toEqual(['2', '1']);
    expect(searchEvents(evs, 'a+b').map((e) => e.id)).toEqual(['3']);
    expect(searchEvents(evs, '(').map((e) => e.id)).toEqual(['3']);
    expect(searchEvents(evs, '생일')).toEqual([]);
    const txs = [tx('1', '스타벅스 리저브', 7800, '2026-09-02'), tx('2', '스타벅스', 5500, '2026-09-16')];
    expect(searchTransactions(txs, '스타벅스').map((t) => t.id)).toEqual(['2', '1']);
  });
});

describe('메모 Form 연결 값 (AC06 AC09)', () => {
  it('연결 변경은 Dirty · 해제는 저장 시 Link 만 제거', () => {
    const base = { ...memo, linkedEventId: 'e1', linkedTransactionId: 't1' };
    const init = initialMemoValues(base);
    expect(isMemoDirty(init, init)).toBe(false);
    const unlinked = { ...init, linkedEventId: undefined };
    expect(isMemoDirty(init, unlinked)).toBe(true);
    const rec = toMemoRecord(unlinked, { id: base.id, stamp: 'x', base });
    expect(rec.linkedEventId).toBeUndefined();
    expect(rec.linkedTransactionId).toBe('t1');
  });
});

describe('Link 영속 (AC01 AC10 AC13)', () => {
  it('setLink: 저장된 메모에만 기록, 없는 메모는 무시', async () => {
    await testHooks.seed({ memos: [memo] });
    await memosRepo.setLink('m1', { linkedEventId: 'e1' });
    expect((await db.memos.get('m1'))?.linkedEventId).toBe('e1');
    await memosRepo.setLink('nope', { linkedEventId: 'e1' });
    expect(await db.memos.count()).toBe(1);
  });
  it('원본 거래 삭제 후에도 Link 유지 → Undo 시 정상 복귀', async () => {
    await testHooks.seed({ transactions: [tx('t1', '스타벅스', 5500, '2026-09-16')], memos: [{ ...memo, linkedTransactionId: 't1' }] });
    const snap = await transactionsRepo.remove('t1');
    expect((await db.memos.get('m1'))?.linkedTransactionId).toBe('t1');
    expect(await db.transactions.get('t1')).toBeUndefined();
    await transactionsRepo.restore(snap!);
    expect(await db.transactions.get('t1')).toBeTruthy();
  });
  it('메모 삭제 → 복원(Undo): Link 함께 복원, 원본 유지', async () => {
    const linked = { ...memo, linkedEventId: 'e1', linkedTransactionId: 't1' };
    await testHooks.seed({ events: [ev('e1', 'x', '2026-09-18')], transactions: [tx('t1', 'y', 1, '2026-09-18')], memos: [linked] });
    await memosRepo.remove('m1');
    expect(await db.events.count()).toBe(1);
    expect(await db.transactions.count()).toBe(1);
    await memosRepo.save(linked);
    expect(await db.memos.get('m1')).toMatchObject({ linkedEventId: 'e1', linkedTransactionId: 't1' });
  });
});
