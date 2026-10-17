import { useCallback, useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { recurringRulesRepo, type RecurringSnapshot } from '../../../platform/storage/repositories/recurringRules';

/** 규칙 · 기록된 회차 · 카테고리를 구독한다. 로딩 중에도 Header 는 그대로 그린다. */
export function useRecurringData() {
  const [data, setData] = useState<RecurringSnapshot | null>(null);
  const [error, setError] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const sub = liveQuery(() => recurringRulesRepo.snapshot()).subscribe({
      next: (v) => {
        setError(false);
        setData(v);
      },
      error: () => setError(true),
    });
    return () => sub.unsubscribe();
  }, [nonce]);

  const retry = useCallback(() => {
    setError(false);
    setNonce((n) => n + 1);
  }, []);

  return { loading: !data && !error, error: !data && error, retry, data };
}
