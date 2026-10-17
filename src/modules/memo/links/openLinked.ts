import type { EventRecord, TransactionRecord } from '../../../platform/storage/db';
import { useOverlays } from '../../../platform/overlay/store';
import { setReturnContext } from '../../../platform/returnContext';
import { openEventDetail } from '../../calendar/detail/openEventDetail';
import { openMemoSheet } from '../openMemoSheet';

const stackHas = (...titles: string[]) => useOverlays.getState().stack.some((e) => titles.includes(e.title));

/** 6-2 Detail [열기] → 2-4. 닫으면 6-2 Detail 로 복귀한다(이미 2-4 에서 6-2 를 연 경우는 그 2-4 로 돌아간다). */
export function openLinkedEvent(memoId: string, ev: EventRecord, closeSheet: () => void): void {
  const fromEventDetail = stackHas('일정 상세');
  closeSheet();
  if (fromEventDetail) return;
  openEventDetail({ eventId: ev.id, date: ev.date, onClosed: () => openMemoSheet({ mode: 'detail', memoId }) });
}

/** 6-2 Detail [열기] → 4-1-1(`/finance?tx=<id>`). 닫으면 6-2 Detail 로 복귀한다. */
export function openLinkedTransaction(memoId: string, tx: TransactionRecord, closeSheet: () => void, navigate: (to: string) => void): void {
  const fromTxDetail = stackHas('거래 상세', '거래 수정');
  closeSheet();
  if (fromTxDetail) return;
  setReturnContext(`tx:${tx.id}`, () => openMemoSheet({ mode: 'detail', memoId }));
  navigate(`/finance?tx=${encodeURIComponent(tx.id)}`);
}
