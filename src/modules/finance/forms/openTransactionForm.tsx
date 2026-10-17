import { closeOverlay, openOverlay } from '../../../platform/overlay/store';
import type { TransactionRecord } from '../../../platform/storage/db';
import type { TxType } from '../../../domain/categories';
import { confirmDiscard, formSession, guardLeave } from './formSession';
import { TransactionFormLoader } from './TransactionFormLoader';
import type { TxPrefill } from './txFormModel';

export interface TransactionFormRequest {
  mode: 'new';
  /** 호출 Context 가 채워 주는 값. 이 상태가 Unsaved 비교 기준이다(수정 없이 닫으면 경고 없음). */
  prefill?: TxPrefill;
  /** 지정하면 거래 유형 전환을 고정한다(예: 지출로 기록 = 'expense') */
  lockType?: TxType;
  /** 반복 결제 회차에서 만든 거래임을 남긴다(저장되는 거래의 recurringRuleId · recurringOccurrence) */
  recurring?: { ruleId: string; occurrence: string };
  /** 호출 Context. 닫힐 때 returnTo 로 Focus 를 돌려준다. */
  returnContext?: { label?: 'finance' | 'dashboard' | 'recurring'; returnTo?: HTMLElement | null };
  /** 저장 성공 시에만 호출된다(취소·폐기 시 호출되지 않음) */
  onSaved?: (transaction: TransactionRecord) => void;
  /** 저장이든 취소든 Form 이 닫히면 호출된다(호출 Context 복귀용) */
  onClosed?: () => void;
}

/** 거래 입력 Form(4-3 New)을 연다. Desktop Drawer(Non-modal) / Mobile Bottom Sheet(Backdrop 포함). 반환 = Overlay id. */
export function openTransactionForm(req: TransactionFormRequest = { mode: 'new' }): string {
  let id = '';
  const open = () => {
    id = openOverlay({
      kind: 'drawer',
      title: '거래 입력',
      returnTo: req.returnContext?.returnTo,
      onClose: req.onClosed,
      beforeClose() {
        const s = formSession.get();
        if (!s || !s.dirty) return true;
        confirmDiscard(() => closeOverlay(id, { force: true }));
        return false;
      },
      render: () => (
        <TransactionFormLoader
          mode="new"
          prefill={req.prefill}
          lockType={req.lockType}
          recurring={req.recurring}
          onExit={() => closeOverlay(id, { force: true })}
          onSaved={req.onSaved}
        />
      ),
    });
  };
  // 이미 열린 Form 이 있으면 Unsaved 판단 후 연다. 판단이 필요한 동안 id 는 비어 있다.
  guardLeave(open);
  return id;
}
