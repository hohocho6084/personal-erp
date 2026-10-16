import type { CategoryRecord, PayMethod } from '../platform/storage/db';

// 기본 카테고리 13개는 코드 상수(TD §7.1). 거래는 categoryId 로 참조한다. 수입/지출 구분 없는 공통 목록(FIN3 M2).
export interface CategoryOption {
  id: string;
  name: string;
  builtin: boolean;
}

export const DEFAULT_CATEGORIES: CategoryOption[] = [
  ['cat_food', '식비'],
  ['cat_transport', '교통'],
  ['cat_shopping', '쇼핑'],
  ['cat_living', '생활'],
  ['cat_housing', '주거'],
  ['cat_subscription', '구독·고정비'],
  ['cat_health', '건강'],
  ['cat_leisure', '여가'],
  ['cat_salary', '급여'],
  ['cat_side', '부수입'],
  ['cat_allowance', '용돈'],
  ['cat_refund', '환급'],
  ['cat_etc', '기타'],
].map(([id, name]) => ({ id, name, builtin: true }));

/** 기본 13 + 내 카테고리(가나다순). */
export function categoryOptions(custom: CategoryRecord[]): CategoryOption[] {
  const mine = custom
    .map((c) => ({ id: c.id, name: c.name, builtin: false }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  return [...DEFAULT_CATEGORIES, ...mine];
}

export function categoryName(options: CategoryOption[], id: string): string {
  return options.find((c) => c.id === id)?.name ?? '기타';
}

export const METHOD_LABEL: Record<PayMethod, string> = {
  credit: '신용카드',
  debit: '체크카드',
  cash: '현금',
  transfer: '계좌이체',
  etc: '기타',
};

export type TxType = 'income' | 'expense';

/** 유형별 방식 Option Domain: 지출=결제수단 5종, 수입=입금 방식 3종, 전체=합집합. */
export function methodOptions(type: TxType | 'all'): PayMethod[] {
  if (type === 'expense') return ['credit', 'debit', 'cash', 'transfer', 'etc'];
  if (type === 'income') return ['transfer', 'cash', 'etc'];
  return ['credit', 'debit', 'cash', 'transfer', 'etc'];
}

export function methodFieldLabel(type: TxType | 'all'): string {
  return type === 'expense' ? '결제수단' : type === 'income' ? '입금 방식' : '결제/입금 방식';
}
