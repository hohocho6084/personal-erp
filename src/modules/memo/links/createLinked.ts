import type { MemoRecord } from '../../../platform/storage/db';
import { memosRepo } from '../../../platform/storage/repositories/memos';
import { showToast } from '../../../platform/toast';
import { openEventForm } from '../../calendar/forms/openEventForm';
import { openTransactionForm } from '../../finance/forms/openTransactionForm';

export const EVENT_NOTICE = '메모에서 만든 일정입니다 — 저장 후 메모(6-2)로 돌아갑니다';

async function link(memoId: string, patch: { linkedEventId?: string; linkedTransactionId?: string }): Promise<void> {
  try {
    await memosRepo.setLink(memoId, patch);
  } catch {
    showToast({ message: '메모와 연결하지 못했습니다.' });
  }
}

/**
 * [일정으로] / [지출로 만들기]: 메모 본문을 Prefill 해 2-3 / 4-3 을 연다.
 * 원본 저장에 성공했을 때만 Link 를 기록한다(취소하면 생성도 연결도 없음). onDone = 저장이든 취소든 Form 이 닫힌 뒤 호출 Context 복귀.
 */
export function createLinked(kind: 'event' | 'expense', memo: Pick<MemoRecord, 'id' | 'body'>, onDone?: () => void): void {
  if (kind === 'event')
    openEventForm({
      title: memo.body,
      emptyDate: true,
      notice: EVENT_NOTICE,
      onSaved: (ev) => void link(memo.id, { linkedEventId: ev.id }),
      onClosed: onDone,
    });
  else
    openTransactionForm({
      mode: 'new',
      prefill: { type: 'expense', memo: memo.body },
      onSaved: (tx) => void link(memo.id, { linkedTransactionId: tx.id }),
      onClosed: onDone,
    });
}
