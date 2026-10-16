import { openConfirm } from '../../../platform/overlay/OverlayHost';

/** 열려 있는 거래 Form(New 또는 Edit) 1개. Unsaved 판단(T12)을 한곳에서 한다. */
export interface FormSession {
  kind: 'new' | 'edit';
  dirty: boolean;
  /** 확인 없이 Form 을 벗어난다. New = Form Overlay 닫기, Edit = Detail 복귀 */
  exit: () => void;
}

let current: FormSession | null = null;

export const formSession = {
  get: () => current,
  set(s: FormSession | null) {
    current = s;
  },
};

/** T12 Confirmation. [계속 수정] = 아무것도 하지 않음, [저장하지 않고 나가기] = onLeave. */
export function confirmDiscard(onLeave: () => void, onDismiss?: () => void): string {
  return openConfirm({
    title: '변경사항이 저장되지 않았습니다.',
    message: '수정한 내용을 저장하지 않고 나갈까요?',
    confirmLabel: '저장하지 않고 나가기',
    cancelLabel: '계속 수정',
    onConfirm: onLeave,
    onDismiss,
  });
}

/**
 * Form 을 벗어나는 다른 동작(다른 거래 선택 · 카테고리 관리 · 새 Form)의 관문.
 * 열린 Form 이 없거나 변경이 없으면 정리하고 바로 진행, 변경이 있으면 확인 후 진행한다.
 */
export function guardLeave(proceed: () => void): void {
  const s = current;
  if (!s) return proceed();
  if (!s.dirty) {
    s.exit();
    return proceed();
  }
  confirmDiscard(() => {
    s.exit();
    proceed();
  });
}
