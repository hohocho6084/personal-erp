import { closeOverlay, openOverlay } from '../../../platform/overlay/store';
import { BudgetSheet } from './BudgetSheet';

/** 예산 설정(4-2-1)을 연다. ≥768 오른쪽 Sheet / ≤767 하단 Sheet. current = null 이면 신규 설정. */
export function openBudgetSheet(current: number | null, month: string, returnTo?: HTMLElement | null): string {
  const id = openOverlay({
    kind: 'drawer',
    title: current === null ? '예산 설정' : '예산 수정',
    returnTo,
    render: () => <BudgetSheet current={current} month={month} onExit={() => closeOverlay(id, { force: true })} />,
  });
  return id;
}
