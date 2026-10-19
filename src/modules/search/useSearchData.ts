import { useCallback, useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import type { EventRecord } from '../../platform/storage/db';
import { eventsRepo } from '../../platform/storage/repositories/events';
import { transactionsRepo, type FinanceSnapshot } from '../../platform/storage/repositories/transactions';

export interface SearchSource {
  loading: boolean;
  error: boolean;
  retry: () => void;
  events: EventRecord[];
  finance: FinanceSnapshot | null;
}

/** 검색 대상(일정 · 거래/카테고리) 구독. 메일은 Provider 경로(useMailList)로 따로 받는다. */
export function useSearchData(): SearchSource {
  const [events, setEvents] = useState<EventRecord[] | null>(null);
  const [finance, setFinance] = useState<FinanceSnapshot | null>(null);
  const [error, setError] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const onErr = () => setError(true);
    const a = liveQuery(() => eventsRepo.snapshotUntil('9999-12-31')).subscribe({
      next: (v) => {
        setError(false);
        setEvents(v.rows);
      },
      error: onErr,
    });
    const b = liveQuery(() => transactionsRepo.snapshot()).subscribe({
      next: (v) => {
        setError(false);
        setFinance(v);
      },
      error: onErr,
    });
    return () => {
      a.unsubscribe();
      b.unsubscribe();
    };
  }, [nonce]);

  const retry = useCallback(() => {
    setError(false);
    setNonce((n) => n + 1);
  }, []);

  return { loading: !error && (!events || !finance), error: error && (!events || !finance), retry, events: events ?? [], finance };
}
