import { Link } from 'react-router';
import { addDays, parseDateStr, todayStr, WEEKDAY_KO } from '../../../domain/dates';
import { weekRange } from '../../../domain/memoRules';
import type { Occurrence } from '../../../domain/recurrence';
import { useSettings } from '../../../platform/storage/localStore';
import { DensityRow, EmptyState, InlineError, Skeleton } from '../../../ui/StatePrimitives';
import { freeGaps, layoutTimed, toMin } from '../../calendar/dayLayout';
import { openEventDetail } from '../../calendar/detail/openEventDetail';
import { openEventForm } from '../../calendar/forms/openEventForm';
import { useCalendarData } from '../../calendar/useCalendarData';
import { WidgetFrame } from '../WidgetFrame';
import type { WidgetVariant } from '../variants';

const LIMIT = { M: 3, L: 5, W: 5, standard: 3, compact: 1 } as const;
const AFTER_LIMIT = 4;
const DAY_FROM = 8 * 60;
const DAY_TO = 22 * 60;
const MIN_GAP = 60;
const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const timeOf = (o: Occurrence) => (o.event.allDay || !o.event.startTime ? '종일' : o.event.startTime);

type Row = { kind: 'event'; occ: Occurrence } | { kind: 'gap'; time: string };

/** 오늘 일정 최대 limit건 + 빈 시간 1줄을 시간순으로 놓는다. 빈 시간은 일정 건수에 포함하지 않는다. */
function buildRows(today: Occurrence[], limit: number): Row[] {
  const shown = today.slice(0, limit);
  const timed = today.filter((o) => !o.event.allDay && o.event.startTime);
  const gap = freeGaps(layoutTimed(timed).placed, DAY_FROM, DAY_TO, MIN_GAP)[0];
  const rows: Row[] = shown.map((occ) => ({ kind: 'event', occ }));
  if (!gap) return rows;
  const at = gap[0];
  const idx = rows.findIndex((r) => r.kind === 'event' && !r.occ.event.allDay && toMin(r.occ.event.startTime) > at);
  const gapRow: Row = { kind: 'gap', time: hhmm(at) };
  if (idx === -1) rows.push(gapRow);
  else rows.splice(idx, 0, gapRow);
  return rows;
}

function EventRow({ occ, date }: { occ: Occurrence; date: string }) {
  return (
    <DensityRow>
      <button
        type="button"
        data-testid="timeline-event"
        onClick={() => openEventDetail({ eventId: occ.eventId, date })}
        className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm"
      >
        <span className="w-11 shrink-0 font-mono text-xs">{timeOf(occ)}</span>
        <span className="min-w-0 flex-1 truncate">{occ.event.title}</span>
      </button>
    </DensityRow>
  );
}

function GapRow({ time, date }: { time: string; date: string }) {
  return (
    <DensityRow>
      <button
        type="button"
        data-testid="timeline-gap"
        onClick={() => openEventForm({ date, time })}
        className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm text-text/70"
      >
        <span className="w-11 shrink-0 font-mono text-xs">{time}</span>
        <span className="min-w-0 flex-1 truncate">비어 있음 — 클릭해 추가</span>
      </button>
    </DensityRow>
  );
}

const linkCls = 'text-ink hover:underline';

export function TimelineWidget({ variant }: { variant: WidgetVariant }) {
  const weekStart = useSettings((s) => s.weekStart);
  const today = todayStr();
  const [wFrom, wTo] = weekRange(today, weekStart);
  const from = wFrom < today ? wFrom : today;
  const laterEnd = addDays(today, 30);
  const to = wTo > laterEnd ? wTo : laterEnd;
  const data = useCalendarData(from, to);

  const d = parseDateStr(today);
  const title = `오늘 타임라인 · ${d.getMonth() + 1}/${d.getDate()} (${WEEKDAY_KO[d.getDay()]})`;
  const mobile = variant === 'compact' || variant === 'standard';
  const key = (variant === 'S' ? 'M' : variant) as keyof typeof LIMIT;
  const limit = LIMIT[key];

  if (data.loading)
    return (
      <WidgetFrame id="timeline" sizeLabel={variant} title={title}>
        <Skeleton className="h-full min-h-16" />
      </WidgetFrame>
    );
  if (data.error)
    return (
      <WidgetFrame id="timeline" sizeLabel={variant} title={title}>
        <InlineError message="일정을 불러오지 못했습니다." retry={<button type="button" className="underline" onClick={data.retry}>다시 시도</button>} />
      </WidgetFrame>
    );

  const todayOccs = data.byDate.get(today) ?? [];
  let weekCount = 0;
  for (let dd = wFrom; dd <= wTo; dd = addDays(dd, 1)) weekCount += data.byDate.get(dd)?.length ?? 0;
  const tomorrow = addDays(today, 1);
  const later: Occurrence[] = [];
  for (let dd = tomorrow; dd <= laterEnd; dd = addDays(dd, 1)) later.push(...(data.byDate.get(dd) ?? []));
  const tomorrowOccs = data.byDate.get(tomorrow) ?? [];

  const rest = Math.max(0, todayOccs.length - limit);
  const cta = (
    <Link to="/calendar" className={linkCls}>
      캘린더 전체 보기 →
    </Link>
  );
  const addBtn = !mobile && (
    <button type="button" data-testid="timeline-add" onClick={() => openEventForm({ date: today })} className="shrink-0 text-xs text-ink hover:underline">
      + 일정 추가
    </button>
  );

  // 모바일 Compact: 핵심 숫자 + 항목 1개
  if (variant === 'compact') {
    return (
      <WidgetFrame id="timeline" sizeLabel={variant} title={title} footer={cta}>
        <p className="font-mono text-lg text-ink" data-testid="timeline-count">
          오늘 {todayOccs.length}건
        </p>
        {todayOccs[0] ? <EventRow occ={todayOccs[0]} date={today} /> : <p className="text-sm text-text/70">오늘 일정이 없습니다.</p>}
      </WidgetFrame>
    );
  }

  const todayList = (
    <div data-testid="timeline-today">
      {todayOccs.length === 0 && <EmptyState message="오늘 일정이 없습니다." />}
      {buildRows(todayOccs, limit).map((r) =>
        r.kind === 'event' ? <EventRow key={`${r.occ.eventId}`} occ={r.occ} date={today} /> : <GapRow key="gap" time={r.time} date={today} />,
      )}
      {rest > 0 && (
        <DensityRow>
          <Link to={`/calendar/day/${today}`} data-testid="timeline-more" className="text-sm text-ink hover:underline">
            이후 {rest}건 더
          </Link>
        </DensityRow>
      )}
    </div>
  );

  if (variant === 'W') {
    const after = later.slice(0, AFTER_LIMIT);
    return (
      <WidgetFrame
        id="timeline"
        sizeLabel={variant}
        title={title}
        headerRight={addBtn}
        footer={
          <div className="flex items-center justify-between gap-2">
            <span data-testid="timeline-total">오늘 {todayOccs.length}건 · 이후 {later.length}건</span>
            {cta}
          </div>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <section aria-label="오늘">{todayList}</section>
          <section aria-label="내일 이후" data-testid="timeline-after">
            {after.length === 0 && <p className="py-2 text-sm text-text/70">내일 이후 일정이 없습니다.</p>}
            {after.map((o) => (
              <DensityRow key={`${o.eventId}-${o.date}`}>
                <button type="button" onClick={() => openEventDetail({ eventId: o.eventId, date: o.date })} className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm">
                  <span className="w-12 shrink-0 font-mono text-xs">{o.date.slice(5).replace('-', '/')}</span>
                  <span className="min-w-0 flex-1 truncate">{timeOf(o) === '종일' ? '' : `${timeOf(o)} `}{o.event.title}</span>
                </button>
              </DensityRow>
            ))}
          </section>
        </div>
      </WidgetFrame>
    );
  }

  const tomorrowLine =
    variant === 'L' ? (
      <p className="py-1 text-xs text-text/70" data-testid="timeline-tomorrow">
        {tomorrowOccs.length === 0 ? '내일 일정 없음' : `내일 ${tomorrowOccs.length}건 · ${timeOf(tomorrowOccs[0])} ${tomorrowOccs[0].event.title}`}
      </p>
    ) : null;

  return (
    <WidgetFrame
      id="timeline"
      sizeLabel={variant}
      title={title}
      headerRight={addBtn}
      footer={
        variant === 'M' ? (
          <div className="flex items-center justify-between gap-2">
            <span data-testid="timeline-week">이번 주 {weekCount}건</span>
            {cta}
          </div>
        ) : (
          cta
        )
      }
    >
      {todayList}
      {tomorrowLine}
    </WidgetFrame>
  );
}
