import { useCallback, useEffect, useMemo, useState } from 'react';
import { liveQuery } from 'dexie';
import type { EventRecord } from '../../platform/storage/db';
import { eventsRepo } from '../../platform/storage/repositories/events';
import { occurrencesByDate, type Occurrence } from '../../domain/recurrence';

export interface CalendarData {
  loading: boolean;
  error: boolean;
  retry: () => void;
  /** 등록된 전체 일정 수(Empty 판정) */
  total: number;
  byDate: Map<string, Occurrence[]>;
}

/** [start, end] 범위의 회차를 불러온다. 범위가 바뀌면 일정 영역만 Loading 이 된다(헤더/Grid 유지). */
export function useCalendarData(start: string, end: string): CalendarData {
  const key = `${start}|${end}`;
  const [res, setRes] = useState<{ key: string; rows: EventRecord[]; total: number } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const sub = liveQuery(() => eventsRepo.snapshotUntil(end)).subscribe({
      next: (v) => {
        setErr(null);
        setRes({ key, ...v });
      },
      error: () => setErr(key),
    });
    return () => sub.unsubscribe();
  }, [key, end, nonce]);

  const retry = useCallback(() => {
    setErr(null);
    setNonce((n) => n + 1);
  }, []);

  const ready = res?.key === key ? res : null;
  const byDate = useMemo(
    () => (ready ? occurrencesByDate(ready.rows, start, end) : new Map<string, Occurrence[]>()),
    [ready, start, end],
  );
  return { loading: !ready && err !== key, error: err === key, retry, total: ready?.total ?? 0, byDate };
}
