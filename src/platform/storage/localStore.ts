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

// 다른 탭에서 바뀐 값을 반영한다.
export function installStorageSync(): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEYS.settings || e.key === null) useSettings.getState().reload();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}

export function clearLocalStore(): void {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  localStorage.removeItem('myerp.dev.mailMock.v1');
  useSettings.getState().reload();
}
