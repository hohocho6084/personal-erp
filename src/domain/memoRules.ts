import { addDays, toDateStr, validDateStr, weekdayOf } from './dates';
import type { MemoRecord } from '../platform/storage/db';

// 6-1 메모 · 할 일의 순수 규칙(MEMO1 ③④⑤⑨, TD-A21). 별도 memo/task Type 은 없다: isTask 로 구분한다.
export type MemoPeriod = 'all' | 'today' | 'week';
export type MemoStatus = 'all' | 'open' | 'done';

export interface MemoQuery {
  period: MemoPeriod;
  status: MemoStatus;
  /** 'due-today' = Dashboard KPI 진입 Context */
  ctx: 'due-today' | null;
}

export const DEFAULT_MEMO_QUERY: MemoQuery = { period: 'all', status: 'all', ctx: null };

const PERIODS: MemoPeriod[] = ['all', 'today', 'week'];
const STATUSES: MemoStatus[] = ['all', 'open', 'done'];

export function parseMemoQuery(sp: URLSearchParams): MemoQuery {
  return {
    period: PERIODS.find((p) => p === sp.get('period')) ?? 'all',
    status: STATUSES.find((s) => s === sp.get('status')) ?? 'all',
    ctx: sp.get('ctx') === 'due-today' ? 'due-today' : null,
  };
}

/** 상태 → URL (기본값은 생략) */
export function applyMemoQuery(sp: URLSearchParams, patch: Partial<MemoQuery>): URLSearchParams {
  const next = new URLSearchParams(sp);
  const set = (k: string, v: string | null | undefined, def: string | null = null) => {
    if (v === null || v === undefined || v === '' || v === def) next.delete(k);
    else next.set(k, v);
  };
  if ('period' in patch) set('period', patch.period, 'all');
  if ('status' in patch) set('status', patch.status, 'all');
  if ('ctx' in patch) set('ctx', patch.ctx);
  return next;
}

/** 로컬 시각 문자열 'YYYY-MM-DDTHH:mm:ss.SSS' (Z 없음 · 사전순 = 시간순) */
export function localIso(d: Date): string {
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${toDateStr(d)}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
}

/** createdAt / doneAt 의 날짜 부분(로컬 기준 문자열) */
export const datePart = (iso: string): string => iso.slice(0, 10);

/** 이번 주 [시작, 끝] (설정 주 시작일 기준, TD-A21) */
export function weekRange(today: string, weekStart: 'mon' | 'sun'): [string, string] {
  const offset = (weekdayOf(today) - (weekStart === 'mon' ? 1 : 0) + 7) % 7;
  const start = addDays(today, -offset);
  return [start, addDays(start, 6)];
}

/** 기간 Filter 기준 날짜: 순수 메모=작성일 · 할 일(기한 있음)=기한 · 할 일(기한 없음)=작성일 */
export function basisDate(m: MemoRecord): string {
  return m.isTask && m.dueDate ? m.dueDate : datePart(m.createdAt);
}

export const isOpenTask = (m: MemoRecord): boolean => m.isTask && !m.done;
export const isDoneTask = (m: MemoRecord): boolean => m.isTask && m.done;

/** `오늘 할 일` 선택자: 미완료 ∧ 기한=오늘 (Dashboard KPI · 6-1 ctx 칩이 같은 값을 쓴다) */
export function countDueTodayOpenTasks(memos: MemoRecord[], today: string): number {
  return memos.filter((m) => isOpenTask(m) && m.dueDate === today).length;
}

export function filterMemos(memos: MemoRecord[], q: MemoQuery, today: string, weekStart: 'mon' | 'sun'): MemoRecord[] {
  if (q.ctx === 'due-today') return memos.filter((m) => isOpenTask(m) && m.dueDate === today);
  const [ws, we] = weekRange(today, weekStart);
  return memos.filter((m) => {
    if (q.period !== 'all') {
      const d = basisDate(m);
      if (q.period === 'today' ? d !== today : d < ws || d > we) return false;
    }
    if (q.status === 'open') return isOpenTask(m);
    if (q.status === 'done') return isDoneTask(m);
    return true;
  });
}

const byNewest = (a: MemoRecord, b: MemoRecord) => (a.createdAt === b.createdAt ? (a.id < b.id ? 1 : -1) : a.createdAt < b.createdAt ? 1 : -1);

/** Active = 미완료 할 일 → 순수 메모(각 그룹 최신 작성순) · Done = 완료일 최신순 */
export function splitMemos(rows: MemoRecord[]): { active: MemoRecord[]; done: MemoRecord[] } {
  const open = rows.filter(isOpenTask).sort(byNewest);
  const plain = rows.filter((m) => !m.isTask).sort(byNewest);
  const done = rows.filter(isDoneTask).sort((a, b) => ((b.doneAt ?? '') === (a.doneAt ?? '') ? byNewest(a, b) : (b.doneAt ?? '') > (a.doneAt ?? '') ? 1 : -1));
  return { active: [...open, ...plain], done };
}

export type MemoEmpty = 'none' | 'period' | 'filter';

/** 판단 순서: 전체 0건 → 기간 → 상태 (MEMO1 State E F G) */
export function memoEmptyKind(total: number, rows: number, q: MemoQuery): MemoEmpty | null {
  if (rows > 0) return null;
  if (total === 0) return 'none';
  if (q.ctx === null && q.status === 'all') return 'period';
  return 'filter';
}


/** 카드 셋째 줄: "기한 오늘" · "기한 9/30 (화)" */
export function dueLabel(due: string, today: string): string {
  if (due === today) return '기한 오늘';
  const [, m, d] = due.split('-').map(Number);
  return `기한 ${m}/${d} (${'일월화수목금토'[weekdayOf(due)]})`;
}

export function shortDate(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${m}/${d}`;
}

export const dotted = (date: string): string => date.replaceAll('-', '.');

// ---- 6-2 Form ----
export interface MemoFormValues {
  body: string;
  description: string;
  isTask: boolean;
  /** 'YYYY.MM.DD' 또는 '' */
  dueDate: string;
  /** 종류당 최대 1. 6-2 Edit 에서 바꾸고 [저장] 시 확정된다 */
  linkedEventId?: string;
  linkedTransactionId?: string;
}

export function initialMemoValues(existing?: MemoRecord, body = ''): MemoFormValues {
  if (!existing) return { body, description: '', isTask: false, dueDate: '' };
  return {
    body: existing.body,
    description: existing.description ?? '',
    isTask: existing.isTask,
    dueDate: existing.isTask && existing.dueDate ? dotted(existing.dueDate) : '',
    linkedEventId: existing.linkedEventId,
    linkedTransactionId: existing.linkedTransactionId,
  };
}

/** 'YYYY.MM.DD' → 'YYYY-MM-DD' (유효한 날짜만) */
export function parseDotted(text: string): string | null {
  return /^\d{4}\.\d{2}\.\d{2}$/.test(text) ? validDateStr(text.replaceAll('.', '-')) : null;
}

export function formatDateInput(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 4) return d;
  if (d.length <= 6) return `${d.slice(0, 4)}.${d.slice(4)}`;
  return `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}`;
}

export interface MemoFormErrors {
  body?: string;
  dueDate?: string;
}

export function validateMemo(v: MemoFormValues): MemoFormErrors {
  const e: MemoFormErrors = {};
  if (!v.body.trim()) e.body = '내용을 입력해주세요.';
  if (v.isTask && v.dueDate && !parseDotted(v.dueDate)) e.dueDate = '올바른 날짜를 입력해주세요.';
  return e;
}

/** Initial 과 현재 값 비교(S11). 공백만 다른 변경도 변경이다. */
export function isMemoDirty(a: MemoFormValues, b: MemoFormValues): boolean {
  return (
    a.body !== b.body || a.description !== b.description || a.isTask !== b.isTask || (a.isTask && a.dueDate !== b.dueDate) ||
    a.linkedEventId !== b.linkedEventId || a.linkedTransactionId !== b.linkedTransactionId
  );
}

/** 저장할 레코드. ON→OFF 는 완료·완료일·기한을 해제하고, OFF→ON 은 미완료·기한 없음으로 시작한다. */
export function toMemoRecord(v: MemoFormValues, ctx: { id: string; stamp: string; base?: MemoRecord }): MemoRecord {
  const { base } = ctx;
  const keepTask = v.isTask && !!base?.isTask;
  const due = v.isTask ? parseDotted(v.dueDate) ?? undefined : undefined;
  return {
    ...(base ?? {}),
    id: ctx.id,
    body: v.body.trim(),
    description: v.description.trim() ? v.description.trim() : undefined,
    isTask: v.isTask,
    done: keepTask ? base!.done : false,
    doneAt: keepTask ? base!.doneAt : undefined,
    dueDate: due,
    linkedEventId: v.linkedEventId,
    linkedTransactionId: v.linkedTransactionId,
    createdAt: base?.createdAt ?? ctx.stamp,
    updatedAt: ctx.stamp,
  };
}
