import { categoryName, METHOD_LABEL, type CategoryOption } from '../../../domain/categories';
import { formatSigned } from '../../../domain/money';
import type { TransactionRecord } from '../../../platform/storage/db';
import { groupLabel, type DayGroup } from './filters';

function Row({
  tx,
  options,
  selected,
  compact,
  onSelect,
}: {
  tx: TransactionRecord;
  options: CategoryOption[];
  selected: boolean;
  compact: boolean;
  onSelect: (id: string) => void;
}) {
  const cat = categoryName(options, tx.categoryId);
  const method = METHOD_LABEL[tx.method];
  const amount = <span className="shrink-0 whitespace-nowrap text-right font-mono">{formatSigned(tx.type, tx.amount)}</span>;
  const base = `block w-full min-h-11 px-3 py-2 text-left text-sm ${selected ? 'border border-ink bg-surface-1' : 'border border-transparent hover:bg-surface-1'}`;
  return (
    <li>
      <button
        type="button"
        data-testid="tx-row"
        data-selected={selected || undefined}
        aria-pressed={selected}
        aria-label={`${tx.title}, ${cat}, ${method}, ${tx.type === 'income' ? '플러스' : '마이너스'} ${tx.amount.toLocaleString('en-US')}원`}
        onClick={() => onSelect(tx.id)}
        className={base}
      >
        {compact ? (
          <>
            <span className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate font-medium">{tx.title}</span>
              {amount}
            </span>
            <span className="block truncate text-xs text-text/70">
              {cat} · {method}
            </span>
          </>
        ) : (
          <span className="grid grid-cols-[minmax(0,1fr)_96px_80px_112px] items-center gap-3 min-[1024px]:grid-cols-[minmax(0,1fr)_124px_100px_128px]">
            <span className="truncate font-medium">{tx.title}</span>
            <span className="truncate text-text/80">{cat}</span>
            <span className="truncate text-text/80">{method}</span>
            {amount}
          </span>
        )}
      </button>
    </li>
  );
}

/** 날짜 Group Header(M월 D일 · 지출 합계) + Row. Row 에는 날짜/시간을 반복하지 않는다. */
export function TransactionList({
  groups,
  today,
  options,
  selectedId,
  compact,
  onSelect,
}: {
  groups: DayGroup[];
  today: string;
  options: CategoryOption[];
  selectedId: string | null;
  compact: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="flex flex-col gap-4" data-testid="tx-list">
      {groups.map((g) => (
        <section key={g.date} aria-label={groupLabel(g.date, today)} data-testid="day-group">
          <h3 className="flex items-baseline justify-between border-b border-border px-3 py-1 text-xs font-semibold text-ink">
            <span>{groupLabel(g.date, today)}</span>
            {g.spending > 0 && <span className="font-mono">{formatSigned('expense', g.spending)}</span>}
          </h3>
          <ul className="flex flex-col">
            {g.rows.map((t) => (
              <Row key={t.id} tx={t} options={options} selected={t.id === selectedId} compact={compact} onSelect={onSelect} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

