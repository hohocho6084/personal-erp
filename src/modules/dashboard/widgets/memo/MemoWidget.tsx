import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { eventSummary, txSummary } from '../../../../domain/memoLinks';
import { datePart, isDoneTask, isOpenTask, localIso, shortDate, splitMemos } from '../../../../domain/memoRules';
import { now } from '../../../../platform/clock';
import { newId } from '../../../../platform/ids';
import type { MemoRecord } from '../../../../platform/storage/db';
import { memosRepo } from '../../../../platform/storage/repositories/memos';
import { showToast } from '../../../../platform/toast';
import { InlineError, Skeleton } from '../../../../ui/StatePrimitives';
import { openMemoSheet } from '../../../memo';
import { useLinkTargets, type LinkTargets } from '../../../memo/links/useLinkTargets';
import { useMemoData } from '../../../memo/useMemoData';
import { useEditChrome } from '../../edit/EditChrome';
import { WidgetFrame } from '../../WidgetFrame';
import type { WidgetVariant } from '../../variants';

const ID = 'memo' as const;
const COUNT: Record<string, number> = { M: 4, W: 3, standard: 3, compact: 1 };

async function toggle(m: MemoRecord): Promise<void> {
  const stamp = localIso(now());
  const next: MemoRecord = m.done ? { ...m, done: false, doneAt: undefined, updatedAt: stamp } : { ...m, done: true, doneAt: stamp, updatedAt: stamp };
  try {
    await memosRepo.save(next);
  } catch {
    showToast({ message: '변경을 저장하지 못했습니다.', durationMs: 5000, action: { label: '재시도', onClick: () => void toggle(m) } });
  }
}

/** 둘째 줄: 설명 -> 연결 정보(일정 -> 거래) -> 없으면 줄 없음 (TD-A15) */
function secondLine(m: MemoRecord, targets?: LinkTargets): string | null {
  if (m.description) return m.description;
  if (!targets) return null;
  if (m.linkedEventId) {
    const e = targets.events.get(m.linkedEventId);
    return `일정 연결 · ${e ? eventSummary(e) : '삭제된 일정'}`;
  }
  if (m.linkedTransactionId) {
    const t = targets.txs.get(m.linkedTransactionId);
    return `거래 연결 · ${t ? txSummary(t) : '삭제된 거래'}`;
  }
  return null;
}

function MemoRow({ memo, targets, done }: { memo: MemoRecord; targets?: LinkTargets; done?: boolean }) {
  const second = secondLine(memo, targets);
  return (
    <div data-testid="memo-widget-row" data-memo-id={memo.id} data-kind={memo.isTask ? 'task' : 'memo'} className="flex items-start gap-1 border-b border-dotted border-border" style={{ minHeight: 'var(--row-min-h)' }}>
      {memo.isTask && (
        <label className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center">
          <input type="checkbox" checked={memo.done} onChange={() => void toggle(memo)} aria-label={`${memo.body} ${memo.done ? '완료 취소' : '완료'}`} className="size-4" />
        </label>
      )}
      <button
        type="button"
        onClick={(e) => openMemoSheet({ mode: 'detail', memoId: memo.id, returnTo: e.currentTarget })}
        className={`flex min-w-0 flex-1 flex-col items-start py-0.5 text-left ${memo.isTask ? '' : 'pl-2'}`}
      >
        <span className="flex w-full items-baseline gap-2 text-sm">
          <span className={`min-w-0 flex-1 truncate ${done ? 'text-text/70 line-through' : 'text-ink'}`} data-testid="memo-widget-body">
            {memo.body}
          </span>
          <span className="shrink-0 font-mono text-xs text-text/70">{done && memo.doneAt ? shortDate(datePart(memo.doneAt)) : shortDate(datePart(memo.createdAt))}</span>
        </span>
        {second && (
          <span className="w-full truncate text-xs text-text/70" data-testid="memo-widget-second">
            {second}
          </span>
        )}
      </button>
    </div>
  );
}

export function MemoWidget({ variant }: { variant: WidgetVariant }) {
  const { loading, error, retry, data } = useMemoData();
  const editing = useEditChrome() !== null;
  const memos = data ?? [];
  const { active, done } = splitMemos(memos);
  const shownActive = active.slice(0, COUNT[variant]);
  const shownDone = done.slice(0, COUNT[variant]);
  const targets = useLinkTargets({
    eventIds: [...shownActive, ...shownDone].flatMap((m) => (m.linkedEventId ? [m.linkedEventId] : [])),
    txIds: [...shownActive, ...shownDone].flatMap((m) => (m.linkedTransactionId ? [m.linkedTransactionId] : [])),
  });

  const [text, setText] = useState('');
  const [saved, setSaved] = useState(false);
  const [fail, setFail] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busy = useRef(false);

  const openCount = memos.filter(isOpenTask).length;
  const doneCount = memos.filter(isDoneTask).length;
  const title = '메모';
  const all = (
    <Link to="/memo" className="text-ink hover:underline">
      메모 전체 보기 →
    </Link>
  );
  const wide = variant === 'W';
  const footer = (
    <div className="flex items-center justify-between gap-2">
      <span data-testid="memo-widget-counts">{wide ? `미완료 ${openCount} · 완료 ${doneCount}` : `미완료 ${openCount}`}</span>
      {all}
    </div>
  );

  if (loading)
    return (
      <WidgetFrame id={ID} sizeLabel={variant} title={title} footer={footer}>
        <Skeleton className="h-full min-h-16" />
      </WidgetFrame>
    );
  if (error)
    return (
      <WidgetFrame id={ID} sizeLabel={variant} title={title} footer={all}>
        <InlineError message="메모를 불러오지 못했습니다." retry={<button type="button" className="underline" onClick={retry}>다시 시도</button>} />
      </WidgetFrame>
    );

  const quickSave = async () => {
    const body = text.trim();
    if (!body || busy.current) return;
    busy.current = true;
    setFail(false);
    const stamp = localIso(now());
    try {
      await memosRepo.save({ id: newId(), body, isTask: false, done: false, createdAt: stamp, updatedAt: stamp });
      setText('');
      setSaved(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setSaved(false), 1500);
    } catch {
      setFail(true);
    } finally {
      busy.current = false;
    }
  };

  const empty = <p className="py-2 text-sm text-text/70">메모가 없습니다.</p>;
  const list = (rows: MemoRecord[], isDone = false) => rows.map((m) => <MemoRow key={m.id} memo={m} targets={targets} done={isDone} />);

  if (wide)
    return (
      <WidgetFrame id={ID} sizeLabel={variant} title={title} footer={footer}>
        {editing ? (
          <p data-testid="memo-widget-locked" className="mb-1 flex h-8 items-center text-sm text-text/70">
            편집 중에는 입력할 수 없습니다
          </p>
        ) : (
        <div className="mb-1 flex items-center gap-2">
          <input
            type="text"
            data-testid="memo-widget-input"
            aria-label="메모 한 줄 입력"
            placeholder="메모를 입력하고 Enter"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void quickSave();
              }
            }}
            className="h-8 min-w-0 flex-1 rounded-control border border-ink/30 bg-canvas px-2 text-sm"
          />
          <span role="status" aria-live="polite" data-testid="memo-widget-saved" className="w-14 shrink-0 text-xs text-text/70">
            {saved ? '저장됨 ✓' : ''}
          </span>
          <button
            type="button"
            data-testid="memo-widget-long"
            onClick={(e) => openMemoSheet({ mode: 'new', body: text.trim() || undefined, returnTo: e.currentTarget, onSaved: () => setText('') })}
            className="shrink-0 text-xs text-ink hover:underline"
          >
            + 길게 쓰기
          </button>
        </div>
        )}
        {fail && (
          <p role="alert" className="text-xs text-warning-ink">
            저장하지 못했습니다. 다시 시도해 주세요.
          </p>
        )}
        <div className="grid grid-cols-2 gap-4">
          <section aria-label="미완료" data-testid="memo-widget-open">
            {shownActive.length === 0 ? empty : list(shownActive)}
          </section>
          <section aria-label="최근 완료" data-testid="memo-widget-done">
            {shownDone.length === 0 ? <p className="py-2 text-sm text-text/70">완료한 할 일이 없습니다.</p> : list(shownDone, true)}
          </section>
        </div>
      </WidgetFrame>
    );

  // Medium / Mobile Compact / Standard
  return (
    <WidgetFrame id={ID} sizeLabel={variant} title={title} footer={footer}>
      <div data-testid="memo-widget-open">{shownActive.length === 0 ? empty : list(shownActive)}</div>
    </WidgetFrame>
  );
}
