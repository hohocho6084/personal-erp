import { useLiveQuery } from 'dexie-react-hooks';
import { db, type EventRecord, type TransactionRecord } from '../../../platform/storage/db';

export interface LinkTargets {
  events: Map<string, EventRecord | null>;
  txs: Map<string, TransactionRecord | null>;
}

/** 메모들이 연결한 일정 / 거래를 읽는다. 값이 null 이면 원본이 삭제된 것이다(TD §11.2). 조회 중 = undefined. */
export function useLinkTargets(links: { eventIds: string[]; txIds: string[] }): LinkTargets | undefined {
  const ek = [...new Set(links.eventIds)].sort().join(',');
  const tk = [...new Set(links.txIds)].sort().join(',');
  return useLiveQuery(async () => {
    const events = new Map<string, EventRecord | null>();
    const txs = new Map<string, TransactionRecord | null>();
    for (const id of ek ? ek.split(',') : []) events.set(id, (await db.events.get(id)) ?? null);
    for (const id of tk ? tk.split(',') : []) txs.set(id, (await db.transactions.get(id)) ?? null);
    return { events, txs };
  }, [ek, tk]);
}
