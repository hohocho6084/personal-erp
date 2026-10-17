import type { MailSummary } from '../../integrations/mail';
import { closeOverlay, openOverlay } from '../../platform/overlay/store';
import { MailDetailView } from './MailDetailView';

/** 3-2 메일 상세. ≥768 Modal / ≤767 Sheet(OverlayHost 가 결정). 닫으면 호출 Context 로 복귀. */
export function openMailDetail(mail: MailSummary, returnTo?: HTMLElement | null): string {
  let id = '';
  id = openOverlay({
    kind: 'modal',
    tall: true,
    title: '메일 상세',
    returnTo,
    render: () => <MailDetailView mail={mail} close={() => closeOverlay(id)} />,
  });
  return id;
}
