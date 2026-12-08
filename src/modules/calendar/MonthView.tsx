import { useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  WEEKDAY_KO,
  addDays,
  addMonths,
  monthGrid,
  monthOf,
  todayStr,
  validDateStr,
  validMonthStr,
  weekdayOf,
} from '../../domain/dates';
import { useBreakpoint } from '../../platform/breakpoint';
import { useSettings } from '../../platform/storage/localStore';
import { InlineError, EmptyState } from '../../ui/StatePrimitives';
import type { Occurrence } from '../../domain/recurrence';
import { CalendarHeader } from './CalendarHeader';
import { MonthPicker } from './MonthPicker';
import { openEventDetail } from './detail/openEventDetail';
import { requestAddEvent } from './entry';
import { dayLabel, monthLabel, previewText } from './format';
import { useCalendarData } from './useCalendarData';

const MAX_PREVIEW = 3;

export function MonthView() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const weekStart = useSettings((s) => s.weekStart);
  const { presentation } = useBreakpoint();
  const mobile = presentation === 'mobile';

  const today = todayStr();
  const todayMonth = monthOf(today);
  const month = validMonthStr(params.get('month')) ?? todayMonth;
  const sel = validDateStr(params.get('sel'));

  const grid = monthGrid(month, weekStart);
  const data = useCalendarData(grid[0], grid[grid.length - 1]);

  let monthCount = 0;
  for (const [d, list] of data.byDate) if (monthOf(d) === month) monthCount += list.length;

  const go = (m: string, s?: string) =>
    navigate(`/calendar?month=${m}${s ? `&sel=${s}` : ''}`);

  const rootRef = useRef<HTMLDivElement>(null);
  const [focusDate, setFocusDate] = useState<string | null>(null);
  const defaultFocus = sel && grid.includes(sel) ? sel : grid.includes(today) ? today : `${month}-01`;
  const active = focusDate && grid.includes(focusDate) ? focusDate : defaultFocus;

  // D17: 선택 날짜 -> (보는 달이 오늘의 달이면 오늘) -> 보는 달 1일
  const prefill = sel ?? (month === todayMonth ? today : `${month}-01`);
  const fallbackFirst = !sel && month !== todayMonth;

  const onCellKey = (e: KeyboardEvent, date: string) => {
    const delta: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const d = delta[e.key];
    if (d === undefined) return;
    e.preventDefault();
    const target = addDays(date, d);
    if (!grid.includes(target)) return;
    setFocusDate(target);
    rootRef.current?.querySelector<HTMLElement>(`[data-cell="${target}"]`)?.focus();
  };

  const onCell = (date: string) => {
    if (monthOf(date) !== month) go(monthOf(date), date);
    else navigate(`/calendar/day/${date}`);
  };

  const head = weekStart === 'mon' ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
  const weeks = Array.from({ length: grid.length / 7 }, (_, i) => grid.slice(i * 7, i * 7 + 7));
  const empty = !data.loading && !data.error && data.total === 0;

  return (
    <section aria-label="월 뷰" className="flex flex-col gap-3">
      <h1 className="sr-only">캘린더</h1>
      <CalendarHeader
        prevLabel="이전 월"
        nextLabel="다음 월"
        selectorLabel={monthLabel(month)}
        selectorShort={monthLabel(month, true)}
        pickerTitle="연·월 선택"
        renderPicker={(close) => (
          <MonthPicker
            month={month}
            todayMonth={todayMonth}
            onSelect={(m) => {
              close();
              go(m);
            }}
          />
        )}
        onPrev={() => go(addMonths(month, -1))}
        onNext={() => go(addMonths(month, 1))}
        onToday={() => go(todayMonth)}
        onAdd={() => requestAddEvent({ date: prefill, focusDate: fallbackFirst })}
      />

      {data.error && (
        <InlineError
          message="일정을 불러오지 못했습니다."
          retry={
            <button type="button" className="underline" onClick={data.retry}>
              다시 시도
            </button>
          }
        />
      )}

      <div className="relative">
        <div
          role="grid"
          aria-label={`${monthLabel(month)} 일정`}
          aria-busy={data.loading}
          data-testid="month-grid"
          className="overflow-hidden rounded-card border border-border"
        >
          <div role="row" className="grid grid-cols-7 border-b border-border bg-surface-1 text-center text-xs">
            {head.map((wd) => (
              <div
                key={wd}
                role="columnheader"
                data-weekend={wd === 0 || wd === 6 || undefined}
                className={`py-1.5 ${wd === 0 ? 'text-event' : wd === 6 ? 'text-event' : ''}`}
              >
                {WEEKDAY_KO[wd]}
              </div>
            ))}
          </div>
          <div ref={rootRef}>
            {weeks.map((week) => (
              <div key={week[0]} role="row" className="grid grid-cols-7">
                {week.map((date) => (
                  <Cell
                    key={date}
                    date={date}
                    outside={monthOf(date) !== month}
                    isToday={date === today}
                    selected={date === sel}
                    roving={date === active}
                    mobile={mobile}
                    loading={data.loading}
                    items={data.byDate.get(date) ?? []}
                    onOpen={() => onCell(date)}
                    onAdd={() => requestAddEvent({ date })}
                    onKeyDown={(e) => onCellKey(e, date)}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        {data.loading && <span role="status" className="sr-only">일정을 불러오는 중</span>}
        {empty && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="pointer-events-auto rounded-card border border-border bg-paper/95 px-6 py-2">
              <EmptyState
                message="아직 등록된 일정이 없습니다"
                cta={
                  <button
                    type="button"
                    onClick={() => requestAddEvent({ date: prefill, focusDate: fallbackFirst })}
                    className="min-h-11 rounded-control bg-primary px-4 text-sm text-paper hover:bg-primary-hover md:min-h-9"
                  >
                    + 첫 일정 추가
                  </button>
                }
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs">
        <span data-testid="month-count">
          {Number(month.slice(5))}월 일정 {data.loading ? '-' : monthCount}건
        </span>
        <span className="inline-flex items-center gap-1">
          <span aria-hidden="true" className="inline-block h-3 w-1 bg-event" />
          시간 일정
        </span>
        <span className="inline-flex items-center gap-1">
          <span aria-hidden="true" className="inline-block h-3 w-3 bg-ink" />
          종일
        </span>
      </div>
    </section>
  );
}

function Cell({
  date,
  outside,
  isToday,
  selected,
  roving,
  mobile,
  loading,
  items,
  onOpen,
  onAdd,
  onKeyDown,
}: {
  date: string;
  outside: boolean;
  isToday: boolean;
  selected: boolean;
  roving: boolean;
  mobile: boolean;
  loading: boolean;
  items: Occurrence[];
  onOpen: () => void;
  onAdd: () => void;
  onKeyDown: (e: KeyboardEvent) => void;
}) {
  const wd = weekdayOf(date);
  const count = items.length;
  const border = isToday ? 'border-2 border-ink bg-surface-1' : selected ? 'border border-dashed border-ink bg-surface-1/60' : 'border border-border';
  const hidden = count - MAX_PREVIEW;
  return (
    <div
      role="gridcell"
      aria-selected={selected}
      data-date={date}
      data-today={isToday || undefined}
      data-selected={selected || undefined}
      data-outside={outside || undefined}
      className={`group relative ${mobile ? 'min-h-12' : 'h-28'} overflow-hidden ${border}`}
    >
      <button
        type="button"
        data-cell={date}
        tabIndex={roving ? 0 : -1}
        aria-label={`${dayLabel(date)}, 일정 ${loading ? '불러오는 중' : `${count}건`}`}
        onClick={onOpen}
        onKeyDown={onKeyDown}
        className="absolute inset-0 rounded-none hover:bg-surface-1/50"
      />
      <div className="pointer-events-none relative flex h-full flex-col gap-0.5 p-1">
        <span
          className={`text-xs ${outside ? 'text-slate' : wd === 0 || wd === 6 ? 'text-event' : ''} ${isToday ? 'font-bold' : ''}`}
        >
          {Number(date.slice(8))}
        </span>
        {loading ? (
          <div data-skeleton aria-hidden="true" className="mt-1 h-3 w-3/4 animate-pulse rounded bg-surface-2" />
        ) : mobile ? (
          <MobileMarks items={items} />
        ) : (
          <>
            {items.slice(0, MAX_PREVIEW).map((o) => (
              <button
                key={`${o.eventId}`}
                type="button"
                tabIndex={-1}
                data-preview={o.event.allDay ? 'allday' : 'timed'}
                onClick={() => openEventDetail({ eventId: o.eventId, date })}
                className={`pointer-events-auto block w-full truncate px-1 text-left text-[11px] leading-4 ${
                  o.event.allDay ? 'bg-ink text-paper' : 'border-l-4 border-event bg-surface-1/70'
                } `}
              >
                {previewText(o)}
              </button>
            ))}
            {hidden > 0 && (
              <button
                type="button"
                tabIndex={-1}
                onClick={onOpen}
                className="pointer-events-auto self-start px-1 text-[11px] text-ink underline"
              >
                + {hidden}개 더
              </button>
            )}
          </>
        )}
      </div>
      {!mobile && (
        <button
          type="button"
          aria-label={`${dayLabel(date)} 일정 추가`}
          tabIndex={-1}
          onClick={onAdd}
          className="absolute right-0.5 top-0.5 inline-flex size-6 items-center justify-center rounded-control bg-paper text-sm text-ink opacity-0 hover:bg-surface-2 focus-visible:opacity-100 group-hover:opacity-100"
        >
          ＋
        </button>
      )}
    </div>
  );
}

function MobileMarks({ items }: { items: Occurrence[] }) {
  if (items.length === 0) return null;
  if (items.length >= 4)
    return (
      <span data-marks="count" className="text-center text-xs font-semibold">
        {items.length}
      </span>
    );
  return (
    <span data-marks="dots" className="flex justify-center gap-0.5 text-xs leading-none" aria-hidden="true">
      {items.map((o, i) => (
        <span key={i}>{o.event.allDay ? '▪' : '•'}</span>
      ))}
    </span>
  );
}
