import { useState } from 'react';
import { Link } from 'react-router';
import { WEEKDAY_KO, addMonths, monthGrid, monthOf, todayStr } from '../../../domain/dates';
import type { Occurrence } from '../../../domain/recurrence';
import { useSettings } from '../../../platform/storage/localStore';
import { DensityRow, InlineError, Skeleton } from '../../../ui/StatePrimitives';
import { openEventForm } from '../../calendar/forms/openEventForm';
import { openEventDetail } from '../../calendar/detail/openEventDetail';
import { monthLabel, timeRange } from '../../calendar/format';
import { useCalendarData } from '../../calendar/useCalendarData';
import { WidgetFrame } from '../WidgetFrame';
import type { WidgetVariant } from '../variants';

const dots = (n: number) => '●'.repeat(Math.min(3, n));

export function MonthCalendarWidget({ variant }: { variant: WidgetVariant }) {
  const weekStart = useSettings((s) => s.weekStart);
  const today = todayStr();
  const [month, setMonth] = useState(monthOf(today));
  const [picked, setPicked] = useState<string | null>(null);
  const grid = monthGrid(month, weekStart);
  const data = useCalendarData(grid[0], grid[grid.length - 1]);
  const large = variant === 'L';
  const compact = variant === 'compact';
  const sel = picked && monthOf(picked) === month ? picked : monthOf(today) === month ? today : `${month}-01`;
  const title = compact ? '월간 캘린더' : monthLabel(month);

  const cta = (
    <Link to="/calendar" className="text-ink hover:underline">
      캘린더 전체 보기 →
    </Link>
  );

  if (data.loading)
    return (
      <WidgetFrame id="monthCalendar" sizeLabel={variant} title={title}>
        <Skeleton className="h-full min-h-16" />
      </WidgetFrame>
    );
  if (data.error)
    return (
      <WidgetFrame id="monthCalendar" sizeLabel={variant} title={title}>
        <InlineError message="일정을 불러오지 못했습니다." retry={<button type="button" className="underline" onClick={data.retry}>다시 시도</button>} />
      </WidgetFrame>
    );

  let monthCount = 0;
  for (const [d, list] of data.byDate) if (monthOf(d) === month) monthCount += list.length;
  const names = weekStart === 'sun' ? WEEKDAY_KO : [...WEEKDAY_KO.slice(1), WEEKDAY_KO[0]];

  if (compact) {
    const first: Occurrence | undefined = (data.byDate.get(today) ?? [])[0];
    return (
      <WidgetFrame id="monthCalendar" sizeLabel={variant} title={title} footer={cta}>
        <p className="font-mono text-lg text-ink" data-testid="month-count">
          {monthLabel(monthOf(today), true)} · {monthCount}건
        </p>
        {first && <p className="truncate text-sm">{first.event.allDay ? '종일' : first.event.startTime} {first.event.title}</p>}
      </WidgetFrame>
    );
  }

  const nav = (
    <div className="flex items-center gap-1">
      <button type="button" aria-label="이전 달" data-testid="month-prev" onClick={() => setMonth(addMonths(month, -1))} className="size-6 rounded-control text-ink hover:bg-surface-2">
        ‹
      </button>
      <button type="button" aria-label="다음 달" data-testid="month-next" onClick={() => setMonth(addMonths(month, 1))} className="size-6 rounded-control text-ink hover:bg-surface-2">
        ›
      </button>
    </div>
  );

  const calendar = (
    <div role="grid" aria-label={`${monthLabel(month)} 달력`} data-testid="month-grid" className="grid grid-cols-7 text-center text-[11px]">
      {names.map((n) => (
        <div key={n} role="columnheader" className="h-4 text-text/70">
          {n}
        </div>
      ))}
      {grid.map((date) => {
        const count = data.byDate.get(date)?.length ?? 0;
        const inMonth = monthOf(date) === month;
        const isToday = date === today;
        const body = (
          <>
            <span className={`mx-auto flex size-4 items-center justify-center rounded-full ${isToday ? 'bg-ink text-canvas' : ''}`}>{Number(date.slice(8))}</span>
            <span className="block h-2 text-[7px] leading-none tracking-tighter text-event" aria-hidden="true">
              {dots(count)}
            </span>
          </>
        );
        const cls = `h-7 min-w-0 ${inMonth ? '' : 'opacity-40'} ${large && date === sel ? 'rounded-control bg-surface-2' : ''}`;
        const label = `${date.replaceAll('-', '.')}${isToday ? ' 오늘' : ''} 일정 ${count}건`;
        return large ? (
          <button key={date} type="button" role="gridcell" data-date={date} data-today={isToday || undefined} aria-label={label} aria-selected={date === sel} onClick={() => setPicked(date)} className={cls}>
            {body}
          </button>
        ) : (
          <div key={date} role="gridcell" data-date={date} data-today={isToday || undefined} aria-label={label} className={cls}>
            {body}
          </div>
        );
      })}
    </div>
  );

  if (large) {
    const list = data.byDate.get(sel) ?? [];
    return (
      <WidgetFrame id="monthCalendar" sizeLabel={variant} title={title} headerRight={nav} footer={cta}>
        <div className="grid grid-cols-2 gap-4">
          <div>{calendar}</div>
          <section aria-label="선택한 날짜 일정" data-testid="month-panel" className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold" data-testid="month-panel-date">
                {sel.slice(5, 7).replace(/^0/, '')}월 {Number(sel.slice(8))}일
              </span>
              <button type="button" data-testid="month-panel-add" onClick={() => openEventForm({ date: sel })} className="shrink-0 text-xs text-ink hover:underline">
                + 일정 추가
              </button>
            </div>
            {list.length === 0 && <p className="py-2 text-sm text-text/70">일정이 없습니다.</p>}
            {list.slice(0, 5).map((o) => (
              <DensityRow key={`${o.eventId}-${o.date}`}>
                <button type="button" onClick={() => openEventDetail({ eventId: o.eventId, date: o.date })} className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm">
                  <span className="w-24 shrink-0 whitespace-nowrap font-mono text-xs">{timeRange(o)}</span>
                  <span className="min-w-0 flex-1 truncate">{o.event.title}</span>
                </button>
              </DensityRow>
            ))}
          </section>
        </div>
      </WidgetFrame>
    );
  }

  return (
    <WidgetFrame
      id="monthCalendar"
      sizeLabel={variant}
      title={title}
      headerRight={nav}
      footer={
        <div className="flex items-center justify-between gap-2">
          <span data-testid="month-count">이번 달 {monthCount}건</span>
          {cta}
        </div>
      }
    >
      {calendar}
    </WidgetFrame>
  );
}
