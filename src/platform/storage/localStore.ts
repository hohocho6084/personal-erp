import { create } from 'zustand';

// localStorage Key (TD §7.2)
export const KEYS = {
  settings: 'myerp.settings.v1',
  dashboardLayout: 'myerp.dashboard.layout.v1',
  notifications: 'myerp.notifications.v1',
} as const;

export interface Settings {
  weekStart: 'mon' | 'sun';
}
export const DEFAULT_SETTINGS: Settings = { weekStart: 'mon' };

export function readSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const v = JSON.parse(raw) as Partial<Settings>;
    return { weekStart: v.weekStart === 'sun' ? 'sun' : 'mon' };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface SettingsState extends Settings {
  setWeekStart(v: Settings['weekStart']): void;
  reload(): void;
}

export const useSettings = create<SettingsState>((set) => ({
  ...readSettings(),
  setWeekStart(weekStart) {
    localStorage.setItem(KEYS.settings, JSON.stringify({ weekStart }));
    set({ weekStart });
  },
  reload() {
    set(readSettings());
  },
}));

// 알림 읽음/나중에 상태 (TD-D21). 알림 항목 자체는 저장하지 않는다.
export interface NotifState {
  read: string[];
  /** 알림 ID -> 해제 시각 'YYYY-MM-DDTHH:mm' (로컬) */
  snoozeUntil: Record<string, string>;
}
const EMPTY_NOTIF: NotifState = { read: [], snoozeUntil: {} };

export function readNotifState(): NotifState {
  try {
    const raw = localStorage.getItem(KEYS.notifications);
    if (!raw) return EMPTY_NOTIF;
    const v = JSON.parse(raw) as Partial<NotifState>;
    return {
      read: Array.isArray(v.read) ? v.read.filter((x) => typeof x === 'string') : [],
      snoozeUntil: v.snoozeUntil && typeof v.snoozeUntil === 'object' ? v.snoozeUntil : {},
    };
  } catch {
    return EMPTY_NOTIF;
  }
}

interface NotifStore extends NotifState {
  markRead(ids: string[]): void;
  snooze(id: string, until: string): void;
  reload(): void;
}

export const useNotifState = create<NotifStore>((set) => {
  const save = (next: NotifState) => {
    localStorage.setItem(KEYS.notifications, JSON.stringify(next));
    set(next);
  };
  return {
    ...readNotifState(),
    markRead(ids) {
      // 저장소를 다시 읽어 다른 탭의 변경을 덮어쓰지 않는다.
      const cur = readNotifState();
      save({ ...cur, read: [...new Set([...cur.read, ...ids])] });
    },
    snooze(id, until) {
      const cur = readNotifState();
      save({ ...cur, snoozeUntil: { ...cur.snoozeUntil, [id]: until } });
    },
    reload() {
      set(readNotifState());
    },
  };
});
// 다른 탭에서 바뀐 값을 반영한다.
// dashboardLayoutStore 는 이 파일을 import 하므로(KEYS) 순환을 피하려고 reload 훅을 등록 방식으로 둔다.
let layoutReload: () => void = () => {};
export function registerLayoutReload(fn: () => void): void {
  layoutReload = fn;
}

export function installStorageSync(): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEYS.settings || e.key === null) useSettings.getState().reload();
    if (e.key === KEYS.notifications || e.key === null) useNotifState.getState().reload();
    if (e.key === KEYS.dashboardLayout || e.key === null) layoutReload();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}

export function clearLocalStore(): void {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  localStorage.removeItem('myerp.dev.mailMock.v1');
  useSettings.getState().reload();
  useNotifState.getState().reload();
  layoutReload();
}
