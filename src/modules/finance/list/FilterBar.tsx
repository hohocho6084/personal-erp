import { useState } from 'react';
import { methodFieldLabel, methodOptions, METHOD_LABEL, type CategoryOption } from '../../../domain/categories';
import type { PayMethod } from '../../../platform/storage/db';
import { dotted, hasFilter, type FinanceQuery, type Period } from './filters';

const chip = (on: boolean) =>
  `min-h-11 rounded-full border px-4 text-sm md:min-h-9 ${on ? 'border-badge bg-badge font-semibold text-badge-ink' : 'border-border bg-paper text-ink hover:bg-surface-1'}`;
const seg = (on: boolean) =>
  `min-h-11 px-4 text-sm md:min-h-9 ${on ? 'bg-surface-3 font-semibold text-ink' : 'bg-paper text-ink hover:bg-surface-1'}`;
const field = 'min-h-11 rounded-control border border-border bg-surface-1 px-2 text-sm md:min-h-9';

const PERIODS: { id: Period; label: string }[] = [
  { id: 'month', label: '이번 달' },
  { id: '30d', label: '최근 30일' },
  { id: 'custom', label: '기간 직접 선택' },
];
const TYPES = [
  { id: 'all', label: '전체' },
  { id: 'income', label: '수입' },
  { id: 'expense', label: '지출' },
] as const;

/** 기간 직접 선택: 시작일 · 종료일 · 적용. 열 때마다 현재 기간으로 시작한다. */
function RangePicker({ initial, onApply }: { initial: [string, string]; onApply: (from: string, to: string) => void }) {
  const [from, setFrom] = useState(initial[0]);
  const [to, setTo] = useState(initial[1]);
  const bad = !from || !to || from > to;
  return (
    <div role="group" aria-label="기간 직접 선택" className="flex flex-wrap items-end gap-3 rounded-card border border-border p-3">
      <label className="flex flex-col gap-1 text-xs">
        시작일
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={field} />
      </label>
      <label className="flex flex-col gap-1 text-xs">
        종료일
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={field} />
      </label>
      <button
        type="button"
        disabled={bad}
        className="min-h-11 rounded-control bg-primary px-4 text-sm text-paper hover:bg-primary-hover disabled:opacity-40 md:min-h-9"
        onClick={() => onApply(from, to)}
      >
        적용
      </button>
      {from && to && from > to && (
        <p role="alert" className="w-full text-xs">
          시작일이 종료일보다 늦을 수 없습니다.
        </p>
      )}
    </div>
  );
}

export function FilterBar({
  query,
  rangeText,
  categories,
  qInput,
  onQInput,
  onChange,
  onResetFilters,
}: {
  query: FinanceQuery;
  rangeText: [string, string];
  categories: CategoryOption[];
  qInput: string;
  onQInput: (v: string) => void;
  onChange: (patch: Partial<FinanceQuery>) => void;
  onResetFilters: () => void;
}) {
  const [picker, setPicker] = useState(false);

  const pickPeriod = (p: Period) => {
    if (p === 'custom') return setPicker((v) => !v);
    setPicker(false);
    onChange({ period: p, from: null, to: null });
  };

  return (
    <div className="flex flex-col gap-3" data-testid="filter-bar">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div role="group" aria-label="기간" className="flex flex-wrap items-center gap-2">
          {PERIODS.map((p) => (
            <button key={p.id} type="button" aria-pressed={query.period === p.id} className={chip(query.period === p.id)} onClick={() => pickPeriod(p.id)}>
              {p.label}
            </button>
          ))}
          <span data-testid="period-range" className="font-mono text-xs text-slate">
            {dotted(rangeText[0])} ~ {dotted(rangeText[1])}
          </span>
        </div>
        <div role="group" aria-label="거래 유형" className="inline-flex divide-x divide-border overflow-hidden rounded-control border border-ink/30">
          {TYPES.map((t) => (
            <button key={t.id} type="button" aria-pressed={query.type === t.id} className={seg(query.type === t.id)} onClick={() => onChange({ type: t.id, method: null })}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {picker && (
        <RangePicker
          initial={rangeText}
          onApply={(from, to) => {
            onChange({ period: 'custom', from, to });
            setPicker(false);
          }}
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm">
          <span aria-hidden="true">카테고리</span>
          <select aria-label="카테고리" className={field} value={query.category ?? ''} onChange={(e) => onChange({ category: e.target.value || null })}>
            <option value="">전체</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span aria-hidden="true">{methodFieldLabel(query.type)}</span>
          <select aria-label={methodFieldLabel(query.type)} className={field} value={query.method ?? ''} onChange={(e) => onChange({ method: (e.target.value || null) as PayMethod | null })}>
            <option value="">전체</option>
            {methodOptions(query.type).map((m) => (
              <option key={m} value={m}>
                {METHOD_LABEL[m]}
              </option>
            ))}
          </select>
        </label>
        <input
          type="search"
          aria-label="거래명 또는 메모 검색"
          placeholder="⌕ 거래명 또는 메모 검색"
          value={qInput}
          onChange={(e) => onQInput(e.target.value)}
          className={`${field} min-w-0 flex-1 basis-48`}
        />
        <button
          type="button"
          disabled={!hasFilter(query)}
          className="min-h-11 rounded-control border border-ink/30 px-3 text-sm text-ink disabled:opacity-40 md:min-h-9"
          onClick={onResetFilters}
        >
          필터 초기화
        </button>
      </div>
    </div>
  );
}
