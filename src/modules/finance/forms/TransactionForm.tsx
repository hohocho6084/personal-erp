import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useBlocker } from 'react-router';
import { methodOptions, METHOD_LABEL, type CategoryOption, type TxType } from '../../../domain/categories';
import { todayStr } from '../../../domain/dates';
import { now } from '../../../platform/clock';
import { newId } from '../../../platform/ids';
import { db, type TransactionRecord } from '../../../platform/storage/db';
import { transactionsRepo } from '../../../platform/storage/repositories/transactions';
import { Button } from '../../../ui/Button';
import { DatePicker } from '../../../ui/DatePicker';
import { useReceiptUrl } from '../detail/ReceiptPreview';
import { confirmDiscard, formSession, guardLeave } from './formSession';
import {
  formatAmountInput, formatDateInput, initialValues, isDirty, methodLabelFor, parseDotted, switchType, toRecord,
  validate, type ReceiptDraft, type TxFormErrors, type TxFormValues, type TxPrefill,
} from './txFormModel';

export interface TransactionFormProps {
  mode: 'new' | 'edit';
  options: CategoryOption[];
  existing?: TransactionRecord;
  prefill?: TxPrefill;
  lockType?: TxType;
  /** 반복 결제 [지출로 기록]: 저장되는 거래에 규칙·회차를 남긴다(New 전용) */
  recurring?: { ruleId: string; occurrence: string };
  /** 저장 성공 · 확인 없이 나가기에서 Form 을 벗어난다(New = Overlay 닫기, Edit = Detail 복귀) */
  onExit: () => void;
  /** 저장 성공 후에만 호출 */
  onSaved?: (tx: TransactionRecord) => void;
}

const field = 'min-h-11 w-full rounded-control border border-ink/30 bg-surface-1 px-3 text-sm md:min-h-9 disabled:opacity-50';
const ghost = 'min-h-11 rounded-control border border-ink/30 px-3 text-sm text-ink hover:bg-surface-1 md:min-h-9';

/** 페이지 이동 시도 시 Unsaved 확인(T12 "다른 Page · Module 이동"). */
function LeaveBlocker({ dirty }: { dirty: boolean }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);
  const asked = useRef(false);
  useEffect(() => {
    if (blocker.state !== 'blocked') {
      asked.current = false;
      return;
    }
    if (asked.current) return;
    asked.current = true;
    confirmDiscard(
      () => blocker.proceed(),
      () => blocker.reset(),
    );
  }, [blocker]);
  return null;
}

function ReceiptThumb({ receipt }: { receipt: ReceiptDraft }) {
  const existingId = receipt.kind === 'existing' ? receipt.id : undefined;
  const existingUrl = useReceiptUrl(existingId);
  const existingName = useLiveQuery(async () => (existingId ? ((await db.receipts.get(existingId))?.name ?? '') : ''), [existingId]);
  const file = receipt.kind === 'new' ? receipt.file : null;
  const objectUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => (objectUrl ? URL.revokeObjectURL(objectUrl) : undefined), [objectUrl]);
  const url = file ? objectUrl : existingUrl;
  const name = file ? file.name : existingName;
  return (
    <div className="flex min-w-0 items-center gap-3">
      {url ? (
        <img src={url} alt="영수증 썸네일" className="h-16 w-auto shrink-0 rounded-control border border-border object-cover" />
      ) : (
        <span className="text-sm">불러오는 중</span>
      )}
      <span data-testid="receipt-name" className="min-w-0 break-all text-sm">
        {name}
      </span>
    </div>
  );
}

/** 4-3 거래 입력/수정 공통 Form. 값·검증·Dirty 는 transactionForm.ts, Unsaved 관문은 formSession.ts. */
export function TransactionForm({ mode, options, existing, prefill, lockType, recurring, onExit, onSaved }: TransactionFormProps) {
  const uid = useId();
  const [initial] = useState(() => initialValues({ today: todayStr(), prefill, lockType, existing, options }));
  const [v, setV] = useState<TxFormValues>(initial);
  const [errors, setErrors] = useState<TxFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [fileNote, setFileNote] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dateBtn = useRef<HTMLButtonElement>(null);
  const radios = useRef<Record<TxType, HTMLButtonElement | null>>({ expense: null, income: null });

  const dirty = isDirty(initial, v);
  const onExitRef = useRef(onExit);
  useEffect(() => {
    onExitRef.current = onExit;
  });

  // 열린 Form 등록 → 다른 동작(Row 선택 · 카테고리 관리 · Overlay 닫기)이 Unsaved 를 판단한다.
  useEffect(() => {
    formSession.set({ kind: mode, dirty, exit: () => onExitRef.current() });
    return () => formSession.set(null);
  }, [mode, dirty]);

  // 달력이 열려 있을 때 ESC 는 달력만 닫는다(Form 은 유지)
  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      setPickerOpen(false);
      dateBtn.current?.focus();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [pickerOpen]);

  // 첫 필드(거래 유형)로 Focus
  useEffect(() => {
    radios.current[initial.type]?.focus();
  }, [initial.type]);

  const set = <K extends keyof TxFormValues>(key: K, value: TxFormValues[K], clear?: keyof TxFormErrors) => {
    setV((x) => ({ ...x, [key]: value }));
    if (clear) setErrors((e) => ({ ...e, [clear]: undefined }));
  };

  const setType = (t: TxType) => {
    if (lockType && t !== lockType) return;
    setV((x) => switchType(x, t));
    setErrors((e) => ({ ...e, method: undefined }));
  };
  const onRadioKey = (e: KeyboardEvent) => {
    const next: Record<string, TxType> = { ArrowLeft: 'expense', ArrowUp: 'expense', ArrowRight: 'income', ArrowDown: 'income' };
    const t = next[e.key];
    if (!t || (lockType && t !== lockType)) return;
    e.preventDefault();
    setType(t);
    radios.current[t]?.focus();
  };

  const attach = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFileNote(true);
      return;
    }
    setFileNote(false);
    set('receipt', { kind: 'new', file });
  };

  const save = async () => {
    const next = validate(v);
    setErrors(next);
    if (Object.keys(next).length) return;
    const stamp = now().toISOString();
    const row = toRecord(v, { id: existing?.id ?? newId(), stamp, base: existing });
    if (!existing && recurring) {
      row.recurringRuleId = recurring.ruleId;
      row.recurringOccurrence = recurring.occurrence;
    }
    setSaving(true);
    setSaveError(false);
    let saved: TransactionRecord;
    try {
      saved = await transactionsRepo.save({
        tx: row,
        newReceipt: v.receipt.kind === 'new' ? v.receipt.file : undefined,
        dropReceiptId:
          initial.receipt.kind === 'existing' && (v.receipt.kind !== 'existing' || v.receipt.id !== initial.receipt.id)
            ? initial.receipt.id
            : undefined,
      });
    } catch {
      setSaveError(true);
      setSaving(false);
      return;
    }
    formSession.set(null); // 저장 성공 후에는 같은 경고를 다시 띄우지 않는다
    onExit();
    onSaved?.(saved);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!saving) void save();
  };

  const err = (key: keyof TxFormErrors) =>
    errors[key] ? (
      <p id={`${uid}-${key}-err`} className="text-sm text-warning-ink">
        {errors[key]}
      </p>
    ) : null;
  const a11y = (key: keyof TxFormErrors) => ({
    'aria-required': true as const,
    'aria-invalid': !!errors[key],
    'aria-describedby': errors[key] ? `${uid}-${key}-err` : undefined,
  });

  const mine = options.filter((c) => !c.builtin);
  const builtin = options.filter((c) => c.builtin);
  const methodLabel = methodLabelFor(v.type);
  const dateIso = parseDotted(v.date);

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4" data-testid="transaction-form">
      <LeaveBlocker dirty={dirty} />

      <div className="flex flex-col gap-1">
        <span id={`${uid}-type`} className="text-sm font-semibold">
          거래 유형 <span aria-hidden="true">*</span>
        </span>
        <div role="radiogroup" aria-labelledby={`${uid}-type`} className="grid grid-cols-2 gap-1 rounded-control border border-ink/30 p-1">
          {(['expense', 'income'] as const).map((t) => {
            const on = v.type === t;
            const locked = !!lockType && t !== lockType;
            return (
              <button
                key={t}
                ref={(el) => {
                  radios.current[t] = el;
                }}
                type="button"
                role="radio"
                aria-checked={on}
                aria-disabled={locked || undefined}
                tabIndex={on ? 0 : -1}
                onClick={() => setType(t)}
                onKeyDown={onRadioKey}
                className={`min-h-11 rounded-control text-sm md:min-h-8 ${on ? 'bg-surface-3 font-semibold text-ink' : 'text-ink hover:bg-surface-1'} ${locked ? 'opacity-50' : ''}`}
              >
                {t === 'expense' ? '지출' : '수입'}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${uid}-title`} className="text-sm font-semibold">
          거래명 <span aria-hidden="true">*</span>
        </label>
        <input id={`${uid}-title`} value={v.title} onChange={(e) => set('title', e.target.value, 'title')} className={field} {...a11y('title')} />
        {err('title')}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${uid}-amount`} className="text-sm font-semibold">
          금액 <span aria-hidden="true">*</span>
        </label>
        <div className="flex items-center gap-2">
          <span aria-hidden="true">₩</span>
          <input
            id={`${uid}-amount`}
            inputMode="numeric"
            autoComplete="off"
            value={v.amount}
            onChange={(e) => set('amount', formatAmountInput(e.target.value), 'amount')}
            className={`${field} font-mono`}
            {...a11y('amount')}
          />
        </div>
        {err('amount')}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${uid}-category`} className="text-sm font-semibold">
          카테고리 <span aria-hidden="true">*</span>
        </label>
        <select id={`${uid}-category`} value={v.categoryId} onChange={(e) => set('categoryId', e.target.value, 'category')} className={field} {...a11y('category')}>
          <option value="" disabled>
            카테고리 선택
          </option>
          <optgroup label="기본 카테고리">
            {builtin.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </optgroup>
          {mine.length > 0 && (
            <optgroup label="내 카테고리">
              {mine.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        {err('category')}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${uid}-date`} className="text-sm font-semibold">
          날짜 <span aria-hidden="true">*</span>
        </label>
        <div className="flex items-center gap-2">
          <input
            id={`${uid}-date`}
            inputMode="numeric"
            autoComplete="off"
            placeholder="YYYY.MM.DD"
            value={v.date}
            onChange={(e) => set('date', formatDateInput(e.target.value), 'date')}
            className={`${field} font-mono`}
            {...a11y('date')}
          />
          <button
            ref={dateBtn}
            type="button"
            aria-label="달력 열기"
            aria-expanded={pickerOpen}
            aria-controls={`${uid}-picker`}
            onClick={() => setPickerOpen((o) => !o)}
            className={`${ghost} shrink-0`}
          >
            📅
          </button>
        </div>
        {pickerOpen && (
          <div
            id={`${uid}-picker`}
            role="dialog"
            aria-label="달력"
            className="rounded-card border border-border bg-paper p-3"
          >
            <DatePicker
              selected={dateIso ?? todayStr()}
              today={todayStr()}
              onSelect={(d) => {
                set('date', d.replaceAll('-', '.'), 'date');
                setPickerOpen(false);
                dateBtn.current?.focus();
              }}
              onToday={() => {
                set('date', todayStr().replaceAll('-', '.'), 'date');
                setPickerOpen(false);
                dateBtn.current?.focus();
              }}
            />
          </div>
        )}
        {err('date')}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${uid}-method`} className="text-sm font-semibold">
          {methodLabel} <span aria-hidden="true">*</span>
        </label>
        <select id={`${uid}-method`} value={v.method} onChange={(e) => set('method', e.target.value as TxFormValues['method'], 'method')} className={field} {...a11y('method')}>
          <option value="" disabled>
            {methodLabel} 선택
          </option>
          {methodOptions(v.type).map((m) => (
            <option key={m} value={m}>
              {METHOD_LABEL[m]}
            </option>
          ))}
        </select>
        {err('method')}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${uid}-memo`} className="text-sm font-semibold">
          메모 <span className="font-normal">(선택)</span>
        </label>
        <textarea
          id={`${uid}-memo`}
          rows={3}
          placeholder="선택 입력"
          value={v.memo}
          onChange={(e) => set('memo', e.target.value)}
          className="w-full rounded-control border border-ink/30 bg-surface-1 p-3 text-sm"
        />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">
          영수증 <span className="font-normal">(선택 · 이미지 1개)</span>
        </span>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          data-testid="receipt-input"
          aria-label="영수증 파일 선택"
          onChange={(e) => {
            attach(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        {v.receipt.kind === 'none' ? (
          <div>
            <button type="button" className={ghost} onClick={() => fileRef.current?.click()}>
              첨부
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <ReceiptThumb receipt={v.receipt} />
            <div className="flex gap-2">
              <button type="button" className={ghost} onClick={() => fileRef.current?.click()}>
                교체
              </button>
              <button type="button" className={ghost} onClick={() => set('receipt', { kind: 'none' })}>
                제거
              </button>
            </div>
          </div>
        )}
        {fileNote && (
          <p role="status" className="text-sm text-warning-ink">
            이미지 파일만 첨부할 수 있습니다.
          </p>
        )}
      </div>

      <div className="sticky bottom-0 -mx-1 flex flex-col gap-2 bg-paper px-1 py-2">
        {saveError && (
          <div role="alert" className="flex flex-wrap items-center gap-3 rounded-control bg-warning-wash p-3 text-sm text-warning-ink">
            <span>거래를 저장하지 못했습니다. 다시 시도해주세요.</span>
            <button type="button" className="min-h-11 underline md:min-h-0" onClick={() => void save()}>
              다시 시도
            </button>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" className="min-h-11 md:min-h-9" onClick={() => guardLeave(() => {})}>
            취소
          </Button>
          <Button type="submit" className="min-h-11 md:min-h-9" disabled={saving}>
            {saving ? '저장 중...' : '저장'}
          </Button>
        </div>
      </div>
    </form>
  );
}
