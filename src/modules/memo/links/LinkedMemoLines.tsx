import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../../platform/storage/db';
import { openMemoSheet } from '../openMemoSheet';

/** 2-4 / 4-1-1 의 "연결된 메모" 줄. 연결된 메모가 없으면 줄 자체가 없다. [열기] = 6-2 Detail(닫으면 호출 상세로 복귀). */
export function LinkedMemoLines({ kind, id }: { kind: 'event' | 'transaction'; id: string }) {
  const memos = useLiveQuery(
    () => db.memos.where(kind === 'event' ? 'linkedEventId' : 'linkedTransactionId').equals(id).toArray(),
    [kind, id],
  );
  if (!memos?.length) return null;
  return (
    <ul className="flex flex-col gap-1 text-sm" data-testid="linked-memos">
      {memos.map((m) => (
        <li key={m.id} className="flex min-h-11 items-center gap-2 md:min-h-9">
          <span className="shrink-0 text-text/70">연결된 메모 ·</span>
          <span className="min-w-0 truncate" data-testid="linked-memo-title">
            “{m.body}”
          </span>
          <button
            type="button"
            aria-label={`연결된 메모 “${m.body}” 열기`}
            onClick={(e) => openMemoSheet({ mode: 'detail', memoId: m.id, returnTo: e.currentTarget })}
            className="min-h-11 shrink-0 rounded-control px-2 text-ink underline hover:bg-surface-1 md:min-h-9"
          >
            열기 →
          </button>
        </li>
      ))}
    </ul>
  );
}
