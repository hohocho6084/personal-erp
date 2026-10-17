import { describe, expect, it } from 'vitest';
import { recentExpenses } from '../../src/domain/quickAdd';
import type { TransactionRecord } from '../../src/platform/storage/db';

const t = (id: string, title: string, amount: number, date: string, o: Partial<TransactionRecord> = {}): TransactionRecord => ({
  id, type: 'expense', title, amount, categoryId: 'cat_food', date, method: 'cash', createdAt: `${date}T10:00:0${id}`, updatedAt: '', ...o,
});

describe('recentExpenses', () => {
  it('top 2 expenses, newest first, skips duplicates and income', () => {
    const rows = [
      t('1', '김밥천국', 12000, '2026-09-10'),
      t('2', '지하철', 2800, '2026-09-12', { categoryId: 'cat_transport' }),
      t('3', '김밥천국', 12000, '2026-09-13'),
      t('4', '월급', 3000000, '2026-09-14', { type: 'income' }),
      t('5', '커피', 4500, '2026-08-01'),
    ];
    expect(recentExpenses(rows).map((r) => r.id)).toEqual(['3', '2']);
  });
  it('empty and fewer than n', () => {
    expect(recentExpenses([])).toEqual([]);
    expect(recentExpenses([t('1', 'a', 1, '2026-09-01')])).toHaveLength(1);
  });
  it('differs by category or amount counts as distinct', () => {
    const rows = [t('1', 'a', 1, '2026-09-02'), t('2', 'a', 2, '2026-09-01')];
    expect(recentExpenses(rows)).toHaveLength(2);
  });
});
