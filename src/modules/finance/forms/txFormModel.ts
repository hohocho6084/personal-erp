import { methodOptions, type CategoryOption, type TxType } from '../../../domain/categories';
import { validDateStr } from '../../../domain/dates';
import type { PayMethod, TransactionRecord } from '../../../platform/storage/db';
import { dotted } from '../list/filters';

/** 영수증 상태: 거래당 1개(TD-A17). 'new' 는 저장 전 선택한 File. */
export type ReceiptDraft = { kind: 'none' } | { kind: 'existing'; id: string } | { kind: 'new'; file: File };

/** Form 의 편집 값. amount = 천 단위 쉼표 표시 문자열, date = 'YYYY.MM.DD' 표시 문자열. */
export interface TxFormValues {
  type: TxType;
  title: string;
  amount: string;
  categoryId: string;
  date: string;
  method: PayMethod | '';
  memo: string;
  receipt: ReceiptDraft;
}

/** 호출 Context 가 미리 채워 주는 값(FIN-4-5 지출로 기록 · Dashboard 빠른 등록). 날짜 = 'YYYY-MM-DD', 금액 = 정수 원. */
export interface TxPrefill {
  type?: TxType;
  title?: string;
  amount?: number;
  categoryId?: string;
  date?: string;
  method?: PayMethod;
  memo?: string;
}

export type TxFormErrors = Partial<Record<'title' | 'amount' | 'category' | 'date' | 'method', string>>;

/** 숫자만 남기고 천 단위 구분(5,500 / 3,200,000). 큰 수도 문자열로만 다룬다. */
export function formatAmountInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** null = 미입력. 안전 정수 범위를 넘으면 그대로 큰 수(검증에서 거른다). */
export function amountValue(text: string): number | null {
  const digits = text.replace(/\D/g, '');
  return digits === '' ? null : Number(digits);
}

/** 입력 중 'YYYY.MM.DD' 로 자동 구분. */
export function formatDateInput(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 4) return d;
  if (d.length <= 6) return `${d.slice(0, 4)}.${d.slice(4)}`;
  return `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6)}`;
}

/** 'YYYY.MM.DD' → 'YYYY-MM-DD' (유효한 날짜만) */
export function parseDotted(text: string): string | null {
  return /^\d{4}\.\d{2}\.\d{2}$/.test(text) ? validDateStr(text.replaceAll('.', '-')) : null;
}

export function methodLabelFor(type: TxType): string {
  return type === 'income' ? '입금 방식' : '결제수단';
}

export function initialValues(opts: { today: string; prefill?: TxPrefill; lockType?: TxType; existing?: TransactionRecord; options?: CategoryOption[] }): TxFormValues {
  const { today, prefill, lockType, existing, options } = opts;
  if (existing) {
    const known = !options || options.some((c) => c.id === existing.categoryId);
    return {
      type: existing.type,
      title: existing.title,
      amount: formatAmountInput(String(existing.amount)),
      categoryId: known ? existing.categoryId : 'cat_etc', // 목록의 표시("기타")와 같은 기준
      date: dotted(existing.date),
      method: existing.method,
      memo: existing.memo ?? '',
      receipt: existing.receiptId ? { kind: 'existing', id: existing.receiptId } : { kind: 'none' },
    };
  }
  const type = lockType ?? prefill?.type ?? 'expense';
  const method = prefill?.method && methodOptions(type).includes(prefill.method) ? prefill.method : '';
  const cat = prefill?.categoryId && (!options || options.some((c) => c.id === prefill.categoryId)) ? prefill.categoryId : '';
  return {
    type,
    title: prefill?.title ?? '',
    amount: prefill?.amount !== undefined ? formatAmountInput(String(Math.trunc(prefill.amount))) : '',
    categoryId: cat,
    date: dotted(validDateStr(prefill?.date) ?? today),
    method,
    memo: prefill?.memo ?? '',
    receipt: { kind: 'none' },
  };
}

/** 유형 전환: 카테고리·거래명·금액·날짜·메모·영수증 유지, 결제수단/입금 방식은 미선택으로(T2). */
export function switchType(v: TxFormValues, type: TxType): TxFormValues {
  return type === v.type ? v : { ...v, type, method: '' };
}

export function validate(v: TxFormValues): TxFormErrors {
  const e: TxFormErrors = {};
  if (!v.title.trim()) e.title = '거래명을 입력해주세요.';
  const a = amountValue(v.amount);
  if (a === null) e.amount = '금액을 입력해주세요.';
  else if (!(a > 0) || !Number.isSafeInteger(a)) e.amount = '0보다 큰 금액을 입력해주세요.';
  if (!v.categoryId) e.category = '카테고리를 선택해주세요.';
  if (!parseDotted(v.date)) e.date = '날짜를 입력해주세요.';
  if (!v.method) e.method = v.type === 'income' ? '입금 방식을 선택해주세요.' : '결제수단을 선택해주세요.';
  return e;
}

function sameReceipt(a: ReceiptDraft, b: ReceiptDraft): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'existing' && b.kind === 'existing') return a.id === b.id;
  if (a.kind === 'new' && b.kind === 'new') return a.file === b.file;
  return true;
}

/** Initial State 와 현재 값 비교(T12). 영수증 교체·제거도 변경이다. */
export function isDirty(initial: TxFormValues, current: TxFormValues): boolean {
  return (
    initial.type !== current.type ||
    initial.title !== current.title ||
    initial.amount !== current.amount ||
    initial.categoryId !== current.categoryId ||
    initial.date !== current.date ||
    initial.method !== current.method ||
    initial.memo !== current.memo ||
    !sameReceipt(initial.receipt, current.receipt)
  );
}

/** 검증을 통과한 값 → 저장 Record. 영수증 id 는 existing 일 때만 채운다('new' 는 Repository 가 부여). */
export function toRecord(v: TxFormValues, ctx: { id: string; stamp: string; base?: TransactionRecord }): TransactionRecord {
  return {
    ...ctx.base,
    id: ctx.id,
    type: v.type,
    title: v.title.trim(),
    amount: amountValue(v.amount) as number,
    categoryId: v.categoryId,
    date: parseDotted(v.date) as string,
    method: v.method as PayMethod,
    memo: v.memo.trim() ? v.memo.trim() : undefined,
    receiptId: v.receipt.kind === 'existing' ? v.receipt.id : undefined,
    createdAt: ctx.base?.createdAt ?? ctx.stamp,
    updatedAt: ctx.stamp,
  };
}
