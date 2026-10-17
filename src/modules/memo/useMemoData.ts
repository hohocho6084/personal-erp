import { useCallback, useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import type { MemoRecord } from '../../platform/storage/db';
import { memosRepo } from '../../platform/storage/repositories/memos';

/** 메모 전체를 구독한다. 로딩 중에도 Header/Filter 는 그대로 그린다. */
export function useMemoData(): { loading: boolean; error: boolean; retry: () => void; data: MemoRecord[] | null } {
  const [data, setData] = useState<MemoRecord[] | null>(null);
  const [error, setError] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const sub = liveQuery(() => memosRepo.list()).subscribe({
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
