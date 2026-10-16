import { create } from 'zustand';

// 전역 단일 Slot Toast (FIN3 D11 / CAL2 D7). 새 Toast가 오면 기존 Toast는 즉시 종료된다.
export type DismissReason = 'expired' | 'replaced' | 'action' | 'manual';

export interface ToastInput {
  message: string;
  action?: { label: string; onClick: () => void | Promise<void> };
  durationMs?: number;
  onDismiss?: (reason: DismissReason) => void;
}

interface Toast extends ToastInput {
  id: number;
}

interface ToastState {
  toast: Toast | null;
  show(t: ToastInput): void;
  dismiss(reason?: DismissReason): void;
}

let seq = 0;
let timer: ReturnType<typeof setTimeout> | null = null;

export const useToast = create<ToastState>((set, get) => ({
  toast: null,
  show(input) {
    get().dismiss('replaced');
    const id = ++seq;
    set({ toast: { ...input, id } });
    timer = setTimeout(() => {
      if (get().toast?.id === id) get().dismiss('expired');
    }, input.durationMs ?? 3000);
  },
  dismiss(reason = 'manual') {
    const cur = get().toast;
    if (timer) clearTimeout(timer);
    timer = null;
    if (!cur) return;
    set({ toast: null });
    cur.onDismiss?.(reason);
  },
}));

export const showToast = (t: ToastInput) => useToast.getState().show(t);
