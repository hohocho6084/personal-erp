import { create } from 'zustand';
import { defaultDesktopItems, mobileFromDesktop, parseStoredLayout, resolveDesktop, type DesktopItem, type MobileItem, type StoredLayout } from '../../domain/dashboardLayout';
import { KEYS, registerLayoutReload } from './localStore';

// Dashboard Layout 저장소 (TD §9.2). localStorage `myerp.dashboard.layout.v1` + Zustand 미러.
// 편집 조작(이동 · 크기 · 제거 · 초기화)은 즉시 저장한다(POL2 §14). Desktop / Mobile 은 따로 저장한다(§15).
const read = (): StoredLayout => parseStoredLayout(localStorage.getItem(KEYS.dashboardLayout));

interface LayoutStore {
  stored: StoredLayout;
  /** 모바일 Layout 이 없으면 Desktop 순서로 만들어 저장한다(최초 1회, TD-A05) */
  ensureMobile(): void;
  reload(): void;
  /** 편집 결과 즉시 저장. null = 해당 Device 를 Default 로(Desktop) / 재생성(Mobile) */
  setDesktop(items: DesktopItem[] | null): void;
  setMobile(items: MobileItem[]): void;
  /** Device 별 초기화: Desktop = Default(null), Mobile = Default Desktop 순서로 재생성 */
  resetDevice(device: 'desktop' | 'mobile'): void;
}

function persist(next: StoredLayout, set: (s: { stored: StoredLayout }) => void) {
  localStorage.setItem(KEYS.dashboardLayout, JSON.stringify(next));
  set({ stored: next });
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
  setDesktop(items) {
    persist({ ...get().stored, desktop: items ? { items } : null }, set);
  },
  setMobile(items) {
    persist({ ...get().stored, mobile: { items } }, set);
  },
  resetDevice(device) {
    const cur = get().stored;
    persist(
      device === 'desktop' ? { ...cur, desktop: null } : { ...cur, mobile: { items: mobileFromDesktop(defaultDesktopItems()) } },
      set,
    );
  },
}));

registerLayoutReload(() => useDashboardLayout.getState().reload());
