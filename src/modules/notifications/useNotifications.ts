import { useCallback, useEffect, useMemo, useState } from 'react';
import { liveQuery } from 'dexie';
import { deriveNotifications, unreadIds, type AppNotification, type NotificationInput } from '../../domain/notifications';
import { now } from '../../platform/clock';
import { db } from '../../platform/storage/db';
import { useNotifState } from '../../platform/storage/localStore';

type Data = Omit<NotificationInput, 'snoozeUntil'>;

const REFRESH_MS = 30_000;

/** 알림 = 현재 데이터에서 파생(TD-D21). 데이터가 바뀌면(일정 삭제 · 결제 기록) 자동으로 갱신된다. */
export function useNotifications() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [tick, setTick] = useState(0);
  const read = useNotifState((s) => s.read);
  const snoozeUntil = useNotifState((s) => s.snoozeUntil);

  useEffect(() => {
    const sub = liveQuery(async () => {
      // Dexie 질의를 먼저 모두 시작해 liveQuery 가 추적하게 한다.
      const q = Promise.all([db.events.toArray(), db.recurringRules.toArray(), db.transactions.toArray(), db.budgets.toArray()]);
      const [events, rules, transactions, budgets] = await q;
      return { events, rules, transactions, budgets };
    }).subscribe({
      next: (v) => {
        setError(false);
        setData(v);
      },
      error: () => setError(true),
    });
    return () => sub.unsubscribe();
  }, [nonce]);

  // 시각이 흐르면 알림이 생기고 사라지므로 주기적으로 다시 계산한다.
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), REFRESH_MS);
    return () => clearInterval(t);
  }, []);

  const list: AppNotification[] = useMemo(
    () => (data ? deriveNotifications({ ...data, snoozeUntil }, now()) : []),
    // tick = 시계 갱신 신호
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, snoozeUntil, tick],
  );
  const readSet = useMemo(() => new Set(read), [read]);
  const unread = useMemo(() => unreadIds(list, readSet), [list, readSet]);

  return {
    loading: !data && !error,
    error: !data && error,
    retry: useCallback(() => setNonce((n) => n + 1), []),
    refresh: useCallback(() => setTick((n) => n + 1), []),
    list,
    readSet,
    unreadCount: unread.length,
    markAllRead: () => useNotifState.getState().markRead(list.map((n) => n.id)),
  };
}
