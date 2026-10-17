import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { getMailProvider, subscribeMailChanges, type MailConnection, type MailDetail, type MailSummary } from '../../integrations/mail';

let version = 0;
subscribeMailChanges(() => void version++);
const snapshot = () => `${getMailProvider().id}:${getMailProvider().getConnection()}:${version}`;

/** Provider 교체 · 연결 상태 · Mock 상태 변경을 구독한다. */
export function useMailState() {
  const key = useSyncExternalStore(subscribeMailChanges, snapshot);
  const provider = getMailProvider();
  return { provider, connection: provider.getConnection() as MailConnection, key };
}

export type Load<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T };

type Settled<T> = { key: string; res: { ok: true; data: T } | { ok: false } };

/** 요청 key 와 일치하는 결과가 있으면 그 결과, 없으면 Loading(Effect 안에서 동기 setState 하지 않는다) */
function resolve<T>(settled: Settled<T> | null, key: string): Load<T> {
  if (!settled || settled.key !== key) return { status: 'loading' };
  return settled.res.ok ? { status: 'ready', data: settled.res.data } : { status: 'error' };
}

/** 목록: 미연동 = 빈 목록(호출 없음) · 동기화 중 = Loading · 연동 오류 = Error */
export function useMailList(): { load: Load<MailSummary[]>; connection: MailConnection; retry: () => void } {
  const { provider, connection, key } = useMailState();
  const [tick, setTick] = useState(0);
  const [settled, setSettled] = useState<Settled<MailSummary[]> | null>(null);
  const reqKey = `${key}#${tick}`;
  const fetches = connection === 'connected';
  useEffect(() => {
    if (!fetches) return;
    let alive = true;
    provider.listMessages().then(
      (data) => alive && setSettled({ key: reqKey, res: { ok: true, data } }),
      () => alive && setSettled({ key: reqKey, res: { ok: false } }),
    );
    return () => {
      alive = false;
    };
  }, [provider, fetches, reqKey]);
  const load: Load<MailSummary[]> =
    connection === 'disconnected' ? { status: 'ready', data: [] }
    : connection === 'error' ? { status: 'error' }
    : connection === 'syncing' ? { status: 'loading' }
    : resolve(settled, reqKey);
  return { load, connection, retry: useCallback(() => setTick((t) => t + 1), []) };
}

export function useMailBody(id: string): { load: Load<MailDetail>; retry: () => void } {
  const { provider } = useMailState();
  const [tick, setTick] = useState(0);
  const [settled, setSettled] = useState<Settled<MailDetail> | null>(null);
  const reqKey = `${id}#${tick}`;
  useEffect(() => {
    let alive = true;
    provider.getMessage(id).then(
      (data) => alive && setSettled({ key: reqKey, res: { ok: true, data } }),
      () => alive && setSettled({ key: reqKey, res: { ok: false } }),
    );
    return () => {
      alive = false;
    };
  }, [provider, id, reqKey]);
  return { load: resolve(settled, reqKey), retry: useCallback(() => setTick((t) => t + 1), []) };
}
