import type { TransactionRecord } from '../platform/storage/db';

/** 최근 입력 = 최근 지출 중 (거래명·카테고리·금액)이 다른 상위 n건. 최근 = 거래일 → 등록 시각 내림차순. */
export function recentExpenses(rows: TransactionRecord[], n = 2): TransactionRecord[] {
  const sorted = rows
    .filter((t) => t.type === 'expense')
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const seen = new Set<string>();
  const out: TransactionRecord[] = [];
  for (const t of sorted) {
    const key = `${t.title}\u0000${t.categoryId}\u0000${t.amount}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
    if (out.length === n) break;
  }
  return out;
}
