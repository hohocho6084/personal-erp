import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { OverlayHost } from '../../src/platform/overlay/OverlayHost';
import { useOverlays } from '../../src/platform/overlay/store';
import { openTransactionForm } from '../../src/modules/finance';
import { db } from '../../src/platform/storage/db';
import { testHooks } from '../../src/platform/testHooks';

function setWidth(w: number) {
  Object.defineProperty(window, 'innerWidth', { value: w, configurable: true });
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
}

afterEach(async () => {
  act(() => useOverlays.getState().closeAll());
  await testHooks.reset();
});

function mount() {
  setWidth(1280);
  const router = createMemoryRouter([{ path: '/', element: <OverlayHost /> }]);
  render(<RouterProvider router={router} />);
}

const prefill = { title: '월세', amount: 700000, categoryId: 'cat_housing', method: 'transfer' as const, date: '2026-09-25' };

describe('openTransactionForm 계약 (AC13 AC14)', () => {
  it('Prefill 로 채워지고 lockType=expense 면 유형 전환이 고정된다', async () => {
    mount();
    act(() => void openTransactionForm({ mode: 'new', prefill, lockType: 'expense' }));
    await screen.findByTestId('transaction-form');
    expect(screen.getByLabelText(/거래명/)).toHaveValue('월세');
    expect(screen.getByLabelText(/금액/)).toHaveValue('700,000');
    expect(screen.getByLabelText(/카테고리/)).toHaveValue('cat_housing');
    expect(screen.getByLabelText(/날짜/)).toHaveValue('2026.09.25');
    expect(screen.getByLabelText(/결제수단/)).toHaveValue('transfer');
    await userEvent.click(screen.getByRole('radio', { name: '수입' }));
    expect(screen.getByRole('radio', { name: '지출' })).toBeChecked();
    expect(screen.queryByLabelText(/입금 방식/)).toBeNull();
  });

  it('수정 없이 닫으면 경고 없이 닫히고 onSaved 는 호출되지 않는다', async () => {
    mount();
    const onSaved = vi.fn();
    act(() => void openTransactionForm({ mode: 'new', prefill, lockType: 'expense', onSaved }));
    await screen.findByTestId('transaction-form');
    await userEvent.click(screen.getByRole('button', { name: '취소' }));
    expect(screen.queryByRole('dialog', { name: '거래 입력' })).toBeNull();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('하나라도 수정하면 경고 → 계속 수정은 유지, 나가기는 폐기(onSaved 없음)', async () => {
    mount();
    const onSaved = vi.fn();
    act(() => void openTransactionForm({ mode: 'new', prefill, onSaved }));
    await screen.findByTestId('transaction-form');
    await userEvent.type(screen.getByLabelText(/메모/), '추가');
    await userEvent.click(screen.getByRole('button', { name: '취소' }));
    expect(await screen.findByText('변경사항이 저장되지 않았습니다.')).toBeInTheDocument();
    expect(screen.getByText('수정한 내용을 저장하지 않고 나갈까요?')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '계속 수정' }));
    expect(screen.getByLabelText(/메모/)).toHaveValue('추가');
    await userEvent.click(screen.getByRole('button', { name: '취소' }));
    await userEvent.click(await screen.findByRole('button', { name: '저장하지 않고 나가기' }));
    expect(screen.queryByRole('dialog', { name: '거래 입력' })).toBeNull();
    expect(onSaved).not.toHaveBeenCalled();
    expect(await db.transactions.count()).toBe(0);
  });

  it('저장 성공 시에만 onSaved(transaction) 호출 · Toast 없음 · 경고 없이 닫힘', async () => {
    mount();
    const onSaved = vi.fn();
    act(() => void openTransactionForm({ mode: 'new', prefill, lockType: 'expense', onSaved }));
    await screen.findByTestId('transaction-form');
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(onSaved.mock.calls[0][0]).toMatchObject({ type: 'expense', title: '월세', amount: 700000, categoryId: 'cat_housing', method: 'transfer', date: '2026-09-25' });
    expect(await db.transactions.count()).toBe(1);
    expect(screen.queryByRole('dialog', { name: '거래 입력' })).toBeNull();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('필수값 누락 저장은 필드 아래 Inline 오류만 표시한다', async () => {
    mount();
    act(() => void openTransactionForm({ mode: 'new' }));
    await screen.findByTestId('transaction-form');
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(await screen.findByText('거래명을 입력해주세요.')).toBeInTheDocument();
    expect(screen.getByText('금액을 입력해주세요.')).toBeInTheDocument();
    expect(screen.getByText('카테고리를 선택해주세요.')).toBeInTheDocument();
    expect(screen.getByText('결제수단을 선택해주세요.')).toBeInTheDocument();
    expect(screen.getByLabelText(/거래명/)).toHaveAttribute('aria-describedby');
    expect(await db.transactions.count()).toBe(0);
  });
});
