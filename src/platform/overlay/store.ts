import type { ReactNode } from 'react';
import { create } from 'zustand';

// Overlay = Page가 아닌 State (TD-D04/D17). Stack + Return Context.
export type OverlayKind = 'modal' | 'drawer' | 'sheet' | 'confirm';

export interface OverlayEntry {
  id: string;
  kind: OverlayKind;
  title: string;
  render: (ctx: { close: () => void }) => ReactNode;
  /** 이 층이 열리면 아래 층을 숨긴다(예: 6-2-1이 6-2를 숨김) */
  hidesBelow?: boolean;
  /** Mobile에서 Sheet를 전체 높이로 연다 */
  tall?: boolean;
  /** 닫힐 때 Focus를 돌려줄 요소(기본 = 열 때의 document.activeElement) */
  returnTo?: HTMLElement | null;
  onClose?: () => void;
}

export type OpenInput = Omit<OverlayEntry, 'id'>;

interface OverlayState {
  stack: OverlayEntry[];
  open(entry: OpenInput): string;
  close(id: string): void;
  closeTop(): void;
  closeAll(): void;
}

let seq = 0;

function restoreFocus(el: HTMLElement | null | undefined) {
  if (el && el.isConnected) requestAnimationFrame(() => el.focus());
}

export const useOverlays = create<OverlayState>((set, get) => ({
  stack: [],
  open(entry) {
    const id = `ov-${++seq}`;
    const opener = entry.returnTo ?? (document.activeElement as HTMLElement | null);
    set((s) => ({ stack: [...s.stack, { ...entry, id, returnTo: opener }] }));
    return id;
  },
  close(id) {
    const entry = get().stack.find((e) => e.id === id);
    if (!entry) return;
    set((s) => ({ stack: s.stack.filter((e) => e.id !== id) }));
    entry.onClose?.();
    restoreFocus(entry.returnTo);
  },
  closeTop() {
    const top = get().stack.at(-1);
    if (top) get().close(top.id);
  },
  closeAll() {
    [...get().stack].reverse().forEach((e) => get().close(e.id));
  },
}));

export const openOverlay = (e: OpenInput) => useOverlays.getState().open(e);
export const closeOverlay = (id: string) => useOverlays.getState().close(id);
