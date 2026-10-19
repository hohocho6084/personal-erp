import type { MemoRecord, TransactionRecord } from '../platform/storage/db';
import { addMonths, monthOf } from './dates';

// Dashboard 고정 KPI 계산 (DEV-1-1 AC02 · AC04). 모두 순수 함수.

export interface TodoKpi {
  remaining: number;
  total: number;
  done: number;
}

/** 기한 오늘인 할 일 기준: 남음 = 미완료, 전체 = 기한 오늘 할 일, 완료 = 그중 완료 */
export function todoKpi(memos: MemoRecord[], today: string): TodoKpi {
  const due = memos.filter((m) => m.isTask && m.dueDate === today);
  const done = due.filter((m) => m.done).length;
  return { remaining: due.length - done, total: due.length, done };
}

export function monthExpense(txs: TransactionRecord[], month: string): number {
  return txs.filter((t) => t.type === 'expense' && monthOf(t.date) === month).reduce((s, t) => s + t.amount, 0);
}

export interface SpendKpi {
  current: number;
  /** 지난달 대비 증감 %(반올림 정수). 지난달 지출이 0이면 null(비교 줄 숨김) */
  changePct: number | null;
}

export function spendKpi(txs: TransactionRecord[], today: string): SpendKpi {
  const month = monthOf(today);
  const current = monthExpense(txs, month);
  const prev = monthExpense(txs, addMonths(month, -1));
  return { current, changePct: prev > 0 ? Math.round(((current - prev) / prev) * 100) : null };
}

export function formatChange(pct: number): string {
  return pct < 0 ? `−${Math.abs(pct)}%` : pct > 0 ? `+${pct}%` : '0%';
}
