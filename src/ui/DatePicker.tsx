import { useState } from 'react';
import { WEEKDAY_KO, addMonths, monthGrid, monthOf } from '../domain/dates';
import { useSettings } from '../platform/storage/localStore';

/** 월 달력 Picker(2-2 Date Picker). 날짜 선택 즉시 onSelect 를 호출한다. */
export function DatePicker({
  selected,
  today,
  onSelect,
  onToday,
}: {
  selected: string;
  today: string;
  onSelect: (date: string) => void;
  onToday: () => void;
}) {
  const weekStart = useSettings((s) => s.weekStart);
  const [view, setView] = useState(monthOf(selected));
  const [y, m] = view.split('-');
  const head = weekStart === 'mon' ? [...WEEKDAY_KO.slice(1), WEEKDAY_KO[0]] : WEEKDAY_KO;
  const nav = 'inline-flex size-11 items-center justify-center rounded-control hover:bg-surface-1 md:size-8';
  return (
    <div className="w-64 max-w-full">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="이전 달" className={nav} onClick={() => setView(addMonths(view, -1))}>
          ‹
        </button>
        <span className="text-sm font-semibold">
          {y}년 {Number(m)}월
        </span>
        <button type="button" aria-label="다음 달" className={nav} onClick={() => setView(addMonths(view, 1))}>
          ›
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-xs" role="group" aria-label={`${y}년 ${Number(m)}월`}>
        {head.map((w) => (
          <div key={w} aria-hidden="true" className="py-1">
            {w}
          </div>
        ))}
        {monthGrid(view, weekStart).map((d) => {
          const out = monthOf(d) !== view;
          const isSel = d === selected;
          return (
            <button
              key={d}
              type="button"
              aria-label={`${d.slice(0, 4)}년 ${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일`}
              aria-pressed={isSel}
              onClick={() => onSelect(d)}
              className={`flex h-11 items-center justify-center rounded-control text-sm md:h-8 ${
                isSel ? 'bg-primary text-paper' : out ? 'text-slate hover:bg-surface-1' : 'hover:bg-surface-1'
              } ${d === today && !isSel ? 'font-bold underline' : ''}`}
            >
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
      <button type="button" onClick={onToday} className="mt-2 min-h-11 w-full rounded-control border border-ink/30 text-sm text-ink md:min-h-8">
        오늘로
      </button>
    </div>
  );
}
