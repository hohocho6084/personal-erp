// "지금"은 항상 now()를 통한다(TD-D10, TD-D14). 운영에서는 실제 시각만 반환한다.
let fixed: number | null = null;

export function now(): Date {
  return fixed === null ? new Date() : new Date(fixed);
}

/** 로컬 시각 문자열('2026-09-01T09:00')을 고정 시각으로 쓴다. */
export function setNow(iso: string): void {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) throw new Error(`Invalid date: ${iso}`);
  fixed = t;
}

export function resetNow(): void {
  fixed = null;
}
