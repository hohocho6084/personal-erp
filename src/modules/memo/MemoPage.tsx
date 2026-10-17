import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { todayStr } from '../../domain/dates';
import {
  applyMemoQuery, countDueTodayOpenTasks, filterMemos, localIso, memoEmptyKind, parseMemoQuery, splitMemos,
  type MemoPeriod, type MemoQuery, type MemoStatus,
} from '../../domain/memoRules';
import { now } from '../../platform/clock';
import { newId } from '../../platform/ids';
import type { MemoRecord } from '../../platform/storage/db';
import { useSettings } from '../../platform/storage/localStore';
import { memosRepo } from '../../platform/storage/repositories/memos';
import { showToast } from '../../platform/toast';
import { Button } from '../../ui/Button';
import { EmptyState, InlineError, Skeleton } from '../../ui/StatePrimitives';
import { MemoCard } from './MemoCard';
import { createLinked } from './links/createLinked';
import { useLinkTargets } from './links/useLinkTargets';
import { openMemoSheet } from './openMemoSheet';
import { useMemoData } from './useMemoData';

const ghost = 'min-h-11 rounded-control border border-ink/30 px-4 text-sm text-ink hover:bg-surface-1 md:min-h-9';
const seg = (on: boolean) => `min-h-11 px-4 text-sm md:min-h-9 ${on ? 'bg-surface-3 font-semibold text-ink' : 'bg-canvas text-ink hover:bg-surface-1'}`;

const PERIODS: { id: MemoPeriod; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'today', label: '오늘' },
  { id: 'week', label: '이번 주' },
];
const STATUSES: { id: MemoStatus; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'open', label: '미완료' },
  { id: 'done', label: '완료' },
];

function Segment<T extends string>({ label, items, value, onChange }: { label: string; items: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-semibold tracking-wide text-text/70">{label === '기간' ? 'PERIOD' : 'STATUS'}</span>
      <div role="group" aria-label={label} className="inline-flex divide-x divide-border overflow-hidden rounded-control border border-border">
        {items.map((it) => (
          <button key={it.id} type="button" aria-pressed={value === it.id} onClick={() => onChange(it.id)} className={seg(value === it.id)}>
            {it.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** 6-1 메모 · 할 일 목록. Filter 상태는 URL Query(period · status · ctx). */
export function MemoPage() {
  const [sp, setSp] = useSearchParams();
  const weekStart = useSettings((s) => s.weekStart);
  const { loading, error, retry, data } = useMemoData();
  const navigate = useNavigate();
  const targets = useLinkTargets({
    eventIds: (data ?? []).flatMap((m) => (m.linkedEventId ? [m.linkedEventId] : [])),
    txIds: (data ?? []).flatMap((m) => (m.linkedTransactionId ? [m.linkedTransactionId] : [])),
  });
  const create = (m: MemoRecord, kind: 'event' | 'expense') => createLinked(kind, m);
  const openTx = (txId: string) => navigate(`/finance?tx=${encodeURIComponent(txId)}`);
  const today = todayStr();
  const query = useMemo(() => parseMemoQuery(sp), [sp]);

  const latest = useRef(sp);
  const emitted = useRef(new Set<string>());
  useEffect(() => {
    if (emitted.current.has(sp.toString())) return;
    emitted.current.clear();
    latest.current = sp;
  }, [sp]);
  const update = useCallback(
    (patch: Partial<MemoQuery>) => {
      latest.current = applyMemoQuery(latest.current, patch);
      emitted.current.add(latest.current.toString());
      setSp(latest.current, { replace: true });
    },
    [setSp],
  );
  // 기간 · 상태를 고르면 Dashboard Context(ctx)는 해제되고 일반 Filter 가 된다
  const pick = (patch: Partial<MemoQuery>) => update({ ...patch, ctx: null });
  const reset = () => update({ period: 'all', status: 'all', ctx: null });

  const all = useMemo(() => data ?? [], [data]);
  const rows = useMemo(() => filterMemos(all, query, today, weekStart), [all, query, today, weekStart]);
  const { active, done } = useMemo(() => splitMemos(rows), [rows]);
  const dueToday = useMemo(() => countDueTodayOpenTasks(all, today), [all, today]);
  const empty = data ? memoEmptyKind(all.length, rows.length, query) : null;
  const [doneOpen, setDoneOpen] = useState(false);

  // ---- 한 줄 빠른 입력 ----
  const [text, setText] = useState('');
  const [savedMark, setSavedMark] = useState(false);
  const [quickFail, setQuickFail] = useState(false);
  const markTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingRef = useRef(false);
  useEffect(() => () => void (markTimer.current && clearTimeout(markTimer.current)), []);
  const flashSaved = () => {
    setSavedMark(true);
    if (markTimer.current) clearTimeout(markTimer.current);
    markTimer.current = setTimeout(() => setSavedMark(false), 1500);
  };
  const quickSave = async () => {
    const body = text.trim();
    if (!body || savingRef.current) return;
    savingRef.current = true;
    setQuickFail(false);
    const stamp = localIso(now());
    try {
      await memosRepo.save({ id: newId(), body, isTask: false, done: false, createdAt: stamp, updatedAt: stamp });
      setText('');
      flashSaved();
    } catch {
      setQuickFail(true);
    } finally {
      savingRef.current = false;
    }
  };

  const toggle = async (m: MemoRecord) => {
    const stamp = localIso(now());
    const next: MemoRecord = m.done
      ? { ...m, done: false, doneAt: undefined, updatedAt: stamp }
      : { ...m, done: true, doneAt: stamp, updatedAt: stamp };
    try {
      await memosRepo.save(next);
    } catch {
      showToast({ message: '변경을 저장하지 못했습니다.', durationMs: 5000, action: { label: '재시도', onClick: () => toggle(m) } });
    }
  };

  const openNew = (el: HTMLElement) =>
    openMemoSheet({ mode: 'new', body: text.trim() || undefined, returnTo: el, onSaved: () => setText('') });
  const openDetail = (memoId: string) => (el: HTMLElement) => openMemoSheet({ mode: 'detail', memoId, returnTo: el });

  const emptyMessage =
    empty === 'none'
      ? '아직 작성한 메모가 없습니다.'
      : empty === 'period'
        ? query.period === 'today'
          ? '오늘의 메모나 할 일이 없습니다.'
          : '이번 주 메모나 할 일이 없습니다.'
        : '조건에 맞는 메모나 할 일이 없습니다.';

  const newButton = (
    <Button className="min-h-11 md:min-h-9" onClick={(e) => openNew(e.currentTarget)}>
      + 길게 쓰기
    </Button>
  );

  return (
    <div className="flex flex-col gap-5" data-testid="memo-page">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-page-title">메모 · 할 일</h1>
          <p className="mt-1 text-sm">기록과 할 일을 한 목록에서 관리하세요.</p>
        </div>
        {newButton}
      </header>

      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-3">
          <input
            aria-label="메모 한 줄 입력"
            value={text}
            placeholder="메모를 입력하고 Enter"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // 한글 IME 조합 중 Enter 는 글자 확정이므로 저장하지 않는다
              if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return;
              e.preventDefault();
              void quickSave();
            }}
            className="min-h-11 flex-1 rounded-control border border-ink/30 bg-canvas px-3 text-sm md:min-h-9"
          />
          <span role="status" aria-live="polite" data-testid="saved-mark" className="w-16 shrink-0 text-xs text-text/70">
            {savedMark ? '저장됨 ✓' : ''}
          </span>
        </div>
        {quickFail && (
          <p role="alert" className="text-sm text-warning-ink">
            메모를 저장하지 못했습니다. 다시 시도해주세요.
          </p>
        )}
      </div>

      <section aria-label="필터" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Segment label="기간" items={PERIODS} value={query.period} onChange={(period) => pick({ period })} />
          <Segment label="상태" items={STATUSES} value={query.status} onChange={(status) => pick({ status })} />
          <button type="button" className={ghost} onClick={reset}>
            필터 초기화
          </button>
        </div>
        {query.ctx === 'due-today' && (
          <div className="flex items-center gap-2" data-testid="ctx-chip">
            <span className="rounded-full border border-ink bg-surface-3 px-3 py-1 text-sm">오늘 기한 할 일 · {dueToday}</span>
            <button type="button" className={ghost} onClick={() => update({ ctx: null })}>
              해제
            </button>
          </div>
        )}
      </section>

      {error ? (
        <InlineError
          message="메모를 불러오지 못했습니다."
          retry={
            <button type="button" className={ghost} onClick={retry}>
              다시 시도
            </button>
          }
        />
      ) : loading ? (
        <div className="flex flex-col gap-2" data-testid="list-skeleton">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-11" />
          ))}
        </div>
      ) : empty ? (
        <EmptyState
          message={emptyMessage}
          cta={
            <div data-testid="memo-empty" data-empty={empty} className="flex flex-wrap justify-center gap-2">
              {empty === 'none' && newButton}
              {empty === 'filter' && (
                <button type="button" className={ghost} onClick={reset}>
                  필터 초기화
                </button>
              )}
            </div>
          }
        />
      ) : (
        <>
          {active.length > 0 && (
            <ul aria-label="메모 목록" data-testid="memo-list">
              {active.map((m) => (
                <MemoCard key={m.id} memo={m} today={today} targets={targets} onOpen={openDetail(m.id)} onToggle={toggle} onCreate={create} onOpenTx={openTx} />
              ))}
            </ul>
          )}
          {done.length > 0 && (
            <section aria-label="완료" className="flex flex-col gap-1">
              <button
                type="button"
                aria-expanded={doneOpen}
                aria-controls="memo-done-list"
                onClick={() => setDoneOpen((o) => !o)}
                className="min-h-11 self-start text-left text-sm text-text/70 hover:text-ink md:min-h-9"
              >
                {doneOpen ? `▾ 완료 ${done.length}개 접기` : `▸ 완료 ${done.length}개 보기`}
              </button>
              {doneOpen && (
                <ul id="memo-done-list" aria-label="완료 목록" data-testid="memo-done-list">
                  {done.map((m) => (
                    <MemoCard key={m.id} memo={m} today={today} doneView targets={targets} onOpen={openDetail(m.id)} onToggle={toggle} onCreate={create} onOpenTx={openTx} />
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
