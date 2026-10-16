import { openConfirm } from '../../../platform/overlay/OverlayHost';
import { transactionsRepo, type DeletedTx } from '../../../platform/storage/repositories/transactions';
import { showToast } from '../../../platform/toast';
import { pushUndo } from '../../../platform/undo';
import type { TransactionRecord } from '../../../platform/storage/db';

async function run(tx: TransactionRecord, onDeleted: () => void): Promise<void> {
  let snap: DeletedTx | null;
  try {
    snap = await transactionsRepo.remove(tx.id);
  } catch {
    showToast({
      message: '거래를 삭제하지 못했습니다.',
      durationMs: 5000,
      action: { label: '재시도', onClick: () => run(tx, onDeleted) },
    });
    return;
  }
  onDeleted();
  if (!snap) return;
  const deleted = snap;
  pushUndo({
    message: '거래가 삭제되었습니다.',
    restore: async () => {
      try {
        await transactionsRepo.restore(deleted);
      } catch {
        showToast({ message: '거래를 되돌리지 못했습니다.' });
      }
    },
    // 5초 경과 · 다른 거래 삭제 · Page 이탈 = 삭제 확정(영수증 영구 삭제)
    finalize: () => void transactionsRepo.finalize(deleted),
  });
}

/** 4-1-1 삭제 확인(FIN3 D8). 확정되면 onDeleted(상세 닫기) 후 5초 Undo Toast. */
export function confirmDeleteTransaction(opts: { tx: TransactionRecord; onDeleted: () => void }): string {
  return openConfirm({
    title: '이 거래를 삭제할까요?',
    message: '삭제한 거래는 거래 목록에서 제거됩니다.',
    confirmLabel: '삭제',
    destructive: true,
    onConfirm: () => void run(opts.tx, opts.onDeleted),
  });
}
