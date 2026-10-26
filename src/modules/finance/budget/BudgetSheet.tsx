import { useId, useState, type FormEvent } from 'react';
import { budgetsRepo } from '../../../platform/storage/repositories/budgets';
import { Button } from '../../../ui/Button';
import { amountValue, formatAmountInput } from '../forms/txFormModel';

const field = 'min-h-11 w-full rounded-control border border-ink/30 bg-surface-1 px-3 text-sm md:min-h-9';
const MAX = Number.MAX_SAFE_INTEGER;

/** 4-2-1 월 예산 금액 1개. 0 · 빈 값 = 저장 불가. 삭제 Action 없음. */
export function BudgetSheet({ current, month, onExit }: { current: number | null; month: string; onExit: () => void }) {
  const uid = useId();
  const [text, setText] = useState(current === null ? '' : formatAmountInput(String(current)));
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState(false);
  const amount = amountValue(text);
  const invalid = amount === null || amount <= 0 || amount > MAX;

  const showErr = invalid && touched;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (invalid || busy) return;
    setBusy(true);
    setFail(false);
    try {
      await budgetsRepo.setFrom(month, amount);
      onExit();
    } catch {
      setFail(true);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4" data-testid="budget-form">
      <div className="flex flex-col gap-1">
        <label htmlFor={`${uid}-amount`} className="text-sm font-semibold">
          월 예산 금액 <span aria-hidden="true">*</span>
        </label>
        <div className="flex items-center gap-2">
          <span aria-hidden="true">₩</span>
          <input
            id={`${uid}-amount`}
            inputMode="numeric"
            autoComplete="off"
            placeholder="금액 입력"
            value={text}
            onChange={(e) => {
              setTouched(true);
              setText(formatAmountInput(e.target.value));
            }}
            aria-invalid={showErr}
            aria-describedby={showErr ? `${uid}-err` : undefined}
            className={`${field} font-mono`}
          />
        </div>
        {showErr && (
          <p id={`${uid}-err`} role="alert" className="text-xs text-warning-ink">
            ⚠ 0보다 큰 금액을 입력하세요.
          </p>
        )}
        <p className="text-xs text-slate">숫자만 · 천 단위 , 자동 · 0보다 큰 값 · 설정한 예산은 다음 달에도 그대로 적용됩니다.</p>
      </div>
      {fail && (
        <p role="alert" className="text-xs text-warning-ink">
          저장하지 못했습니다. 잠시 후 다시 시도해 주세요.
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" className="min-h-11 md:min-h-9" onClick={onExit}>
          취소
        </Button>
        <Button type="submit" className="min-h-11 md:min-h-9" disabled={invalid || busy}>
          저장
        </Button>
      </div>
    </form>
  );
}
