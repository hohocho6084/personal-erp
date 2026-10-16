import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OverlayHost, openConfirm } from '../../src/platform/overlay/OverlayHost';
import { openOverlay, useOverlays } from '../../src/platform/overlay/store';
import { DensityRow, EmptyState, InlineError, Skeleton } from '../../src/ui/StatePrimitives';
import { Dropdown } from '../../src/ui/Dropdown';
import { ToastHost } from '../../src/ui/ToastHost';
import { pushUndo } from '../../src/platform/undo';
import { useToast } from '../../src/platform/toast';

function setWidth(w: number) {
  Object.defineProperty(window, 'innerWidth', { value: w, configurable: true });
  window.matchMedia = ((q: string) => ({
    matches: false,
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  act(() => useOverlays.getState().closeAll());
  useToast.getState().dismiss();
});

function Harness() {
  return (
    <>
      <button>opener</button>
      <input aria-label="behind" />
      <OverlayHost />
      <ToastHost />
    </>
  );
}

describe('Modal (AC11)', () => {
  it('ESC closes and focus returns to opener; Tab is trapped', async () => {
    setWidth(1280);
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByText('opener');
    opener.focus();
    act(() => {
      openOverlay({ kind: 'modal', title: '모달', render: () => <button>inner</button> });
    });
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    for (let i = 0; i < 5; i++) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    await vi.waitFor(() => expect(opener).toHaveFocus());
  });
  it('backdrop click closes', async () => {
    setWidth(1280);
    const user = userEvent.setup();
    render(<Harness />);
    act(() => {
      openOverlay({ kind: 'modal', title: '모달', render: () => <p>x</p> });
    });
    await user.click(screen.getByTestId('backdrop'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Drawer non-modal (AC12)', () => {
  it('no backdrop, background stays interactive, ESC closes', async () => {
    setWidth(1280);
    const user = userEvent.setup();
    render(<Harness />);
    act(() => {
      openOverlay({ kind: 'drawer', title: '드로어', render: () => <p>x</p> });
    });
    const d = screen.getByRole('dialog');
    expect(d).toHaveAttribute('aria-modal', 'false');
    expect(screen.queryByTestId('backdrop')).toBeNull();
    expect(d.style.width).toBe('min(var(--drawer-w), 80vw)');
    await user.type(screen.getByLabelText('behind'), 'ok');
    expect(screen.getByLabelText('behind')).toHaveValue('ok');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Sheet + ConfirmDialog nesting (AC13)', () => {
  it('sheet below is dimmed/inert, focus on dialog, context kept after cancel', async () => {
    setWidth(390);
    const user = userEvent.setup();
    render(<Harness />);
    act(() => {
      openOverlay({ kind: 'sheet', title: '시트', render: () => <button>in-sheet</button> });
    });
    act(() => {
      openConfirm({ title: '삭제할까요?', message: 'm', onConfirm: () => {} });
    });
    const sheetLayer = document.querySelector('[data-overlay="sheet"]')!;
    expect(sheetLayer).toHaveAttribute('data-dimmed');
    expect(sheetLayer).toHaveAttribute('inert');
    const alert = screen.getByRole('alertdialog');
    expect(alert.contains(document.activeElement)).toBe(true);
    await user.click(screen.getByText('취소'));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByText('in-sheet')).toBeInTheDocument();
    expect(document.querySelector('[data-overlay="sheet"]')).not.toHaveAttribute('inert');
    // Sheet ESC
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Toast host (AC14)', () => {
  it('shows one toast, replaced by next; undo button visible', () => {
    render(<Harness />);
    act(() => pushUndo({ message: '첫째 삭제', restore: vi.fn() }));
    expect(screen.getByText('되돌리기')).toBeInTheDocument();
    act(() => pushUndo({ message: '둘째 삭제', restore: vi.fn() }));
    expect(screen.getAllByTestId('toast')).toHaveLength(1);
    expect(screen.getByText('둘째 삭제')).toBeInTheDocument();
  });
});

describe('State primitives (AC15, AC22)', () => {
  it('DensityRow uses density tokens', () => {
    render(<DensityRow>a</DensityRow>);
    const row = screen.getByTestId('density-row');
    expect(row.style.minHeight).toBe('var(--row-min-h)');
    expect(row.style.paddingBlock).toBe('var(--row-pad-y)');
    expect(row.className).not.toMatch(/justify-between|grow/);
  });
  it('Skeleton / EmptyState / InlineError contracts', () => {
    render(
      <>
        <Skeleton />
        <EmptyState message="없음" cta={<button>추가</button>} />
        <InlineError message="실패" retry={<button>다시 시도</button>} />
      </>,
    );
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('없음')).toBeInTheDocument();
    expect(screen.getByText('추가')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('실패');
    expect(screen.getByText('다시 시도')).toBeInTheDocument();
  });
});

describe('Dropdown', () => {
  it('arrow keys move and ESC closes', async () => {
    const user = userEvent.setup();
    const pick = vi.fn();
    render(
      <Dropdown
        label="빠른 등록"
        trigger="+"
        items={[
          { key: 'a', label: 'A', onSelect: pick },
          { key: 'b', label: 'B', onSelect: pick },
        ]}
      />,
    );
    await user.click(screen.getByRole('button', { name: '빠른 등록' }));
    expect(screen.getByText('A')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByText('B')).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
