import { useState } from 'react';

/** Year/Month Picker(2-1). 연도 ‹ › 는 Picker 안 연도만 바꾼다. 월 선택 시 onSelect('YYYY-MM'). */
export function MonthPicker({
  month,
  todayMonth,
  onSelect,
}: {
  month: string;
  todayMonth: string;
  onSelect: (month: string) => void;
}) {
  const [year, setYear] = useState(Number(month.slice(0, 4)));
  const nav = 'inline-flex size-11 items-center justify-center rounded-control hover:bg-surface-1 md:size-8';
  return (
    <div className="w-60 max-w-full">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="이전 연도" className={nav} onClick={() => setYear(year - 1)}>
          ‹
        </button>
        <span className="text-sm font-semibold">{year}</span>
        <button type="button" aria-label="다음 연도" className={nav} onClick={() => setYear(year + 1)}>
          ›
        </button>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {Array.from({ length: 12 }, (_, i) => {
          const val = `${year}-${String(i + 1).padStart(2, '0')}`;
          const current = val === month;
          return (
            <button
              key={val}
              type="button"
              aria-pressed={current}
              data-month={val}
              onClick={() => onSelect(val)}
              className={`relative flex h-11 items-center justify-center rounded-control text-sm md:h-9 ${
                current ? 'bg-primary text-paper' : 'hover:bg-surface-1'
              }`}
            >
              {i + 1}월
              {val === todayMonth && (
                <span data-testid="today-month-dot" aria-label="오늘이 속한 월" className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-current" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
