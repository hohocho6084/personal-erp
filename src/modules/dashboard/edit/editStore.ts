import { create } from 'zustand';

// 편집 State (TD §9.4). URL 이 아니라 메모리 State 이므로 새로고침하면 꺼진다(POL2 §14).
interface EditState {
  editing: boolean;
  /** aria-live 안내 문구 */
  live: string;
  setEditing(v: boolean): void;
  announce(msg: string): void;
}

export const useDashboardUi = create<EditState>((set) => ({
  editing: false,
  live: '',
  setEditing: (editing) => set({ editing, live: editing ? '대시보드 편집을 시작했습니다.' : '' }),
  announce: (live) => set({ live }),
}));
