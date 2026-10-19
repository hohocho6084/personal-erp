import type { TransactionRecord } from '../platform/storage/db';
import { addMonths, daysInMonth, monthOf } from './dates';

// Dashboard 가계부 위젯 순수 계산 (DEV-1-1-W). NaN · 음수가 나오지 않게 모든 분모를 보호한다.

export interface CategorySpendRow {
  id: string;
  amount: number;
  /** 이번 달 전체 지출 대비 비중(반올림 정수) */
  pct: number;
  /** 전월 같은 카테고리 지출 */
  prev: number;
  /** 전월 대비 증감 %(반올림). 전월 0이면 null */
  changePct: number | null;
  /** 전월보다 늘었는가(강조색 기준). 전월 0에서 생긴 지출도 증가로 본다 */
  increased: boolean;
}

export interface CategorySpend {
  total: number;
  prevTotal: number;
  /** 금액 큰 순 */
  rows: CategorySpendRow[];
}

const sumBy = (txs: TransactionRecord[], month: string): Map<string, number> => {
  const m = new Map<string, number>();
  for (const t of txs) if (t.type === 'expense' && monthOf(t.date) === month) m.set(t.categoryId, (m.get(t.categoryId) ?? 0) + t.amount);
  return m;
};

export function categorySpend(txs: TransactionRecord[], today: string): CategorySpend {
  const month = monthOf(today);
  const cur = sumBy(txs, month);
  const prev = sumBy(txs, addMonths(month, -1));
  const total = [...cur.values()].reduce((s, v) => s + v, 0);
  const prevTotal = [...prev.values()].reduce((s, v) => s + v, 0);
  const rows = [...cur]
    .map(([id, amount]) => {
      const p = prev.get(id) ?? 0;
      return {
        id,
        amount,
        pct: total > 0 ? Math.round((amount / total) * 100) : 0,
        prev: p,
        changePct: p > 0 ? Math.round(((amount - p) / p) * 100) : null,
        increased: amount > p,
      };
    })
    .sort((a, b) => b.amount - a.amount || a.id.localeCompare(b.id));
  return { total, prevTotal, rows };
}

/** Large 코멘트 대상: 상위 rows 중 전월 대비 증가율이 가장 큰 항목(전월 0원 제외). 없으면 null */
export function biggestIncrease(rows: CategorySpendRow[]): CategorySpendRow | null {
  let best: CategorySpendRow | null = null;
  for (const r of rows) if (r.changePct !== null && r.changePct > 0 && (!best || r.changePct > best.changePct!)) best = r;
  return best;
}

/** TD-A12: 남은 일수 = 말일 − 오늘 + 1(오늘 포함). 하루 사용 가능액 = floor(max(남은 예산, 0) ÷ 남은 일수) */
export function dailyAllowance(remaining: number, today: string): { days: number; perDay: number } {
  const [y, m, d] = today.split('-').map(Number);
  const days = Math.max(1, daysInMonth(y, m) - d + 1);
  return { days, perDay: Math.floor(Math.max(remaining, 0) / days) };
}
