import { describe, expect, it } from 'vitest';
import {
  basisDate, countDueTodayOpenTasks, dueLabel, filterMemos, initialMemoValues, isMemoDirty, memoEmptyKind, parseMemoQuery, splitMemos,
  toMemoRecord, validateMemo, weekRange, DEFAULT_MEMO_QUERY,
} from '../../src/domain/memoRules';
import type { MemoRecord } from '../../src/platform/storage/db';

const m = (id: string, createdAt: string, p: Partial<MemoRecord> = {}): MemoRecord =>
  ({ id, body: id, isTask: false, done: false, createdAt, updatedAt: createdAt, ...p }) as MemoRecord;
const TODAY = '2026-09-16'; // 수

const set = [
  m('open-due-today', '2026-09-01T09:00:00.000', { isTask: true, dueDate: TODAY }),
  m('open-due-30', '2026-09-02T09:00:00.000', { isTask: true, dueDate: '2026-09-30' }),
  m('open-nodue-today', '2026-09-16T08:00:00.000', { isTask: true }),
  m('memo-today', '2026-09-16T07:00:00.000'),
  m('memo-old', '2026-08-01T09:00:00.000'),
  m('done', '2026-09-03T09:00:00.000', { isTask: true, done: true, doneAt: '2026-09-15T10:00:00.000', dueDate: TODAY }),
];
const ids = (r: MemoRecord[]) => r.map((x) => x.id);

describe('memoRules', () => {
  it('기간 기준일: 메모=작성일, 기한 있는 할 일=기한, 기한 없는 할 일=작성일', () => {
    expect(basisDate(set[3])).toBe('2026-09-16');
    expect(basisDate(set[0])).toBe(TODAY);
    expect(basisDate(set[1])).toBe('2026-09-30');
    expect(basisDate(set[2])).toBe('2026-09-16');
  });

  it('이번 주는 주 시작일 설정을 따른다', () => {
    expect(weekRange(TODAY, 'mon')).toEqual(['2026-09-14', '2026-09-20']);
    expect(weekRange(TODAY, 'sun')).toEqual(['2026-09-13', '2026-09-19']);
    expect(weekRange('2026-09-13', 'mon')).toEqual(['2026-09-07', '2026-09-13']); // 일요일은 지난 주의 끝
  });

  it('오늘 Filter', () => {
    const r = filterMemos(set, { ...DEFAULT_MEMO_QUERY, period: 'today' }, TODAY, 'mon');
    expect(ids(r).sort()).toEqual(['done', 'memo-today', 'open-due-today', 'open-nodue-today']);
  });

  it('상태 Filter: 미완료/완료는 순수 메모를 뺀다, 기간과 AND', () => {
    expect(ids(filterMemos(set, { ...DEFAULT_MEMO_QUERY, status: 'open' }, TODAY, 'mon')).sort()).toEqual(['open-due-30', 'open-due-today', 'open-nodue-today']);
    expect(ids(filterMemos(set, { ...DEFAULT_MEMO_QUERY, status: 'done' }, TODAY, 'mon'))).toEqual(['done']);
    expect(ids(filterMemos(set, { period: 'today', status: 'open', ctx: null }, TODAY, 'mon')).sort()).toEqual(['open-due-today', 'open-nodue-today']);
  });

  it('ctx=due-today 는 선택자와 같은 건수', () => {
    const r = filterMemos(set, { ...DEFAULT_MEMO_QUERY, ctx: 'due-today' }, TODAY, 'mon');
    expect(ids(r)).toEqual(['open-due-today']);
    expect(countDueTodayOpenTasks(set, TODAY)).toBe(r.length);
    expect(countDueTodayOpenTasks(set, '2026-09-17')).toBe(0);
  });

  it('정렬: 미완료 할 일 → 순수 메모, 각각 최신 작성순, 완료는 분리', () => {
    const { active, done } = splitMemos(set);
    expect(ids(active)).toEqual(['open-nodue-today', 'open-due-30', 'open-due-today', 'memo-today', 'memo-old']);
    expect(ids(done)).toEqual(['done']);
  });

  it('Empty 판단 순서: 전체 0건 → 기간 → 상태', () => {
    expect(memoEmptyKind(0, 0, DEFAULT_MEMO_QUERY)).toBe('none');
    expect(memoEmptyKind(3, 0, { ...DEFAULT_MEMO_QUERY, period: 'today' })).toBe('period');
    expect(memoEmptyKind(3, 0, { period: 'today', status: 'open', ctx: null })).toBe('filter');
    expect(memoEmptyKind(3, 2, DEFAULT_MEMO_QUERY)).toBeNull();
  });

  it('Query 파싱: 잘못된 값은 기본값', () => {
    expect(parseMemoQuery(new URLSearchParams('period=week&status=done'))).toEqual({ period: 'week', status: 'done', ctx: null });
    expect(parseMemoQuery(new URLSearchParams('period=x&status=y&ctx=z'))).toEqual(DEFAULT_MEMO_QUERY);
    expect(parseMemoQuery(new URLSearchParams('ctx=due-today')).ctx).toBe('due-today');
  });

  it('기한 라벨', () => {
    expect(dueLabel(TODAY, TODAY)).toBe('기한 오늘');
    expect(dueLabel('2026-09-30', TODAY)).toBe('기한 9/30 (수)');
  });

  it('Validation · Dirty', () => {
    expect(validateMemo({ body: '  ', description: '', isTask: false, dueDate: '' }).body).toBe('내용을 입력해주세요.');
    expect(validateMemo({ body: 'a', description: '', isTask: true, dueDate: '2026.02.30' }).dueDate).toBeTruthy();
    const init = initialMemoValues();
    expect(isMemoDirty(init, { ...init })).toBe(false);
    expect(isMemoDirty(init, { ...init, body: 'x' })).toBe(true);
    // 할 일 OFF 일 때 기한 문자열 차이는 변경이 아니다
    expect(isMemoDirty(init, { ...init, dueDate: '2026.09.01' })).toBe(false);
  });

  it('할 일 ON→OFF 는 완료·완료일·기한 해제, 다시 ON 은 미완료·기한 없음', () => {
    const base = set[5]; // 완료된 할 일
    const off = toMemoRecord({ ...initialMemoValues(base), isTask: false }, { id: base.id, stamp: 's', base });
    expect(off).toMatchObject({ isTask: false, done: false, doneAt: undefined, dueDate: undefined });
    const on = toMemoRecord({ ...initialMemoValues(off), isTask: true }, { id: base.id, stamp: 's2', base: off });
    expect(on).toMatchObject({ isTask: true, done: false, dueDate: undefined, createdAt: base.createdAt });
    // 할 일 유지 시 완료 상태 보존
    const keep = toMemoRecord({ ...initialMemoValues(base), body: '수정' }, { id: base.id, stamp: 's3', base });
    expect(keep).toMatchObject({ body: '수정', done: true, doneAt: base.doneAt });
  });
});
