/** 열려 있는 카테고리 관리 1개의 Unsaved 상태(M11). Overlay beforeClose 가 읽는다. */
export interface ManagerSession {
  dirty: boolean;
  /** 닫기 시도를 Modal 안 Inline 경고로 보여 준다 */
  warn: () => void;
}

let current: ManagerSession | null = null;

export const managerSession = {
  get: () => current,
  set(s: ManagerSession | null) {
    current = s;
  },
};
