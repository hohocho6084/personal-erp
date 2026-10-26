import { useEffect, useRef, useState } from 'react';
import { useBreakpoint } from '../../../platform/breakpoint';
import { useSettings, type Settings } from '../../../platform/storage/localStore';

const OPTIONS: { value: Settings['weekStart']; label: string }[] = [
  { value: 'mon', label: '월요일' },
  { value: 'sun', label: '일요일' },
];

export function GeneralPage() {
  const mobile = useBreakpoint().presentation === 'mobile';
  const weekStart = useSettings((s) => s.weekStart);
  const setWeekStart = useSettings((s) => s.setWeekStart);
  const [saved, setSaved] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const choose = (v: Settings['weekStart']) => {
    if (v === weekStart) return;
    setWeekStart(v);
    setSaved(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaved(false), 1500);
  };

  return (
    <section aria-label="일반" data-testid="general-page" className="rounded-card border border-border bg-paper p-5">
      <div className={mobile ? 'flex flex-col gap-3' : 'flex items-center justify-between gap-6'}>
        <div>
          <h2 id="week-start-label" className="text-base font-semibold text-ink">주 시작일</h2>
          <p className="mt-1 text-sm">캘린더 월 보기의 요일 순서에 적용됩니다.</p>
        </div>
        <div
          role="radiogroup"
          aria-labelledby="week-start-label"
          data-testid="week-start"
          className={`flex gap-1 rounded-control bg-surface-1 p-1 ${mobile ? 'w-full' : ''}`}
        >
          {OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={weekStart === o.value}
              onClick={() => choose(o.value)}
              className={`min-h-9 rounded-control px-4 text-sm ${mobile ? 'flex-1' : ''} ${
                weekStart === o.value ? 'bg-surface-3 font-semibold text-ink' : 'text-ink hover:bg-paper'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <p role="status" data-testid="saved-indicator" className="mt-3 min-h-5 text-sm">
        {saved ? '저장됨 ✓' : ''}
      </p>
    </section>
  );
}
