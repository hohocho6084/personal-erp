import { dotted } from '../../../domain/memoRules';
import { eventDateLabel, eventSummary, txSummary } from '../../../domain/memoLinks';
import type { EventRecord, TransactionRecord } from '../../../platform/storage/db';
import { useLinkTargets } from './useLinkTargets';

const btn = 'min-h-11 shrink-0 rounded-control border border-ink/30 px-3 text-sm text-ink hover:bg-surface-1 md:min-h-9';

/**
 * 6-2 S6 / S9 연결된 항목. 일정 Row 와 거래 Row 를 구분한다.
 * detail = [열기]만(보기 전용) · edit = [연결 해제]만. 원본이 삭제됐으면 Disabled "삭제된 일정/거래"(열기 없음, 숨기지 않음).
 */
export function LinkRows({
  eventId, txId, mode, onOpenEvent, onOpenTx, onUnlink,
}: {
  eventId?: string;
  txId?: string;
  mode: 'detail' | 'edit';
  onOpenEvent?: (e: EventRecord) => void;
  onOpenTx?: (t: TransactionRecord) => void;
  onUnlink?: (kind: 'event' | 'transaction') => void;
}) {
  const targets = useLinkTargets({ eventIds: eventId ? [eventId] : [], txIds: txId ? [txId] : [] });
  if (!eventId && !txId) return <p className="text-sm text-text/70">연결된 항목 없음</p>;
  if (!targets) return <p className="text-sm text-text/70">불러오는 중</p>;
  const ev = eventId ? targets.events.get(eventId) : undefined;
  const tx = txId ? targets.txs.get(txId) : undefined;

  return (
    <ul className="flex flex-col gap-2" data-testid="link-rows">
      {eventId && (
        <Row testid="link-row-event" kind="일정" deleted={!ev} deletedLabel="삭제된 일정" main={ev ? eventSummary(ev) : ''} sub={ev ? eventDateLabel(ev) : '—'}>
          {mode === 'detail' ? (
            ev && (
              <button type="button" className={btn} aria-label={`일정 ${ev.title} 열기`} onClick={() => onOpenEvent?.(ev)}>
                열기
              </button>
            )
          ) : (
            <button type="button" className={btn} aria-label="일정 연결 해제" onClick={() => onUnlink?.('event')}>
              연결 해제
            </button>
          )}
        </Row>
      )}
      {txId && (
        <Row testid="link-row-tx" kind="거래" deleted={!tx} deletedLabel="삭제된 거래" main={tx ? tx.title : ''} sub={tx ? `${txSummary(tx).slice(tx.title.length + 1)} · ${dotted(tx.date)}` : '—'}>
          {mode === 'detail' ? (
            tx && (
              <button type="button" className={btn} aria-label={`거래 ${tx.title} 열기`} onClick={() => onOpenTx?.(tx)}>
                열기
              </button>
            )
          ) : (
            <button type="button" className={btn} aria-label="거래 연결 해제" onClick={() => onUnlink?.('transaction')}>
              연결 해제
            </button>
          )}
        </Row>
      )}
    </ul>
  );
}

function Row({
  testid, kind, deleted, deletedLabel, main, sub, children,
}: {
  testid: string;
  kind: string;
  deleted: boolean;
  deletedLabel: string;
  main: string;
  sub: string;
  children: React.ReactNode;
}) {
  return (
    <li data-testid={testid} data-deleted={deleted || undefined} className="flex items-center gap-3 rounded-control border border-border px-3 py-2 text-sm">
      <span className="w-8 shrink-0 text-text/70">{kind}</span>
      <div role="group" aria-label={kind} aria-disabled={deleted || undefined} className={`min-w-0 flex-1 ${deleted ? 'text-text/50' : ''}`}>
        <div className="break-words">{deleted ? deletedLabel : main}</div>
        <div className="text-xs text-text/70">{sub}</div>
      </div>
      {children}
    </li>
  );
}
