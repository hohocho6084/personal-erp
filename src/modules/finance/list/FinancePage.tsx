import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { budgetForMonth } from '../../../domain/budget';
import { categoryOptions } from '../../../domain/categories';
import { monthOf, todayStr } from '../../../domain/dates';
import { useBreakpoint, useCompact } from '../../../platform/breakpoint';
import { closeOverlay, openOverlay, useOverlays } from '../../../platform/overlay/store';
import { transactionsRepo } from '../../../platform/storage/repositories/transactions';
import { commitUndo } from '../../../platform/undo';
import { Button } from '../../../ui/Button';
import { openCategoryManager as openManager } from '../category-manager/openCategoryManager';
import { Dropdown } from '../../../ui/Dropdown';
import { EmptyState, InlineError, Skeleton } from '../../../ui/StatePrimitives';
import { TransactionDetail } from '../detail/TransactionDetail';
import { confirmDiscard, formSession, guardLeave } from '../forms/formSession';
import { openTransactionForm } from '../forms/openTransactionForm';
import { runReturnContext } from '../../../platform/returnContext';
import { useSelectedTx } from '../detail/selection';
import { CategorySummary } from './CategorySummary';
import { FilterBar } from './FilterBar';
import { KpiCards } from './KpiCards';
import { TransactionList } from './TransactionList';
import {
  applyQuery, dotted, emptyKind, filterTransactions, groupByDate, monthTotals, parseQuery, periodRange, type EmptyKind,
  type FinanceQuery,
} from './filters';
import { useFinanceData } from './useFinanceData';

const ghost = 'min-h-11 rounded-control border border-ink/30 px-4 text-sm text-ink hover:bg-surface-1 md:min-h-9';

const EMPTY_COPY: Record<EmptyKind, { title: string; hint?: (q: string) => string }> = {
  period: { title: '이 기간에 등록된 거래가 없습니다.', hint: () => '기간을 바꾸거나 새 거래를 입력해 보세요.' },
  filter: { title: '조건에 맞는 거래가 없습니다.' },
  search: { title: '검색 결과가 없습니다.', hint: (q) => `"${q}"와(과) 일치하는 거래가 없습니다. 다른 검색어를 입력해 보세요.` },
  both: { title: '현재 검색어와 필터 조건에 맞는 거래가 없습니다.' },
};

/** 4-1 가계부 거래 목록. Filter 상태는 URL Query, 상세(?tx=)도 URL 로 복원된다. */
export function FinancePage() {
  const [sp, setSp] = useSearchParams();
  const { presentation } = useBreakpoint();
  const mobile = presentation === 'mobile';
  const compact = useCompact();
  const { loading, error, retry, data } = useFinanceData();

  const today = todayStr();
  const month = monthOf(today);
  const options = useMemo(() => categoryOptions(data?.categories ?? []), [data]);
  const query = useMemo(
    () => parseQuery(sp, options.map((c) => c.id)),
    // 카테고리 목록이 아직 없으면 category 는 일단 보존하지 않는다
    [sp, options],
  );

  // Router 의 갱신은 지연될 수 있어(Transition) 연속 조작이 직전 변경을 덮어쓰지 않도록 최신 Query 를 직접 들고 있는다.
  const latest = useRef(sp);
  const emitted = useRef(new Set<string>());
  useEffect(() => {
    // 우리가 보낸 Query 가 뒤늦게 도착한 것이면 무시하고, 외부 변경(탭 이동 · 뒤로가기)일 때만 따라간다.
    if (emitted.current.has(sp.toString())) return;
    emitted.current.clear();
    latest.current = sp;
  }, [sp]);
  const update = useCallback(
    (patch: Partial<FinanceQuery>) => {
      latest.current = applyQuery(latest.current, patch);
      emitted.current.add(latest.current.toString());
      setSp(latest.current, { replace: true });
    },
    [setSp],
  );

  // 검색 Input 은 로컬 State(한글 IME 안정) + URL 즉시 반영
  const [qInput, setQInput] = useState(query.q);
  const [seenQ, setSeenQ] = useState(query.q);
  if (seenQ !== query.q) {
    setSeenQ(query.q);
    setQInput(query.q);
  }
  const onQInput = (v: string) => {
    setQInput(v);
    update({ q: v });
  };

  const range = periodRange(query, today);
  const rangeKey = range.join('|');
  const stableRange = useMemo(() => range, [rangeKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const result = useMemo(() => filterTransactions(data?.transactions ?? [], query, today), [data, query, today]);
  const groups = useMemo(() => groupByDate(result.rows), [result.rows]);
  const totals = useMemo(() => monthTotals(data?.transactions ?? [], month), [data, month]);
  const budget = budgetForMonth(data?.budgets ?? [], month);
  const empty = emptyKind(result, query);

  // 삭제된 카테고리가 URL 에 남아 있으면 Filter 와 함께 URL 도 전체로 정리한다(BUG-4-1-3-01)
  const staleCategory = !!data && !!sp.get('category') && !options.some((c) => c.id === sp.get('category'));
  useEffect(() => {
    if (staleCategory) update({ category: null });
  }, [staleCategory, update]);

  // ---- 상세 Drawer/Sheet ↔ ?tx= ----
  const txParam = query.tx;
  const exists = !!txParam && !!data?.transactions.some((t) => t.id === txParam);
  const selectedId = exists ? txParam : null;
  const overlayId = useRef<string | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    void transactionsRepo.sweepOrphanReceipts();
    return () => {
      alive.current = false;
      commitUndo(); // 다른 Page 이동 = 삭제 확정
    };
  }, []);

  useEffect(() => {
    const isOpen = !!overlayId.current && useOverlays.getState().stack.some((e) => e.id === overlayId.current);
    if (selectedId) {
      useSelectedTx.setState((cur) => (cur.id === selectedId ? cur : { id: selectedId, editing: false }));
      if (!isOpen)
        overlayId.current = openOverlay({
          kind: 'drawer',
          title: '거래 상세',
          render: ({ close }) => <TransactionDetail close={close} />,
          // 수정 중 변경사항이 있으면 닫기(✕/ESC/Backdrop) 전에 T12 확인 → 나가기 = Detail 복귀
          beforeClose() {
            const sess = formSession.get();
            if (!sess || sess.kind !== 'edit' || !sess.dirty) return true;
            confirmDiscard(() => sess.exit());
            return false;
          },
          onClose: () => {
            const closedId = useSelectedTx.getState().id;
            overlayId.current = null;
            useSelectedTx.setState({ id: null, editing: false });
            if (alive.current && latest.current.has('tx')) {
              latest.current = applyQuery(latest.current, { tx: null });
              emitted.current.add(latest.current.toString());
              setSp(latest.current, { replace: true });
            }
            if (closedId) runReturnContext(`tx:${closedId}`); // 6-2 [열기]로 왔다면 6-2 Detail 로 복귀
          },
        });
    } else if (isOpen && !txParam) {
      closeOverlay(overlayId.current!, { force: true });
    }
  }, [selectedId, txParam, setSp]);

  // 수정 중 Header 타이틀 = "거래 수정"(D12)
  const editing = useSelectedTx((s) => s.editing);
  useEffect(() => {
    if (overlayId.current) useOverlays.getState().setTitle(overlayId.current, editing ? '거래 수정' : '거래 상세');
  }, [editing]);

  // 다른 거래 선택은 열린 Form 의 Unsaved 관문을 거친다(T12)
  const select = (id: string) => guardLeave(() => update({ tx: id }));
  // 카테고리 관리: 열린 Form 의 Unsaved 관문(T12) → 상세 Drawer 는 닫고(중첩 금지) Manager 를 연다
  const openCategoryManager = () =>
    guardLeave(() => {
      if (latest.current.has('tx')) update({ tx: null });
      openManager(document.activeElement as HTMLElement | null);
    });
  const resetFilters = () => update({ type: 'all', category: null, method: null });
  const clearSearch = () => {
    setQInput('');
    update({ q: '' });
  };

  const addButton = (
    <Button
      className="min-h-11 md:min-h-9"
      onClick={(e) => openTransactionForm({ mode: 'new', returnContext: { label: 'finance', returnTo: e.currentTarget } })}
    >
      {mobile ? '+ 입력' : '+ 거래 입력'}
    </Button>
  );
  const copy = empty ? EMPTY_COPY[empty] : null;

  return (
    <div className="flex flex-col gap-5" data-testid="finance-list">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-page-title">가계부</h1>
          <p className="mt-1 text-sm">수입과 지출을 한곳에서 관리하세요.</p>
        </div>
        <div className="flex items-center gap-2">
          {addButton}
          {mobile ? (
            <Dropdown label="더보기" trigger="⋯" items={[{ key: 'cat', label: '카테고리 관리', onSelect: openCategoryManager }]} />
          ) : (
            <button type="button" className={ghost} onClick={openCategoryManager}>
              카테고리 관리
            </button>
          )}
        </div>
      </header>

      {error && !data ? (
        <InlineError message="이번 달 요약을 불러오지 못했습니다." />
      ) : (
        <>
      <KpiCards loading={loading} income={totals.income} expense={totals.expense} budget={budget} monthLabel={`${Number(month.slice(5))}월`} />
      <CategorySummary
        loading={loading}
        totals={totals}
        options={options}
        limit={compact ? 3 : 4}
        showPct={!compact}
        monthLabel={`${Number(month.slice(5))}월`}
      />
        </>
      )}

      <section aria-label="거래내역" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 className="text-base font-semibold text-ink">거래내역</h2>
          {data && (
            <span data-testid="result-count" className="text-xs text-text/70">
              {result.rows.length}건 · {dotted(stableRange[0])} ~ {dotted(stableRange[1])}
            </span>
          )}
        </div>
        <FilterBar
          query={query}
          rangeText={stableRange}
          categories={options}
          qInput={qInput}
          onQInput={onQInput}
          onChange={update}
          onResetFilters={resetFilters}
        />
        {error ? (
          <InlineError
            message="거래를 불러오지 못했습니다."
            retry={
              <button type="button" className={ghost} onClick={retry}>
                다시 시도
              </button>
            }
          />
        ) : loading ? (
          <div className="flex flex-col gap-2" data-testid="list-skeleton">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-11" />
            ))}
          </div>
        ) : copy ? (
          <EmptyState
            message={copy.title}
            cta={
              <div className="flex flex-col items-center gap-3" data-testid="finance-empty" data-empty={empty}>
                {copy.hint && <p className="text-text/70">{copy.hint(query.q)}</p>}
                <div className="flex flex-wrap justify-center gap-2">
                  {empty === 'period' && addButton}
                  {(empty === 'filter' || empty === 'both') && (
                    <button type="button" className={ghost} onClick={resetFilters}>
                      필터 초기화
                    </button>
                  )}
                  {(empty === 'search' || empty === 'both') && (
                    <button type="button" className={ghost} onClick={clearSearch}>
                      검색어 지우기
                    </button>
                  )}
                </div>
              </div>
            }
          />
        ) : (
          <TransactionList groups={groups} today={today} options={options} selectedId={selectedId} compact={compact} onSelect={select} />
        )}
      </section>
    </div>
  );
}
