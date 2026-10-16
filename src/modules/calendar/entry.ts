// 일정 추가 진입점. Form(2-3)은 DEV-2-3이 이 함수를 연결한다. 이 Unit에서는 호출 지점만 둔다.
export interface AddEventRequest {
  date: string;
  time?: string;
}

export function requestAddEvent(_req: AddEventRequest): void {
  void _req;
}
