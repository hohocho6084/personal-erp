import type { MemoRecord } from '../../platform/storage/db';
import { dotted, dueLabel } from '../../domain/memoRules';

/** 6-1 카드. Checkbox 는 할 일에만 · 정보가 없는 줄은 숨긴다(Placeholder 없음). 본문 클릭 = 6-2 Detail. */
export function MemoCard({
  memo, today, doneView, onOpen, onToggle,
}: {
  memo: MemoRecord;
  today: string;
  /** 완료 영역의 행: 셋째 줄 대신 "완료 9/15" */
  doneView?: boolean;
  onOpen: (el: HTMLElement) => void;
  onToggle: (memo: MemoRecord) => void;
}) {
  const third = doneView
    ? memo.doneAt
      ? `완료 ${dotted(memo.doneAt.slice(0, 10)).slice(5)}`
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
      <button
        type="button"
        onClick={(e) => onOpen(e.currentTarget)}
        className={`flex min-h-11 min-w-0 flex-1 flex-col items-start gap-0.5 py-2 text-left hover:bg-surface-1 md:min-h-9 ${memo.isTask ? '' : 'pl-2'}`}
      >
        <span className={`w-full truncate text-sm ${doneView ? 'text-text/70 line-through' : 'text-ink'}`} data-testid="memo-body">
          {memo.body}
        </span>
        {memo.description && <span className="w-full truncate text-xs text-text/70">{memo.description}</span>}
        {third && <span className="text-xs text-text/70">{third}</span>}
      </button>
    </li>
  );
}
