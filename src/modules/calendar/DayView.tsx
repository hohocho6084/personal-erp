import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { addDays, monthOf, todayStr, validDateStr } from '../../domain/dates';
import { now } from '../../platform/clock';
import { useBreakpoint } from '../../platform/breakpoint';
import { DatePicker } from '../../ui/DatePicker';
import { EmptyState, InlineError } from '../../ui/StatePrimitives';
import { CalendarHeader } from './CalendarHeader';
import { freeGaps, layoutTimed, type Placed } from './dayLayout';
import { openEventDetail } from './detail/openEventDetail';
import { requestAddEvent } from './entry';
import { dayLabel, timeRange } from './format';
import { useCalendarData } from './useCalendarData';

const HOUR_H = 56;
const PX = HOUR_H / 60;
const DEFAULT_SCROLL_MIN = 6 * 60;
const MOBILE_MIN_CARD = 28;
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const pad = (n: number) => String(n).padStart(2, '0');

export function DayView() {
  const params = useParams();
  const navigate = useNavigate();
  const { presentation } = useBreakpoint();
  const mobile = presentation === 'mobile';

  const today = todayStr();
  const date = validDateStr(params.date) ?? today;
  const isToday = date === today;
  const data = useCalendarData(date, date);
  const occs = useMemo(() => data.byDate.get(date) ?? [], [data.byDate, date]);
  const allDay = occs.filter((o) => o.event.allDay || !o.event.startTime);
  const timed = occs.filter((o) => !o.event.allDay && o.event.startTime);
  const { placed, clusters } = useMemo(() => layoutTimed(timed), [timed]);

  // 현재 시각 라인(오늘만)
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!isToday) return;
    const t = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => clearInterval(t);
  }, [isToday]);
  const cur = now();
  const nowMin = cur.getHours() * 60 + cur.getMinutes();

  // 진입 / [오늘] 시 스크롤: 오늘이면 현재 시각, 아니면 06:00
  const scroller = useRef<HTMLDivElement>(null);
  const [scrollNonce, setScrollNonce] = useState(0);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTop = isToday ? Math.max(0, nowMin * PX - 120) : DEFAULT_SCROLL_MIN * PX;
    // nowMin 은 의도적으로 제외: 분이 바뀔 때마다 스크롤을 되돌리지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, isToday, scrollNonce]);

  const go = (d: string) => navigate(`/calendar/day/${d}`);
  const empty = !data.loading && !data.error && occs.length === 0;
  const gaps = empty || data.loading ? [] : freeGaps(placed, DEFAULT_SCROLL_MIN, 1440, 60);

  // Mobile: 겹치는 일정은 같은 시간 블록 안에서 Stack
  const mobileTops = useMemo(() => {
    const tops = new Map<Placed, { top: number; height: number }>();
    for (const c of clusters) {
      let y = c.start * PX;
      for (const p of placed.filter((x) => x.cluster === c.index)) {
        const h = Math.max((p.end - p.start) * PX, MOBILE_MIN_CARD);
        tops.set(p, { top: y, height: h });
        y += h;
      }
    }
    return tops;
  }, [clusters, placed]);

  return (
    <section aria-label="일 뷰" className="flex flex-col gap-3">
      <h1 className="sr-only">캘린더 일 뷰</h1>
      <CalendarHeader
        prevLabel="이전 날짜"
        nextLabel="다음 날짜"
        selectorLabel={dayLabel(date)}
        selectorShort={dayLabel(date, false)}
        pickerTitle="날짜 선택"
        renderPicker={(close) => (
          <DatePicker
            selected={date}
            today={today}
            onSelect={(d) => {
              close();
              go(d);
            }}
            onToday={() => {
              close();
              go(today);
              setScrollNonce((n) => n + 1);
            }}
          />
        )}
        onPrev={() => go(addDays(date, -1))}
        onNext={() => go(addDays(date, 1))}
        onToday={() => {
          go(today);
          setScrollNonce((n) => n + 1);
        }}
        onAdd={() => requestAddEvent({ date })}
      />

      <div className="flex items-center justify-between text-sm">
        <Link to={`/calendar?month=${monthOf(date)}&sel=${date}`} className="min-h-11 content-center text-ink underline md:min-h-0">
          ‹ 월간 보기
        </Link>
        <span data-testid="day-count">일정 {data.loading ? '-' : occs.length}건</span>
      </div>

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

      <div aria-busy={data.loading} className="rounded-card border border-border">
        <div data-testid="allday-area" className="flex gap-2 border-b border-border bg-surface-1/50 px-2 py-1.5 text-xs">
          <span className="w-12 shrink-0 font-mono">종일</span>
          <div className="flex min-w-0 flex-1 flex-wrap gap-1">
            {data.loading ? (
              <div data-skeleton aria-hidden="true" className="h-4 w-1/3 animate-pulse rounded bg-surface-2" />
            ) : (
              allDay.map((o) => (
                <button
                  key={o.eventId}
                  type="button"
                  data-preview="allday"
                  onClick={() => openEventDetail({ eventId: o.eventId, date })}
                  className="min-h-6 max-w-full truncate bg-text px-2 text-canvas"
                >
                  {o.event.title}
                </button>
              ))
            )}
          </div>
        </div>

        {empty && (
          <div className="border-b border-border">
            <EmptyState
              message="이 날에는 예정된 일정이 없습니다"
              cta={
                <button
                  type="button"
                  onClick={() => requestAddEvent({ date })}
                  className="min-h-11 rounded-control border border-ink/30 px-3 text-sm text-ink md:min-h-9"
                >
                  + 일정 추가
                </button>
              }
            />
          </div>
        )}

        <div
          ref={scroller}
          data-testid="timeline"
          role="region"
          aria-label="일정 시간표"
          // 스크롤 영역은 키보드로 스크롤할 수 있어야 한다 (axe scrollable-region-focusable)
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          className="relative h-[60vh] min-h-72 overflow-y-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <div className="relative" style={{ height: 24 * HOUR_H }}>
            {HOURS.map((h) => (
              <div
                key={h}
                className="absolute inset-x-0 flex border-t border-border"
                style={{ top: h * HOUR_H, height: HOUR_H }}
              >
                <span data-hour-label className="w-14 shrink-0 pl-2 text-left font-mono text-[11px] text-text/70">
                  {pad(h)}:00
                </span>
              </div>
            ))}

            <div className="absolute inset-y-0 right-1 left-14">
              {data.loading && (
                <>
                  <div data-skeleton aria-hidden="true" className="absolute inset-x-0 h-12 animate-pulse rounded bg-surface-2" style={{ top: 9 * HOUR_H }} />
                  <div data-skeleton aria-hidden="true" className="absolute h-12 w-2/3 animate-pulse rounded bg-surface-2" style={{ top: 13 * HOUR_H }} />
                  <span role="status" className="sr-only">일정을 불러오는 중</span>
                </>
              )}

              {gaps.map(([a, b]) => (
                <button
                  key={a}
                  type="button"
                  data-gap
                  onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    const min = a + Math.floor((e.clientY - r.top) / PX / 30) * 30;
                    requestAddEvent({ date, time: `${pad(Math.floor(min / 60))}:${pad(min % 60)}` });
                  }}
                  className="absolute inset-x-0 flex items-center justify-center rounded border border-dashed border-ink/30 text-xs text-text/70 hover:bg-surface-1/60"
                  style={{ top: a * PX + 2, height: (b - a) * PX - 4 }}
                >
                  {mobile ? '비어 있음 — 탭해 추가' : '비어 있음 — 클릭해 추가'}
                </button>
              ))}

              {!data.loading &&
                placed.map((p) => {
                  const pos = mobile ? mobileTops.get(p)! : { top: p.start * PX, height: (p.end - p.start) * PX };
                  const cluster = clusters[p.cluster];
                  if (!mobile && p.col >= 2) return null;
                  const colsShown = Math.min(cluster.cols, 2);
                  const w = mobile ? 100 : 100 / colsShown;
                  return (
                    <button
                      key={p.occ.eventId}
                      type="button"
                      onClick={() => openEventDetail({ eventId: p.occ.eventId, date })}
                      data-event-card
                      data-col={mobile ? 0 : p.col}
                      className="absolute overflow-hidden rounded border-l-4 border-event bg-surface-1 px-2 py-0.5 text-left text-xs"
                      style={{
                        top: pos.top,
                        height: pos.height - 2,
                        left: mobile ? 0 : `${p.col * w}%`,
                        width: `calc(${w}% - 2px)`,
                      }}
                    >
                      <div className="truncate font-semibold">{p.occ.event.title}</div>
                      <div className="truncate font-mono text-[11px]">{timeRange(p.occ)}</div>
                    </button>
                  );
                })}

              {!mobile &&
                clusters
                  .filter((c) => c.cols > 2)
                  .map((c) => {
                    const hiddenOnes = placed.filter((p) => p.cluster === c.index && p.col >= 2);
                    return (
                      <span
                        key={c.index}
                        data-more
                        className="absolute right-0 rounded bg-text px-1 text-[11px] text-canvas"
                        style={{ top: Math.min(...hiddenOnes.map((h) => h.start)) * PX }}
                      >
                        +{hiddenOnes.length}
                      </span>
                    );
                  })}
            </div>

            {isToday && (
              <div
                data-testid="now-line"
                aria-label="현재 시각"
                role="img"
                className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-red-600"
                style={{ top: nowMin * PX }}
              >
                <span className="absolute -top-1.5 left-12 size-2.5 rounded-full bg-red-600" />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

