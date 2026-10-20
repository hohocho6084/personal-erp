import { afterEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from '../../src/app/router';
import { testHooks } from '../../src/platform/testHooks';

function setDesktop() {
  Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
  window.matchMedia = ((q: string) => ({
    matches: false, media: q, addEventListener: () => {}, removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  Element.prototype.scrollIntoView ??= () => {};
}

async function mount(url: string) {
  setDesktop();
  const router = createMemoryRouter(routes, { initialEntries: [url] });
  render(<RouterProvider router={router} />);
  return router;
}

afterEach(async () => {
  await testHooks.reset();
});

describe('Calendar month view', () => {
  it('header, no filter / view toggle, weekday order (AC01-02)', async () => {
    testHooks.setNow('2026-09-16T09:00');
    await mount('/calendar');
    expect(await screen.findByRole('button', { name: /2026년 9월/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '+ 일정' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /필터/ })).toBeNull();
    const heads = screen.getAllByRole('columnheader').map((h) => h.textContent);
    expect(heads).toEqual(['월', '화', '수', '목', '금', '토', '일']);
  });

  it('shows 3 previews and "+ 2개 더" for 5 events; count in footer (AC07, AC11)', async () => {
    testHooks.setNow('2026-09-16T09:00');
    await testHooks.seedFixture('calendar-dense');
    await mount('/calendar?month=2026-09');
    const cell = (await screen.findByRole('button', { name: /9월 16일 수요일, 일정 5건/ }, { timeout: 10000 })).closest('[role=gridcell]') as HTMLElement;
    await waitFor(() => expect(within(cell).getAllByText(/일정 [A-E]/)).toHaveLength(3), { timeout: 10000 });
    expect(within(cell).getByText('+ 2개 더')).toBeInTheDocument();
    expect(screen.getByTestId('month-count')).toHaveTextContent('9월 일정 9건');
  }, 20000);

  it('invalid month query falls back to the current month (AC24)', async () => {
    testHooks.setNow('2026-09-16T09:00');
    await mount('/calendar?month=2026-13');
    expect(await screen.findByRole('button', { name: /2026년 9월/ })).toBeInTheDocument();
  });

  it('empty state when no events (AC12), cell click goes to day view (AC09)', async () => {
    testHooks.setNow('2026-09-16T09:00');
    const router = await mount('/calendar');
    expect(await screen.findByText('아직 등록된 일정이 없습니다')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^9월 5일 토요일, 일정/ }));
    expect(router.state.location.pathname).toBe('/calendar/day/2026-09-05');
  });
});

describe('Calendar day view', () => {
  it('overlap 3 -> 2 columns + "+1" (AC20), empty gap text (AC21)', async () => {
    testHooks.setNow('2026-09-16T09:00');
    await testHooks.seedFixture('calendar-dense');
    await mount('/calendar/day/2026-09-17');
    await waitFor(() => expect(document.querySelectorAll('[data-event-card]')).toHaveLength(2));
    expect(document.querySelector('[data-more]')).toHaveTextContent('+1');
    expect(screen.getAllByText('비어 있음 — 클릭해 추가').length).toBeGreaterThan(0);
  });

  it('no events -> message and timeline kept (AC22); now-line only today (AC19)', async () => {
    testHooks.setNow('2026-09-16T09:30');
    await mount('/calendar/day/2026-09-16');
    expect(await screen.findByText('이 날에는 예정된 일정이 없습니다')).toBeInTheDocument();
    expect(screen.getByTestId('now-line')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-hour-label]')).toHaveLength(24);
  });

  it('invalid date falls back to today (AC24)', async () => {
    testHooks.setNow('2026-09-16T09:30');
    await mount('/calendar/day/abc');
    expect(await screen.findByRole('button', { name: /9월 16일 수요일/ })).toBeInTheDocument();
  });
});
