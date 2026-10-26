import { useId, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { eventSummary, eventWhen, searchEvents, searchTransactions, txSummary } from '../../../domain/memoLinks';
import { dotted } from '../../../domain/memoRules';
import { formatSigned } from '../../../domain/money';
import { closeOverlay, openOverlay } from '../../../platform/overlay/store';
import { db } from '../../../platform/storage/db';

type Kind = 'event' | 'transaction';
export interface LinkPickerRequest {
  /** 이 메모의 현재(Form 에 반영된) 연결 */
  current: { eventId?: string; transactionId?: string };
  onPick: (kind: Kind, id: string) => void;
}

/** 6-2-1 연결 대상 선택. 6-2 를 숨기고(hidesBelow, 입력값 유지) 열린다. ≥768 Modal / ≤767 Bottom Sheet. */
export function openLinkPicker(req: LinkPickerRequest): string {
  let id = '';
  id = openOverlay({
    kind: 'modal',
    hidesBelow: true,
    title: '연결 대상 선택',
    render: () => (
      <LinkPicker
        {...req}
        onPick={(k, v) => {
          closeOverlay(id, { force: true });
          req.onPick(k, v);
        }}
      />
    ),
  });
  return id;
}

const row = 'flex min-h-11 w-full items-center justify-between gap-3 border-b border-dotted border-border px-2 py-2 text-left text-sm md:min-h-9';

function LinkPicker({ current, onPick }: LinkPickerRequest) {
  const uid = useId();
  const [tab, setTab] = useState<Kind>('event');
  const [q, setQ] = useState<Record<Kind, string>>({ event: '', transaction: '' });
  const data = useLiveQuery(async () => ({ events: await db.events.toArray(), txs: await db.transactions.toArray() }), []);

  const isEvent = tab === 'event';
  const noun = isEvent ? '일정' : '거래';
  const curId = isEvent ? current.eventId : current.transactionId;
  const curLabel = (() => {
    if (!curId) return '없음';
    if (!data) return '불러오는 중';
    if (isEvent) {
      const e = data.events.find((x) => x.id === curId);
      return e ? eventSummary(e) : '삭제된 일정';
    }
    const t = data.txs.find((x) => x.id === curId);
    return t ? txSummary(t) : '삭제된 거래';
  })();
  const limited = !!curId;

  const events = data ? searchEvents(data.events, q.event) : [];
  const txs = data ? searchTransactions(data.txs, q.transaction) : [];
  const count = isEvent ? events.length : txs.length;

  return (
    <div className="flex flex-col gap-3" data-testid="link-picker">
      <div role="tablist" aria-label="연결 대상 종류" className="grid grid-cols-2 gap-1 rounded-control border border-ink/30 p-1">
        {(['event', 'transaction'] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            id={`${uid}-${k}`}
            aria-selected={tab === k}
            aria-controls={`${uid}-panel`}
            onClick={() => setTab(k)}
            className={`min-h-11 rounded-control text-sm md:min-h-8 ${tab === k ? 'bg-surface-3 font-semibold text-ink' : 'text-ink hover:bg-surface-1'}`}
          >
            {k === 'event' ? '일정' : '거래'}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-${tab}`} className="flex flex-col gap-3">
        <input
          type="search"
          aria-label={isEvent ? '일정 제목 검색' : '거래명 검색'}
          placeholder={isEvent ? '일정 제목 검색' : '거래명 검색'}
          value={q[tab]}
          onChange={(e) => setQ((x) => ({ ...x, [tab]: e.target.value }))}
          className="min-h-11 w-full rounded-control border border-ink/30 bg-surface-1 px-3 text-sm md:min-h-9"
        />
        <div className="text-sm" data-testid="link-status">
          <p>현재 연결: {curLabel}{!limited && ` · ${noun}은 1개까지 연결할 수 있습니다.`}</p>
          {limited && <p className="text-warning-ink">{noun}은 1개만 연결할 수 있습니다. 기존 연결을 해제한 후 선택해주세요.</p>}
        </div>
        {!data ? (
          <p className="text-sm text-slate">불러오는 중</p>
        ) : count === 0 ? (
          <p className="text-sm text-slate" data-testid="link-empty">
            검색 결과가 없습니다.
          </p>
        ) : (
          <ul className="max-h-[50vh] overflow-auto" data-testid="link-results">
            {isEvent
              ? events.map((e) => {
                  const mine = e.id === current.eventId;
                  return (
                    <li key={e.id}>
                      <button type="button" disabled={limited} onClick={() => onPick('event', e.id)} className={`${row} disabled:opacity-60`} data-testid="link-result">
                        <span className="min-w-0">
                          <span className="block break-words">{e.title}</span>
                          <span className="block text-xs text-slate">{eventWhen(e)}</span>
                        </span>
                        {mine && <span className="shrink-0 text-xs">연결됨</span>}
                      </button>
                    </li>
                  );
                })
              : txs.map((t) => {
                  const mine = t.id === current.transactionId;
                  return (
                    <li key={t.id}>
                      <button type="button" disabled={limited} onClick={() => onPick('transaction', t.id)} className={`${row} disabled:opacity-60`} data-testid="link-result">
                        <span className="min-w-0">
                          <span className="block break-words">{t.title}</span>
                          <span className="block text-xs text-slate">
                            {formatSigned(t.type, t.amount)} · {dotted(t.date)}
                          </span>
                        </span>
                        {mine && <span className="shrink-0 text-xs">연결됨</span>}
                      </button>
                    </li>
                  );
                })}
          </ul>
        )}
      </div>
    </div>
  );
}
