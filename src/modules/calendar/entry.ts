import { openEventForm } from './forms/openEventForm';

// 일정 추가 진입점(월/일 뷰의 ＋ · [+ 일정] · 빈 시간대 · Empty CTA). Form(2-3)을 연다.
export interface AddEventRequest {
  date: string;
  time?: string;
  focusDate?: boolean;
}

export function requestAddEvent(req: AddEventRequest): void {
  openEventForm(req);
}
