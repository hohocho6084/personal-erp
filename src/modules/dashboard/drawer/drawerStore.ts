import { create } from 'zustand';
import type { DesktopSize, WidgetId } from '../../../domain/widgetRegistry';

/** Drag Add 진행 상태. x,y = 놓일 칸(Grid 밖이면 null) */
export interface AddDrag {
  id: WidgetId;
  size: DesktopSize;
  x: number | null;
  y: number | null;
}

// Drawer 열림 · 추가 결과 안내(aria-live) · 방금 추가한 위젯 강조 · Drag Add 진행 (메모리 State, 저장하지 않음)
interface DrawerState {
  open: boolean;
  live: string;
  highlight: WidgetId | null;
  addDrag: AddDrag | null;
  setOpen(v: boolean): void;
  announce(msg: string): void;
  flash(id: WidgetId): void;
  setAddDrag(d: AddDrag | null): void;
}

let timer: ReturnType<typeof setTimeout> | undefined;

export const useDrawerStore = create<DrawerState>((set) => ({
  open: false,
  live: '',
  highlight: null,
  addDrag: null,
  setOpen: (open) => set(open ? { open } : { open, addDrag: null }),
  announce: (live) => set({ live }),
  flash(id) {
    clearTimeout(timer);
    set({ highlight: id });
    timer = setTimeout(() => set({ highlight: null }), 1800);
  },
  setAddDrag: (addDrag) => set({ addDrag }),
}));
