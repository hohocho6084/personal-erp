import type { MemoRecord } from '../../platform/storage/db';
import { dueLabel, shortDate } from '../../domain/memoRules';
import { eventSummary, txSummary } from '../../domain/memoLinks';
import type { LinkTargets } from './links/useLinkTargets';

const act = 'min-h-11 rounded-control border border-ink/30 px-2 text-xs text-ink hover:bg-surface-1 disabled:opacity-50 md:min-h-8';

/** 6-1 카드. Checkbox 는 할 일에만 · 정보가 없는 줄은 숨긴다(Placeholder 없음). 본문 클릭 = 6-2 Detail. */
export function MemoCard({
  memo, today, doneView, targets, onOpen, onToggle, onCreate, onOpenTx,
}: {
  memo: MemoRecord;
  today: string;
  /** 완료 영역의 행: 셋째 줄 대신 "완료 9/15" */
  doneView?: boolean;
  onOpen: (el: HTMLElement) => void;
  onToggle: (memo: MemoRecord) => void;
  /** 연결된 일정 / 거래 조회 결과(조회 중 = undefined) */
  targets?: LinkTargets;
  /** [일정으로] / [지출로]: 2-3 / 4-3 을 연다(저장 성공 시에만 Link) */
  onCreate: (memo: MemoRecord, kind: 'event' | 'expense') => void;
  /** [지출 열기] → 4-1-1 */
  onOpenTx: (txId: string) => void;
}) {
  const ev = memo.linkedEventId ? targets?.events.get(memo.linkedEventId) : undefined;
  const tx = memo.linkedTransactionId ? targets?.txs.get(memo.linkedTransactionId) : undefined;
  // 둘째 줄: 설명이 있으면 설명, 없으면 연결 요약(원본이 삭제됐으면 "삭제된 …")
  const second: string[] = memo.description
    ? [memo.description]
    : [
        memo.linkedEventId && targets ? `일정 연결 · ${ev ? eventSummary(ev) : '삭제된 일정'}` : '',
        memo.linkedTransactionId && targets ? `거래 연결 · ${tx ? txSummary(tx) : '삭제된 거래'}` : '',
      ].filter(Boolean);
  const third = doneView
    ? memo.doneAt
      ? `완료 ${shortDate(memo.doneAt.slice(0, 10))}`
      : null
    : memo.isTask && memo.dueDate
      ? dueLabel(memo.dueDate, today)
      : null;
  return (
    <li data-testid="memo-card" data-memo-id={memo.id} data-kind={memo.isTask ? 'task' : 'memo'} className="flex items-start gap-1 border-b border-dotted border-border">
      {memo.isTask && (
        <label className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center md:size-9">
          <input
            type="checkbox"
            checked={memo.done}
            onChange={() => onToggle(memo)}
            aria-label={`${memo.body} ${memo.done ? '완료 취소' : '완료'}`}
            className="size-4"
          />
        </label>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <button
          type="button"
          onClick={(e) => onOpen(e.currentTarget)}
          className={`flex min-h-11 min-w-0 flex-1 flex-col items-start gap-0.5 py-2 text-left hover:bg-surface-1 md:min-h-9 ${memo.isTask ? '' : 'pl-2'}`}
        >
          <span className={`w-full truncate text-sm ${doneView ? 'text-text/70 line-through' : 'text-ink'}`} data-testid="memo-body">
            {memo.body}
          </span>
          {second.map((line) => (
            <span key={line} className="w-full truncate text-xs text-text/70" data-testid="memo-second">
              {line}
            </span>
          ))}
          {third && <span className="text-xs text-text/70">{third}</span>}
        </button>
        {!doneView && (
          <div className="flex flex-wrap gap-2 pb-2" data-testid="memo-actions">
            <button type="button" className={act} disabled={!!memo.linkedEventId} onClick={() => onCreate(memo, 'event')}>
              일정으로
            </button>
            <button type="button" className={act} disabled={!!memo.linkedTransactionId} onClick={() => onCreate(memo, 'expense')}>
              지출로
            </button>
            {memo.linkedTransactionId && tx && (
              <button type="button" className={act} onClick={() => onOpenTx(tx.id)}>
                지출 열기
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
