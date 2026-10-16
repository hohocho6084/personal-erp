import { useCallback, useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import { transactionsRepo, type FinanceSnapshot } from '../../../platform/storage/repositories/transactions';

export interface FinanceData {
  loading: boolean;
  error: boolean;
  retry: () => void;
  data: FinanceSnapshot | null;
}

/** 거래 · 카테고리 · 예산을 구독한다. 로딩 중에도 Header/Filter 는 그대로 그린다. */
export function useFinanceData(): FinanceData {
  const [data, setData] = useState<FinanceSnapshot | null>(null);
  const [error, setError] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const sub = liveQuery(() => transactionsRepo.snapshot()).subscribe({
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
