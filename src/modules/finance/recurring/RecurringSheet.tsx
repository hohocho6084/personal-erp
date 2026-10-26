import { useId, useRef, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { categoryOptions, methodOptions, METHOD_LABEL } from '../../../domain/categories';
import { todayStr } from '../../../domain/dates';
import { cadenceHint, FREQ_LABEL, type Freq } from '../../../domain/recurringPayments';
import { now } from '../../../platform/clock';
import { newId } from '../../../platform/ids';
import { openConfirm } from '../../../platform/overlay/OverlayHost';
import { db, type RecurringRuleRecord } from '../../../platform/storage/db';
import { recurringRulesRepo } from '../../../platform/storage/repositories/recurringRules';
import { Button } from '../../../ui/Button';
import { DatePicker } from '../../../ui/DatePicker';
import { formatAmountInput, formatDateInput, parseDotted } from '../forms/txFormModel';
import { initialRuleValues, toRuleRecord, validateRule, type RuleFormErrors, type RuleFormValues } from './ruleForm';

const field = 'min-h-11 w-full rounded-control border border-ink/30 bg-surface-1 px-3 text-sm md:min-h-9 disabled:opacity-50';
const ghost = 'min-h-11 rounded-control border border-ink/30 px-3 text-sm text-ink hover:bg-surface-1 md:min-h-9';
const FREQS: Freq[] = ['weekly', 'monthly', 'yearly'];

/** 4-5-1 반복 결제 신규/수정. 유형은 지출만. 삭제는 수정 Mode 에서만(확인 Modal 중첩, Undo 없음). */
export function RecurringSheet({ existing, onExit }: { existing: RecurringRuleRecord | null; onExit: () => void }) {
  const uid = useId();
  const custom = useLiveQuery(() => db.categories.toArray(), []);
  const [v, setV] = useState<RuleFormValues>(() => initialRuleValues(existing ?? undefined));
  const [errors, setErrors] = useState<RuleFormErrors>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const dateBtn = useRef<HTMLButtonElement>(null);
  if (!custom) return null;

  const options = categoryOptions(custom);
  const builtin = options.filter((c) => c.builtin);
  const mine = options.filter((c) => !c.builtin);
  const startIso = parseDotted(v.startDate);

  const set = <K extends keyof RuleFormValues>(key: K, value: RuleFormValues[K], clear?: keyof RuleFormErrors) => {
    setV((x) => ({ ...x, [key]: value }));
    if (clear) setErrors((e) => ({ ...e, [clear]: undefined }));
  };

  const save = async () => {
    const next = validateRule(v);
    setErrors(next);
    if (Object.keys(next).length || busy) return;
    setBusy(true);
    setFail(false);
    try {
      await recurringRulesRepo.save(toRuleRecord(v, { id: existing?.id ?? newId(), createdAt: existing?.createdAt ?? now().toISOString() }));
      onExit();
    } catch {
      setFail(true);
      setBusy(false);
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save();
  };

  const askDelete = () => {
    if (!existing) return;
    openConfirm({
      title: '반복 결제를 삭제할까요?',
      message: `'${existing.title}' 반복 규칙이 삭제되어 이후 예정 결제가 더 이상 표시되지 않습니다. 이미 기록한 거래는 유지됩니다.`,
      confirmLabel: '삭제',
      cancelLabel: '취소',
      destructive: true,
      onConfirm: () => {
        void recurringRulesRepo.remove(existing.id).then(onExit, () => setFail(true));
      },
    });
  };

  const err = (key: keyof RuleFormErrors) =>
    errors[key] ? (
      <p id={`${uid}-${key}-err`} className="text-sm text-warning-ink">
        {errors[key]}
      </p>
    ) : null;
  const a11y = (key: keyof RuleFormErrors) => ({
    'aria-required': true as const,
    'aria-invalid': !!errors[key],
    'aria-describedby': errors[key] ? `${uid}-${key}-err` : undefined,
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4" data-testid="recurring-form">
      <div className="flex flex-col gap-1">
        <label htmlFor={`${uid}-title`} className="text-sm font-semibold">
          거래명 <span aria-hidden="true">*</span>
        </label>
        <input id={`${uid}-title`} value={v.title} placeholder="거래명 입력" onChange={(e) => set('title', e.target.value, 'title')} className={field} {...a11y('title')} />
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
            placeholder="금액 입력"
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
        <label htmlFor={`${uid}-method`} className="text-sm font-semibold">
          결제수단 <span aria-hidden="true">*</span>
        </label>
        <select id={`${uid}-method`} value={v.method} onChange={(e) => set('method', e.target.value as RuleFormValues['method'], 'method')} className={field} {...a11y('method')}>
          <option value="" disabled>
            결제수단 선택
          </option>
          {methodOptions('expense').map((m) => (
            <option key={m} value={m}>
              {METHOD_LABEL[m]}
            </option>
          ))}
        </select>
        {err('method')}
      </div>

      <div className="flex flex-col gap-1">
        <span id={`${uid}-freq`} className="text-sm font-semibold">
          반복 주기 <span aria-hidden="true">*</span>
        </span>
        <div role="radiogroup" aria-labelledby={`${uid}-freq`} className="grid grid-cols-3 gap-1 rounded-control border border-ink/30 p-1">
          {FREQS.map((f) => {
            const on = v.freq === f;
            return (
              <button
                key={f}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => set('freq', f, 'freq')}
                className={`min-h-11 rounded-control text-sm md:min-h-8 ${on ? 'bg-surface-3 font-semibold text-ink' : 'text-ink hover:bg-surface-1'}`}
              >
                {FREQ_LABEL[f]}
              </button>
            );
          })}
        </div>
        {err('freq')}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${uid}-start`} className="text-sm font-semibold">
          시작일 <span aria-hidden="true">*</span>
        </label>
        <div className="flex items-center gap-2">
          <input
            id={`${uid}-start`}
            inputMode="numeric"
            autoComplete="off"
            placeholder="YYYY.MM.DD"
            value={v.startDate}
            onChange={(e) => set('startDate', formatDateInput(e.target.value), 'startDate')}
            className={`${field} font-mono`}
            {...a11y('startDate')}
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
          <div id={`${uid}-picker`} role="dialog" aria-label="달력" className="rounded-card border border-border bg-paper p-3">
            <DatePicker
              selected={startIso ?? todayStr()}
              today={todayStr()}
              onSelect={(d) => {
                set('startDate', d.replaceAll('-', '.'), 'startDate');
                setPickerOpen(false);
                dateBtn.current?.focus();
              }}
              onToday={() => {
                set('startDate', todayStr().replaceAll('-', '.'), 'startDate');
                setPickerOpen(false);
                dateBtn.current?.focus();
              }}
            />
          </div>
        )}
        {err('startDate')}
        {v.freq && startIso && (
          <p className="text-xs text-slate" data-testid="cadence-hint">
            {cadenceHint(v.freq, startIso)}
          </p>
        )}
      </div>

      {fail && (
        <p role="alert" className="text-sm text-warning-ink">
          저장하지 못했습니다. 잠시 후 다시 시도해 주세요.
        </p>
      )}
      <div className="sticky bottom-0 -mx-1 flex items-center gap-2 bg-paper px-1 py-2">
        {existing && (
          <Button variant="secondary" className="min-h-11 md:min-h-9" onClick={askDelete}>
            삭제
          </Button>
        )}
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" className="min-h-11 md:min-h-9" onClick={onExit}>
            취소
          </Button>
          <Button type="submit" className="min-h-11 md:min-h-9" disabled={busy}>
            저장
          </Button>
        </div>
      </div>
    </form>
  );
}
