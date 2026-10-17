import { openOverlay } from '../../../platform/overlay/store';
import { EventDetail } from './EventDetail';

export interface EventDetailRequest {
  eventId: string;
  /** 눌러서 연 회차의 날짜(YYYY-MM-DD). 삭제 범위의 기준이 된다. */
  date: string;
  /** 닫힐 때 호출(호출 Context 복귀용: 예 6-2 Detail) */
  onClosed?: () => void;
}

/** 일정 상세(2-4)를 연다. Desktop Modal / Mobile Sheet. 반환 = Overlay id. */
export function openEventDetail(req: EventDetailRequest): string {
  return openOverlay({
    kind: 'modal',
    title: '일정 상세',
    onClose: req.onClosed,
    render: ({ close }) => <EventDetail eventId={req.eventId} date={req.date} close={close} />,
  });
}
