import { useToast, type DismissReason } from './toast';

// UndoManager: 즉시 반영 + 5초 복원 Snapshot (TD-D16). 전역 단일 Slot.
export const UNDO_MS = 5000;

export interface UndoInput {
  message: string;
  /** [되돌리기] 누르면 Snapshot 복원 */
  restore: () => void | Promise<void>;
  /** 5초 경과 / 새 Toast 발생 / 이탈 = 삭제 확정 */
  finalize?: () => void;
}

export function pushUndo({ message, restore, finalize }: UndoInput): void {
  useToast.getState().show({
    message,
    durationMs: UNDO_MS,
    action: { label: '되돌리기', onClick: restore },
    onDismiss: (reason: DismissReason) => {
      if (reason !== 'action') finalize?.();
    },
  });
}

/** Context 이탈 등으로 Undo를 확정한다. */
export function commitUndo(): void {
  useToast.getState().dismiss('manual');
}
