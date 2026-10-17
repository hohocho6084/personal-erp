import { todayStr } from '../../domain/dates';
import type { TransactionRecord } from '../../platform/storage/db';
import { useOverlays } from '../../platform/overlay/store';
import { openEventForm } from '../calendar';
import { openTransactionForm } from '../finance';
import { openMemoSheet } from '../memo';

type Opts = { returnTo?: HTMLElement | null };

/** 일정 추가(2-3 Add · 오늘 · 시간 비움) */
export const quickAddEvent = () => openEventForm({ date: todayStr() });
/** 지출 입력(4-3 New · 오늘 · 지출) */
export const quickAddExpense = ({ returnTo }: Opts = {}) =>
  openTransactionForm({ mode: 'new', prefill: { type: 'expense', date: todayStr() }, returnContext: { returnTo } });
/** 메모(6-2 New). 대시보드 위젯의 한 줄 입력과는 별개 */
export const quickAddMemo = ({ returnTo }: Opts = {}) => openMemoSheet({ mode: 'new', returnTo });
/** 최근 입력 = 같은 값(거래명·카테고리·금액·결제수단), 날짜 = 오늘 */
export const quickAddRecent = (t: TransactionRecord, { returnTo }: Opts = {}) =>
  openTransactionForm({
    mode: 'new',
    prefill: { type: 'expense', title: t.title, categoryId: t.categoryId, amount: t.amount, method: t.method, date: todayStr() },
    returnContext: { returnTo },
  });

/** 다른 Form/Modal 이 열려 있으면 단축키를 무시한다 */
export const canUseShortcut = () => useOverlays.getState().stack.length === 0;
