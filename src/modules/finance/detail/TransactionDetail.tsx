import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { categoryName, categoryOptions, METHOD_LABEL } from '../../../domain/categories';
import { dotted } from '../list/filters';
import { formatSigned } from '../../../domain/money';
import { db } from '../../../platform/storage/db';
import { Button } from '../../../ui/Button';
import { LinkedMemoLines } from '../../memo/links/LinkedMemoLines';
import { TransactionFormLoader } from '../forms/TransactionFormLoader';
import { confirmDeleteTransaction } from './deleteTransaction';
import { openReceiptPreview, useReceiptUrl } from './ReceiptPreview';
import { useSelectedTx } from './selection';

function Receipt({ receiptId }: { receiptId: string | undefined }) {
  const url = useReceiptUrl(receiptId);
  if (!receiptId || url === null) return <span>첨부된 영수증 없음</span>;
  if (url === undefined) return <span>불러오는 중</span>;
  return (
    <button
      type="button"
      aria-label="영수증 보기"
      onClick={() => openReceiptPreview(receiptId)}
      className="block rounded-control border border-border p-1 hover:bg-surface-1"
    >
      <img src={url} alt="영수증 썸네일" className="h-20 w-auto rounded-control object-cover" />
    </button>
  );
}

/** 4-1-1 상세 내용. 같은 Container 에서 선택된 거래만 바뀐다. */
export function TransactionDetail({ close }: { close: () => void }) {
  const id = useSelectedTx((s) => s.id);
  const editing = useSelectedTx((s) => s.editing);
  // undefined = 조회 중, null = 없음(삭제됨)
  const data = useLiveQuery(
    async () => ({ tx: (id ? await db.transactions.get(id) : undefined) ?? null, custom: await db.categories.toArray() }),
    [id],
  );
  const missing = data !== undefined && data.tx === null;
  useEffect(() => {
    if (missing) close();
  }, [missing, close]);
  if (!data || !data.tx) return null;
  const tx = data.tx;
  const income = tx.type === 'income';

  // 수정: 닫았다 열지 않고 같은 Container 의 내용만 Form 으로 바뀐다. 취소/저장 = Detail 복귀.
  if (editing)
    return (
      <TransactionFormLoader
        key={tx.id}
        mode="edit"
        existing={tx}
        onExit={() => useSelectedTx.setState({ editing: false })}
      />
    );

  return (
    <div className="flex flex-col gap-4" data-testid="transaction-detail">
      <span className="inline-flex w-fit rounded-control border border-ink/30 px-2 py-0.5 text-xs text-ink">
        {income ? '수입' : '지출'}
      </span>
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 whitespace-pre-wrap break-words text-lg font-semibold">{tx.title}</h3>
        <span className="shrink-0 font-mono text-lg">{formatSigned(tx.type, tx.amount)}</span>
      </div>
      <dl className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-3 text-sm">
        <dt className="text-text/70">카테고리</dt>
        <dd>{categoryName(categoryOptions(data.custom), tx.categoryId)}</dd>
        <dt className="text-text/70">날짜</dt>
        <dd>{dotted(tx.date)}</dd>
        <dt className="text-text/70">{income ? '입금 방식' : '결제수단'}</dt>
        <dd>{METHOD_LABEL[tx.method]}</dd>
        <dt className="text-text/70">메모</dt>
        <dd className="whitespace-pre-wrap break-words">{tx.memo || '메모 없음'}</dd>
        {tx.recurringRuleId && (
          <>
            <dt className="text-text/70">출처</dt>
            <dd data-testid="recurring-origin">반복 결제에서 생성됨</dd>
          </>
        )}
        <dt className="text-text/70">영수증</dt>
        <dd>
          <Receipt receiptId={tx.receiptId} />
        </dd>
      </dl>
      <LinkedMemoLines kind="transaction" id={tx.id} />
      <div className="sticky bottom-0 flex justify-start gap-2 bg-canvas py-2">
        <Button className="min-h-11 md:min-h-9" onClick={() => useSelectedTx.setState({ editing: true })}>
          수정
        </Button>
        <Button variant="secondary" className="min-h-11 md:min-h-9" onClick={() => confirmDeleteTransaction({ tx, onDeleted: close })}>
          삭제
        </Button>
      </div>
    </div>
  );
}
