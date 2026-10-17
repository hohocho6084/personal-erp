import type { BudgetRecord, CategoryRecord, PayMethod, ReceiptRecord, RecurringRuleRecord, TransactionRecord } from './storage/db';

// QA/E2E 전용 가계부 Seed Fixture(개발/테스트 빌드에만 포함). 기준 시각 = 2026-09-16.
type Seed = {
  transactions: TransactionRecord[];
  categories?: CategoryRecord[];
  budgets?: BudgetRecord[];
  receipts?: ReceiptRecord[];
  recurringRules?: RecurringRuleRecord[];
};

let seq = 0;
const pad = (n: number) => String(n).padStart(2, '0');
function tx(
  p: Pick<TransactionRecord, 'type' | 'title' | 'amount' | 'categoryId' | 'date' | 'method'> & Partial<TransactionRecord>,
): TransactionRecord {
  const n = ++seq; // 같은 날짜에서는 나중에 만든 것이 위에 보인다
  const at = `${p.date}T12:${pad(n % 60)}:00`;
  return { id: `fx-tx-${n}`, createdAt: at, updatedAt: at, ...p };
}
const exp = (title: string, amount: number, categoryId: string, date: string, method: PayMethod, extra: Partial<TransactionRecord> = {}) =>
  tx({ type: 'expense', title, amount, categoryId, date, method, ...extra });
const inc = (title: string, amount: number, categoryId: string, date: string, method: PayMethod, extra: Partial<TransactionRecord> = {}) =>
  tx({ type: 'income', title, amount, categoryId, date, method, ...extra });

const myCategories = (): CategoryRecord[] => [
  { id: 'cat_my_date', name: '데이트', createdAt: '2026-08-01T00:00:00' },
  { id: 'cat_my_pet', name: '반려동물', createdAt: '2026-08-01T00:00:00' },
];

function receipt(id: string): ReceiptRecord {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="320"><rect width="240" height="320" fill="#fffefc" stroke="#0f3e17"/>' +
    '<text x="20" y="40" font-size="18" fill="#0f3e17">RECEIPT</text><text x="20" y="80" font-size="14" fill="#222">Americano  5,500</text></svg>';
  return { id, blob: new Blob([svg], { type: 'image/svg+xml' }), mime: 'image/svg+xml', name: 'receipt.svg', size: svg.length, createdAt: '2026-09-16T09:00:00' };
}

export const financeFixtures = {
  /** 9월: 수입 3,500,000 · 예산 2,000,000 · 지출 1,240,000(62%) · 식비 520k 42% · 구독·고정비 220k · 교통 180k · 쇼핑 120k · 생활 200k. 9/16 3건(영수증 1건) */
  'finance-basic': (): Seed => ({
    transactions: [
      exp('다이소', 19000, 'cat_living', '2026-09-16', 'debit'),
      exp('점심 백반', 9500, 'cat_food', '2026-09-16', 'cash'),
      exp('스타벅스', 5500, 'cat_food', '2026-09-16', 'credit', { memo: '아침 커피', receiptId: 'fx-receipt-1' }),
      exp('택시', 18000, 'cat_transport', '2026-09-15', 'credit'),
      inc('9월 월급', 3200000, 'cat_salary', '2026-09-15', 'transfer'),
      exp('넷플릭스', 17000, 'cat_subscription', '2026-09-14', 'credit'),
      exp('마트 장보기', 150000, 'cat_food', '2026-09-12', 'credit'),
      exp('생활용품 대량 구매', 181000, 'cat_living', '2026-09-11', 'credit'),
      inc('용돈', 300000, 'cat_allowance', '2026-09-10', 'cash', { memo: '부모님 용돈' }),
      exp('운동화', 120000, 'cat_shopping', '2026-09-09', 'credit'),
      exp('팀 회식', 200000, 'cat_food', '2026-09-08', 'credit'),
      exp('기차표', 100000, 'cat_transport', '2026-09-07', 'credit'),
      exp('클라우드 연간 구독', 148000, 'cat_subscription', '2026-09-05', 'credit'),
      exp('저녁 외식', 155000, 'cat_food', '2026-09-03', 'credit'),
      exp('교통카드 충전', 62000, 'cat_transport', '2026-09-02', 'debit'),
      exp('통신비', 55000, 'cat_subscription', '2026-09-01', 'transfer'),
      // 이번 달 밖: 최근 30일(8/18~9/16)에는 포함, 이번 달 KPI에는 제외
      exp('8월 문구류', 7000, 'cat_shopping', '2026-08-20', 'cash'),
      exp('월말 점심', 8000, 'cat_food', '2026-08-31', 'credit'),
      exp('30일 밖 지출', 6000, 'cat_food', '2026-08-17', 'cash'),
      inc('8월 부수입', 100000, 'cat_side', '2026-08-31', 'transfer'),
    ],
    categories: myCategories(),
    budgets: [{ effectiveMonth: '2026-09', amount: 2000000 }],
    receipts: [receipt('fx-receipt-1')],
  }),
  /** 월별 예산 상태 경계(예산 2,000,000 = 2026-01~). setNow 로 월을 바꿔 확인:
   *  2025-12 예산 없음 · 2026-01 50% · 02 90% · 03 92% · 04 100% · 05 110% · 06 지출 0 · 07 ₩999,999,999 */
  'finance-budget-states': (): Seed => ({
    transactions: [
      exp('예산 없음 월 지출', 100000, 'cat_food', '2025-12-15', 'cash'),
      exp('50% 지출', 1000000, 'cat_shopping', '2026-01-31', 'credit'),
      inc('2월 수입', 500000, 'cat_salary', '2026-02-01', 'transfer'),
      exp('90% 지출', 1800000, 'cat_shopping', '2026-02-01', 'credit'),
      exp('92% 지출', 1840000, 'cat_shopping', '2026-03-15', 'credit'),
      exp('100% 지출', 2000000, 'cat_shopping', '2026-04-15', 'credit'),
      exp('110% 지출', 2200000, 'cat_shopping', '2026-05-15', 'credit'),
      exp('큰 금액 지출', 999999999, 'cat_shopping', '2026-07-31', 'credit'),
    ],
    budgets: [{ effectiveMonth: '2026-01', amount: 2000000 }],
  }),
  /** 예정·반복 결제. 기준 시각 = 2026-09-29. 도시락(매주 월, 9/28 지난 미기록) · 월세(10/01) · 넷플릭스(10/05) · 자동차 보험(2027.03.14).
   *  앞선 회차는 거래로 기록되어 있다(recurringRuleId · recurringOccurrence). */
  'finance-recurring': (): Seed => ({
    transactions: [
      exp('도시락 정기 배송', 45000, 'cat_food', '2026-09-07', 'debit', { recurringRuleId: 'rr-lunch', recurringOccurrence: '2026-09-07' }),
      exp('도시락 정기 배송', 45000, 'cat_food', '2026-09-14', 'debit', { recurringRuleId: 'rr-lunch', recurringOccurrence: '2026-09-14' }),
      exp('도시락 정기 배송', 45000, 'cat_food', '2026-09-21', 'debit', { recurringRuleId: 'rr-lunch', recurringOccurrence: '2026-09-21' }),
      exp('월세', 700000, 'cat_housing', '2026-09-01', 'transfer', { recurringRuleId: 'rr-rent', recurringOccurrence: '2026-09-01' }),
      exp('넷플릭스', 17000, 'cat_subscription', '2026-09-05', 'credit', { recurringRuleId: 'rr-netflix', recurringOccurrence: '2026-09-05' }),
    ],
    categories: myCategories(),
    recurringRules: [
      { id: 'rr-lunch', title: '도시락 정기 배송', amount: 45000, categoryId: 'cat_food', method: 'debit', freq: 'weekly', startDate: '2026-09-07', createdAt: '2026-09-01T09:00:00' },
      { id: 'rr-rent', title: '월세', amount: 700000, categoryId: 'cat_housing', method: 'transfer', freq: 'monthly', startDate: '2026-01-01', createdAt: '2026-09-01T09:00:00' },
      { id: 'rr-netflix', title: '넷플릭스', amount: 17000, categoryId: 'cat_subscription', method: 'credit', freq: 'monthly', startDate: '2026-08-05', createdAt: '2026-09-01T09:00:00' },
      { id: 'rr-car', title: '자동차 보험', amount: 820000, categoryId: 'cat_etc', method: 'credit', freq: 'yearly', startDate: '2025-03-14', createdAt: '2026-09-01T09:00:00' },
    ],
  }),
  /** 거래 없음 + 예산만 있음(KPI 0 · 모든 Empty) */
  'finance-empty': (): Seed => ({
    transactions: [],
    budgets: [{ effectiveMonth: '2026-09', amount: 2000000 }],
  }),
  /** 리포트(기준 2026-09-16): 2026-04~09 월별 수입/지출 = FIN3 R5 예시. 지출은 식비 60% · 주거 40% 로 나눈다. 9월 지출 1,240,000 */
  'finance-reports': (): Seed => {
    const income = [3200000, 3200000, 3500000, 3200000, 3400000, 3500000];
    const expense = [1900000, 2100000, 1700000, 2300000, 2000000, 1240000];
    const rows: TransactionRecord[] = [];
    income.forEach((v, i) => {
      const m = pad(4 + i);
      rows.push(inc(`${m}월 월급`, v, 'cat_salary', `2026-${m}-05`, 'transfer'));
      rows.push(exp(`${m}월 식비`, Math.round(expense[i] * 0.6), 'cat_food', `2026-${m}-10`, 'credit'));
      rows.push(exp(`${m}월 주거`, expense[i] - Math.round(expense[i] * 0.6), 'cat_housing', `2026-${m}-12`, 'transfer'));
    });
    return { transactions: rows, categories: myCategories(), budgets: [] };
  },
  /** 리포트 12개월 · 연도 걸침(기준 2026-02-10): 2025-03~2026-02. 2025-07 = 수입만(지출 0) · 2026-01 큰 값 */
  'finance-reports-12': (): Seed => {
    const rows: TransactionRecord[] = [];
    for (let i = 0; i < 12; i++) {
      const y = i < 10 ? 2025 : 2026;
      const mo = i < 10 ? i + 3 : i - 9;
      const m = `${y}-${pad(mo)}`;
      rows.push(inc('월급', 3000000, 'cat_salary', `${m}-05`, 'transfer'));
      if (m !== '2025-07') rows.push(exp('지출', m === '2026-01' ? 52000000 : 520000, 'cat_food', `${m}-10`, 'credit'));
    }
    return { transactions: rows, categories: myCategories(), budgets: [] };
  },
  /** 리포트 State D(기준 2026-09-16): 수입만 2건(2개월) · 지출 0 */
  'finance-reports-income-only': (): Seed => ({
    transactions: [inc('8월 부수입', 100000, 'cat_side', '2026-08-31', 'transfer'), inc('9월 월급', 3200000, 'cat_salary', '2026-09-15', 'transfer')],
    budgets: [],
  }),
  /** 대량: 2026-08-01~09-30 에 220건(수입 약 1/9) + 9/16 에 12건 + 긴 제목 + 내 카테고리 사용 */
  'finance-dense': (): Seed => {
    const cats = ['cat_food', 'cat_transport', 'cat_shopping', 'cat_living', 'cat_housing', 'cat_subscription', 'cat_health', 'cat_leisure', 'cat_my_date', 'cat_my_pet'];
    const incomeCats = ['cat_salary', 'cat_side', 'cat_allowance', 'cat_refund'];
    const methods: PayMethod[] = ['credit', 'debit', 'cash', 'transfer', 'etc'];
    const rows: TransactionRecord[] = [];
    for (let i = 0; i < 220; i++) {
      const d = new Date(2026, 7, 1 + Math.floor((i * 61) / 220));
      const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      const isInc = i % 9 === 8;
      const m = methods[i % 5];
      rows.push(
        isInc
          ? inc(`수입 ${i + 1}`, ((i * 37) % 50 + 1) * 10000, incomeCats[i % 4], date, m === 'credit' || m === 'debit' ? 'transfer' : m)
          : exp(`지출 ${i + 1}`, ((i * 7919) % 90 + 1) * 1000, cats[i % cats.length], date, m),
      );
    }
    for (let i = 0; i < 12; i++) rows.push(exp(`오늘 지출 ${i + 1}`, (i + 1) * 3000, cats[i % cats.length], '2026-09-16', methods[i % 5]));
    rows.push(exp('아주 긴 거래명은 한 줄에서 말줄임 처리되어야 합니다 아주 긴 거래명은 한 줄에서 말줄임 처리되어야 합니다', 12345, 'cat_food', '2026-09-16', 'credit'));
    rows.push(exp('큰 금액', 999999999, 'cat_shopping', '2026-09-30', 'credit'));
    return { transactions: rows, categories: myCategories(), budgets: [{ effectiveMonth: '2026-08', amount: 2000000 }] };
  },
};

export type FinanceFixtureName = keyof typeof financeFixtures;
