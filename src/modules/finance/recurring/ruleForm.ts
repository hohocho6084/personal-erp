import type { Freq } from '../../../domain/recurringPayments';
import type { PayMethod, RecurringRuleRecord } from '../../../platform/storage/db';
import { dotted } from '../list/filters';
import { amountValue, formatAmountInput, parseDotted } from '../forms/txFormModel';

/** 4-5-1 Form 값. amount = 천 단위 쉼표 문자열, startDate = 'YYYY.MM.DD' 표시 문자열. */
export interface RuleFormValues {
  title: string;
  amount: string;
  categoryId: string;
  method: PayMethod | '';
  freq: Freq | '';
  startDate: string;
}

export type RuleFormErrors = Partial<Record<'title' | 'amount' | 'category' | 'method' | 'freq' | 'startDate', string>>;

export function initialRuleValues(existing?: RecurringRuleRecord): RuleFormValues {
  if (!existing) return { title: '', amount: '', categoryId: '', method: '', freq: '', startDate: '' };
  return {
    title: existing.title,
    amount: formatAmountInput(String(existing.amount)),
    categoryId: existing.categoryId,
    method: existing.method,
    freq: existing.freq,
    startDate: dotted(existing.startDate),
  };
}

/** 4-3 과 동일한 규칙·문구(RS2–RS5) */
export function validateRule(v: RuleFormValues): RuleFormErrors {
  const e: RuleFormErrors = {};
  if (!v.title.trim()) e.title = '거래명을 입력해주세요.';
  const a = amountValue(v.amount);
  if (a === null) e.amount = '금액을 입력해주세요.';
  else if (!(a > 0) || !Number.isSafeInteger(a)) e.amount = '0보다 큰 금액을 입력해주세요.';
  if (!v.categoryId) e.category = '카테고리를 선택해주세요.';
  if (!v.method) e.method = '결제수단을 선택해주세요.';
  if (!v.freq) e.freq = '반복 주기를 선택해주세요.';
  if (!parseDotted(v.startDate)) e.startDate = '시작일을 입력해주세요.';
  return e;
}

/** 검증을 통과한 값 → 저장 Record (createdAt 은 신규 등록 시각, 수정 시 유지) */
export function toRuleRecord(v: RuleFormValues, ctx: { id: string; createdAt: string }): RecurringRuleRecord {
  return {
    id: ctx.id,
    title: v.title.trim(),
    amount: amountValue(v.amount) as number,
    categoryId: v.categoryId,
    method: v.method as PayMethod,
    freq: v.freq as Freq,
    startDate: parseDotted(v.startDate) as string,
    createdAt: ctx.createdAt,
  };
}
