import { describe, expect, it } from 'vitest';
import type { TransactionRecord } from '../../src/platform/storage/db';
import {
  applyQuery, DEFAULT_QUERY, emptyKind, filterTransactions, groupByDate, groupLabel, monthTotals, parseQuery, periodRange,
} from '../../src/modules/finance/list/filters';

const IDS = ['cat_food', 'cat_salary'];
const q = (s: string) => parseQuery(new URLSearchParams(s), IDS);
let n = 0;
const t = (p: Partial<TransactionRecord> & Pick<TransactionRecord, 'date'>): TransactionRecord => ({
  id: `t${++n}`, type: 'expense', title: '거래', amount: 1000, categoryId: 'cat_food', method: 'cash',
  createdAt: `${p.date}T10:00:${String(n).padStart(2, '0')}`, updatedAt: '', ...p,
});

describe('parseQuery / applyQuery (AC20 AC21 AC22)', () => {
  it('기본값과 왕복', () => {
    expect(q('')).toEqual(DEFAULT_QUERY);
    const sp = applyQuery(new URLSearchParams(), { type: 'income', category: 'cat_salary', q: '월급', period: '30d' });
    expect(sp.toString()).toBe('period=30d&type=income&category=cat_salary&q=%EC%9B%94%EA%B8%89');
    expect(parseQuery(sp, IDS)).toMatchObject({ period: '30d', type: 'income', category: 'cat_salary', q: '월급' });
    expect(applyQuery(sp, { type: 'all', q: '' }).has('type')).toBe(false);
  });
  it('from > to 는 거부하고 이번 달로 돌아간다', () => {
    expect(q('period=custom&from=2026-09-10&to=2026-09-01').period).toBe('month');
    expect(q('period=custom&from=2026-09-01').period).toBe('month');
    expect(q('period=custom&from=2026-09-01&to=2026-09-10')).toMatchObject({ period: 'custom', from: '2026-09-01', to: '2026-09-10' });
  });
  it('모르는 카테고리 · 유형에 맞지 않는 방식은 무시', () => {
    expect(q('category=nope').category).toBeNull();
    expect(q('type=income&method=credit').method).toBeNull();
    expect(q('type=expense&method=credit').method).toBe('credit');
    expect(q('period=bogus&type=bogus').type).toBe('all');
  });
});

describe('periodRange (AC07)', () => {
  it('이번 달 / 최근 30일 / 직접', () => {
    expect(periodRange(q(''), '2026-09-16')).toEqual(['2026-09-01', '2026-09-30']);
    expect(periodRange(q('period=30d'), '2026-09-16')).toEqual(['2026-08-18', '2026-09-16']);
    expect(periodRange(q(''), '2026-02-10')).toEqual(['2026-02-01', '2026-02-28']);
    expect(periodRange(q('period=custom&from=2026-01-01&to=2026-01-31'), '2026-09-16')).toEqual(['2026-01-01', '2026-01-31']);
  });
});

describe('filterTransactions / emptyKind (AC08 AC09 AC17)', () => {
  const all = [
    t({ date: '2026-09-16', title: '스타벅스', memo: '아침 커피' }),
    t({ date: '2026-09-15', type: 'income', title: '월급', categoryId: 'cat_salary', method: 'transfer' }),
    t({ date: '2026-08-31', title: '월말 점심' }),
  ];
  const today = '2026-09-16';
  it('기간 · AND 조건 · 제목/메모 검색', () => {
    expect(filterTransactions(all, q(''), today).rows).toHaveLength(2);
    expect(filterTransactions(all, q('period=30d'), today).rows).toHaveLength(3);
    expect(filterTransactions(all, q('type=income'), today).rows.map((r) => r.title)).toEqual(['월급']);
    expect(filterTransactions(all, q('q=커피'), today).rows.map((r) => r.title)).toEqual(['스타벅스']);
    expect(filterTransactions(all, q('type=expense&category=cat_salary'), today).rows).toHaveLength(0);
  });
  it('Empty 판단 순서: 기간 → Filter → Search → 동시', () => {
    const e = (s: string) => emptyKind(filterTransactions(all, q(s), today), q(s));
    expect(e('')).toBeNull();
    expect(e('period=custom&from=2026-01-01&to=2026-01-02&type=income&q=x')).toBe('period');
    expect(e('type=income&category=cat_food')).toBe('filter');
    expect(e('q=없는검색어')).toBe('search');
    expect(e('type=income&q=없는검색어')).toBe('both');
  });
});

describe('groupByDate / monthTotals (AC05 AC10 AC16)', () => {
  const rows = [
    t({ date: '2026-09-15', amount: 18000 }),
    t({ date: '2026-09-16', amount: 5500 }),
    t({ date: '2026-09-16', amount: 9500 }),
    t({ date: '2026-09-14', type: 'income', amount: 100 }),
  ];
  it('최신 날짜 순 · 지출 합계(수입 제외) · 0원 합계', () => {
    const g = groupByDate(rows);
    expect(g.map((x) => x.date)).toEqual(['2026-09-16', '2026-09-15', '2026-09-14']);
    expect(g.map((x) => x.spending)).toEqual([15000, 18000, 0]);
    expect(g[0].rows[0].amount).toBe(9500); // 같은 날은 최근 입력 순
  });
  it('날짜 라벨', () => {
    expect(groupLabel('2026-09-16', '2026-09-16')).toBe('9월 16일 · 오늘');
    expect(groupLabel('2026-09-15', '2026-09-16')).toBe('9월 15일 · 어제');
    expect(groupLabel('2026-09-14', '2026-09-16')).toBe('9월 14일');
  });
  it('당월 합계 · 분모 = 전체 지출', () => {
    const all = [...rows, t({ date: '2026-08-31', amount: 99999 }), t({ date: '2026-09-02', categoryId: 'cat_salary', amount: 3000 })];
    const m = monthTotals(all, '2026-09');
    expect(m.income).toBe(100);
    expect(m.expense).toBe(36000);
    expect(m.categories[0]).toMatchObject({ id: 'cat_food', amount: 33000, pct: 92 });
    expect(m.categories.map((c) => c.id)).toEqual(['cat_food', 'cat_salary']);
    expect(monthTotals([], '2026-09')).toEqual({ income: 0, expense: 0, categories: [] });
  });
});
