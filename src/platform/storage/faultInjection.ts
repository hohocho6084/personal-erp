// 장애/지연 주입(TD-D10). Repository 경계 한 곳에서만 확인한다.
export type FaultMode = 'fail' | 'delay';
export interface Fault {
  target: string; // 예: 'transactions.write' | 'transactions.read'
  mode: FaultMode;
  ms?: number;
}

const faults = new Map<string, Fault>();

export const fault = {
  set(f: Fault): void {
    faults.set(f.target, f);
  },
  clear(target?: string): void {
    if (target) faults.delete(target);
    else faults.clear();
  },
  list(): Fault[] {
    return [...faults.values()];
  },
};

export async function applyFault(target: string): Promise<void> {
  const f = faults.get(target);
  if (!f) return;
  if (f.mode === 'fail') throw new Error(`Injected failure: ${target}`);
  await new Promise((r) => setTimeout(r, f.ms ?? 0));
}
