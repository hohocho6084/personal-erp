import { useSyncExternalStore } from 'react';

// TD-D18 / §12: desktop >=1024, tablet 768-1023, mobile <=767. 이 파일이 유일한 근거다.
export type Tier = 'desktop' | 'tablet' | 'mobile';
export type Presentation = 'desktop' | 'mobile';

export function tierOf(width: number): Tier {
  if (width >= 1024) return 'desktop';
  if (width >= 768) return 'tablet';
  return 'mobile';
}

export function presentationOf(tier: Tier): Presentation {
  return tier === 'mobile' ? 'mobile' : 'desktop';
}

const QUERIES = ['(min-width: 1024px)', '(min-width: 768px)'];

function subscribe(cb: () => void) {
  const mqls = QUERIES.map((q) => window.matchMedia(q));
  mqls.forEach((m) => m.addEventListener('change', cb));
  return () => mqls.forEach((m) => m.removeEventListener('change', cb));
}

function snapshot(): Tier {
  return tierOf(window.innerWidth);
}

export function useBreakpoint(): { tier: Tier; presentation: Presentation } {
  const tier = useSyncExternalStore(subscribe, snapshot, () => 'desktop' as Tier);
  return { tier, presentation: presentationOf(tier) };
}

/** <=480 (FIN3 Responsive Rule: 거래 Row 2줄 · 요약 상위 3). Tier 와 별개의 세부 분기. */
export function useCompact(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia('(max-width: 480px)');
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.innerWidth <= 480,
    () => false,
  );
}
