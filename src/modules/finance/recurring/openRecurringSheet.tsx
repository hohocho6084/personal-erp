import { closeOverlay, openOverlay } from '../../../platform/overlay/store';
import type { RecurringRuleRecord } from '../../../platform/storage/db';
import { RecurringSheet } from './RecurringSheet';

/** 반복 결제 설정(4-5-1)을 연다. ≥768 오른쪽 Sheet / ≤767 하단 Sheet. existing 없으면 신규. */
export function openRecurringSheet(existing: RecurringRuleRecord | null, returnTo?: HTMLElement | null): string {
  const id = openOverlay({
    kind: 'drawer',
    title: existing ? '반복 결제 수정' : '반복 결제 추가',
    returnTo,
    render: () => <RecurringSheet existing={existing} onExit={() => closeOverlay(id, { force: true })} />,
  });
  return id;
}
