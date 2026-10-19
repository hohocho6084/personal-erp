import { create } from 'zustand';
import { mobileFromDesktop, parseStoredLayout, resolveDesktop, type StoredLayout } from '../../domain/dashboardLayout';
import { KEYS, registerLayoutReload } from './localStore';

// Dashboard Layout 저장소 (TD §9.2). localStorage `myerp.dashboard.layout.v1` + Zustand 미러.
// DEV-1-1 = 읽기 · 검증 · 모바일 최초 생성만. 편집 조작(이동 · 크기 · 추가 · 제거 · 초기화)은 DEV-1-2.
const read = (): StoredLayout => parseStoredLayout(localStorage.getItem(KEYS.dashboardLayout));

interface LayoutStore {
  stored: StoredLayout;
  /** 모바일 Layout 이 없으면 Desktop 순서로 만들어 저장한다(최초 1회, TD-A05) */
  ensureMobile(): void;
  reload(): void;
}

export const useDashboardLayout = create<LayoutStore>((set, get) => ({
  stored: read(),
  ensureMobile() {
    const cur = get().stored;
    if (cur.mobile) return;
    const next: StoredLayout = { ...cur, mobile: { items: mobileFromDesktop(resolveDesktop(cur)) } };
    localStorage.setItem(KEYS.dashboardLayout, JSON.stringify(next));
    set({ stored: next });
  },
  reload() {
    set({ stored: read() });
  },
}));

registerLayoutReload(() => useDashboardLayout.getState().reload());
