import { afterEach, describe, expect, it } from 'vitest';
import { db } from '../../src/platform/storage/db';
import { fault } from '../../src/platform/storage/faultInjection';
import { transactionsRepo } from '../../src/platform/storage/repositories/transactions';
import { testHooks } from '../../src/platform/testHooks';
import {
  amountValue, formatAmountInput, formatDateInput, initialValues, isDirty, parseDotted, switchType, toRecord, validate,
  type TxFormValues,
} from '../../src/modules/finance/forms/txFormModel';

afterEach(() => testHooks.reset());

const base = (over: Partial<TxFormValues> = {}): TxFormValues => ({
  type: 'expense', title: '스타벅스', amount: '5,500', categoryId: 'cat_food', date: '2026.09.16', method: 'credit', memo: '', receipt: { kind: 'none' }, ...over,
});

describe('금액 입력 (AC03 AC17)', () => {
  it('숫자만 남기고 천 단위 구분', () => {
    expect(formatAmountInput('5500')).toBe('5,500');
    expect(formatAmountInput('3200000')).toBe('3,200,000');
    expect(formatAmountInput('-5,5a00±')).toBe('5,500');
    expect(formatAmountInput('1,234원')).toBe('1,234');
    expect(formatAmountInput('₩00012')).toBe('12');
    expect(formatAmountInput('')).toBe('');
    expect(formatAmountInput('0')).toBe('0');
  });
  it('값 변환: 미입력 = null, 큰 수는 그대로', () => {
    expect(amountValue('')).toBeNull();
    expect(amountValue('999,999,999')).toBe(999999999);
    expect(amountValue('99999999999999999999')).toBeGreaterThan(Number.MAX_SAFE_INTEGER);
  });
});

describe('날짜 입력 (AC06)', () => {
  it('YYYY.MM.DD 자동 구분 · 유효성', () => {
    expect(formatDateInput('20260923')).toBe('2026.09.23');
    expect(formatDateInput('2026-09')).toBe('2026.09');
    expect(parseDotted('2026.09.23')).toBe('2026-09-23');
    expect(parseDotted('2026.02.30')).toBeNull();
    expect(parseDotted('2026.9.3')).toBeNull();
  });
});

describe('검증 (AC03 AC04 AC17)', () => {
  it('필수값 누락 문구', () => {
    const e = validate(base({ title: '   ', amount: '', categoryId: '', method: '' }));
    expect(e).toEqual({
      title: '거래명을 입력해주세요.', amount: '금액을 입력해주세요.', category: '카테고리를 선택해주세요.', method: '결제수단을 선택해주세요.',
    });
    expect(validate(base({ type: 'income', method: '' })).method).toBe('입금 방식을 선택해주세요.');
  });
  it('0 · 안전 정수 초과는 거부, 1 · 999,999,999 는 통과', () => {
    expect(validate(base({ amount: '0' })).amount).toBe('0보다 큰 금액을 입력해주세요.');
    expect(validate(base({ amount: '99999999999999999999' })).amount).toBe('0보다 큰 금액을 입력해주세요.');
    expect(validate(base({ amount: '1' })).amount).toBeUndefined();
    expect(validate(base({ amount: '999,999,999' })).amount).toBeUndefined();
  });
});

describe('유형 전환 (AC02)', () => {
  it('방식만 초기화, 나머지 유지', () => {
    const r = switchType(base({ memo: 'm' }), 'income');
    expect(r).toMatchObject({ type: 'income', method: '', title: '스타벅스', amount: '5,500', categoryId: 'cat_food', date: '2026.09.16', memo: 'm' });
  });
});

describe('Dirty (AC11 AC13)', () => {
  it('Prefill 상태가 기준, 수정하면 Dirty, 되돌리면 아님', () => {
    const init = initialValues({ today: '2026-09-23', prefill: { title: '월세', amount: 700000, categoryId: 'cat_housing', method: 'transfer', date: '2026-09-25' }, lockType: 'expense' });
    expect(init).toMatchObject({ type: 'expense', title: '월세', amount: '700,000', categoryId: 'cat_housing', method: 'transfer', date: '2026.09.25' });
    expect(isDirty(init, { ...init })).toBe(false);
    expect(isDirty(init, { ...init, memo: 'x' })).toBe(true);
    expect(isDirty(init, { ...init, title: '월세 ' })).toBe(true);
  });
  it('영수증 제거 · 교체도 변경', () => {
    const init = base({ receipt: { kind: 'existing', id: 'r1' } });
    expect(isDirty(init, { ...init })).toBe(false);
    expect(isDirty(init, { ...init, receipt: { kind: 'none' } })).toBe(true);
    expect(isDirty(init, { ...init, receipt: { kind: 'new', file: new File(['x'], 'a.png', { type: 'image/png' }) } })).toBe(true);
  });
  it('Prefill 의 방식이 유형에 맞지 않으면 미선택', () => {
    expect(initialValues({ today: '2026-09-23', prefill: { type: 'income', method: 'credit' } }).method).toBe('');
  });
});

describe('toRecord (AC17)', () => {
  it('Trim · 정수 · 수정은 id/createdAt 유지', () => {
    const r = toRecord(base({ title: '  커피  ', amount: '1,234', memo: '  ' }), { id: 'n', stamp: 'S' });
    expect(r).toMatchObject({ id: 'n', title: '커피', amount: 1234, date: '2026-09-16', memo: undefined, createdAt: 'S', updatedAt: 'S' });
    const e = toRecord(base(), { id: 'a', stamp: 'T', base: { ...r, id: 'a', createdAt: 'C', recurringRuleId: 'rr' } });
    expect(e).toMatchObject({ id: 'a', createdAt: 'C', updatedAt: 'T', recurringRuleId: 'rr' });
  });
});

describe('transactionsRepo.save (AC07 AC10 AC16)', () => {
  const rec = toRecord(base(), { id: 't1', stamp: 'S' });
  it('영수증 포함 생성 → 교체 시 이전 영수증 삭제 → 제거', async () => {
    const f1 = new File(['aaa'], 'a.png', { type: 'image/png' });
    const s1 = await transactionsRepo.save({ tx: rec, newReceipt: f1 });
    expect(s1.receiptId).toBeTruthy();
    expect(await db.receipts.count()).toBe(1);
    expect((await db.receipts.get(s1.receiptId!))?.name).toBe('a.png');
    const f2 = new File(['bb'], 'b.png', { type: 'image/png' });
    const s2 = await transactionsRepo.save({ tx: s1, newReceipt: f2, dropReceiptId: s1.receiptId });
    expect(s2.receiptId).not.toBe(s1.receiptId);
    expect(await db.receipts.count()).toBe(1);
    const s3 = await transactionsRepo.save({ tx: { ...s2, receiptId: undefined }, dropReceiptId: s2.receiptId });
    expect(s3.receiptId).toBeUndefined();
    expect(await db.receipts.count()).toBe(0);
    expect(await db.transactions.count()).toBe(1);
  });
  it('쓰기 실패 시 아무것도 저장하지 않는다 (AC08)', async () => {
    fault.set({ target: 'transactions.write', mode: 'fail' });
    await expect(transactionsRepo.save({ tx: rec, newReceipt: new File(['x'], 'a.png', { type: 'image/png' }) })).rejects.toBeTruthy();
    expect(await db.transactions.count()).toBe(0);
    expect(await db.receipts.count()).toBe(0);
  });
});
