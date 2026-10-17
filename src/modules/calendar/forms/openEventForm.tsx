import { openOverlay } from '../../../platform/overlay/store';
import type { EventRecord } from '../../../platform/storage/db';
import { EventForm } from './EventForm';

export interface EventFormRequest {
  /** 있으면 수정(2-3 Edit), 없으면 추가(2-3 Add). 수정은 기존 값을 DB에서 읽어 채운다. */
  event?: EventRecord;
  /** Add Prefill: 날짜(기본 오늘) · 시작 시각(선택) */
  date?: string;
  time?: string;
  /** true면 날짜 필드에 Focus(Month에서 선택/오늘이 없어 1일로 채운 경우) */
  focusDate?: boolean;
  /** Add Prefill 제목 · 날짜 비움 · 안내 문구(메모에서 만들기, 6-2) */
  title?: string;
  emptyDate?: boolean;
  notice?: string;
  onSaved?: (event: EventRecord) => void;
  /** 저장이든 취소든 Form 이 닫히면 호출된다(호출 Context 복귀용) */
  onClosed?: () => void;
}

/** 일정 Form(2-3)을 연다. Desktop Modal / Mobile Full-height Sheet. 반환 = Overlay id. */
export function openEventForm(req: EventFormRequest = {}): string {
  return openOverlay({
    kind: 'modal',
    tall: true,
    title: req.event ? '일정 수정' : '일정 추가',
    onClose: req.onClosed,
    render: ({ close }) => (
      <EventForm
        event={req.event}
        date={req.date}
        time={req.time}
        focusDate={req.focusDate}
        title={req.title}
        emptyDate={req.emptyDate}
        notice={req.notice}
        onSaved={req.onSaved}
        close={close}
      />
    ),
  });
}
