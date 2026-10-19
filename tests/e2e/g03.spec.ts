import { expect, test, type Page } from '@playwright/test';

// @G-03 알림 패널 (3 Viewport). 기준 시각 2026-09-16 (수) 10:50.
// Seed: 10분 뒤 일정 / 3일 뒤 결제 / 예산 95% / 어제 종료 일정
const SEED = {
  events: [
    { id: 'n-hosp', title: '병원 예약', date: '2026-09-16', allDay: false, startTime: '11:00', endTime: '12:00', exdates: [], createdAt: 't', updatedAt: 't' },
    { id: 'n-study', title: '스터디 모임', date: '2026-09-15', allDay: false, startTime: '15:00', endTime: '16:00', exdates: [], createdAt: 't', updatedAt: 't' },
  ],
  recurringRules: [{ id: 'n-card', title: '카드 대금', amount: 560320, categoryId: 'cat_living', method: 'credit', freq: 'monthly', startDate: '2026-09-19', createdAt: '2026-08-01T00:00:00' }],
  budgets: [{ effectiveMonth: '2026-09', amount: 100000 }],
  transactions: [{ id: 'n-t1', type: 'expense', title: '장보기', amount: 95000, categoryId: 'cat_food', date: '2026-09-10', method: 'cash', createdAt: 't', updatedAt: 't' }],
};

async function go(page: Page, u: string) {
  await page.evaluate((x) => {
    history.pushState({}, '', x);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, u);
}
async function open(page: Page, seed: Record<string, unknown[]> | null = SEED, now = '2026-09-16T10:50', url = '/finance') {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(async ([s, n]) => {
    await window.__myerp.reset();
    window.__myerp.setNow(n as string);
    if (s) await window.__myerp.seed(s as never);
  }, [seed, now] as const);
  const before = await page.title();
  await go(page, url);
  await page.waitForFunction((t) => document.title !== t, before);
}
const bell = (page: Page) => page.getByRole('banner').getByRole('button', { name: /^알림/ });
const panel = (page: Page) => page.getByRole('dialog', { name: '알림' });
const items = (page: Page) => panel(page).getByTestId('notification-item');
const badge = (page: Page) => page.getByTestId('notification-badge');

test.describe('@G-03 notifications', () => {
  test('badge, panel, order, relative time (AC01 AC09 AC11)', async ({ page }) => {
    await open(page);
    await expect(badge(page)).toHaveText('4');
    await expect(bell(page)).toHaveAttribute('aria-label', /안 읽은 알림 4건/);
    await bell(page).click();
    await expect(panel(page)).toBeVisible();
    await expect(panel(page).getByRole('heading', { name: '알림' })).toBeVisible();
    await expect(panel(page).getByRole('button', { name: '모두 읽음' })).toBeVisible();
    await expect(items(page)).toHaveCount(4);
    await expect(items(page).nth(0)).toContainText('10분 뒤 · 병원 예약');
    await expect(items(page).nth(0)).toContainText('11:00');
    await expect(items(page).nth(1)).toContainText('3일 뒤 · 카드 대금 ₩560,320');
    await expect(items(page).nth(2)).toContainText('예산 95% 사용');
    await expect(items(page).nth(2)).toContainText('남은 기간 14일');
    await expect(items(page).nth(3)).toContainText('어제 · 스터디 모임 종료');
  });

  test('mark all read persists after reload (AC02)', async ({ page }) => {
    await open(page);
    await bell(page).click();
    await panel(page).getByRole('button', { name: '모두 읽음' }).click();
    await expect(badge(page)).toHaveCount(0);
    await expect(items(page)).toHaveCount(4);
    await expect(items(page).first()).toHaveAttribute('data-unread', 'false');
    await page.reload();
    await page.waitForFunction(() => '__myerp' in window);
    await page.evaluate(() => window.__myerp.setNow('2026-09-16T10:50'));
    await expect(bell(page)).toHaveAttribute('aria-label', '알림');
    await expect(badge(page)).toHaveCount(0);
  });

  test('event row opens 2-4 detail and returns to the page (AC03)', async ({ page }) => {
    await open(page);
    await bell(page).click();
    await items(page).first().getByRole('button').first().click();
    const d = page.getByRole('dialog', { name: '일정 상세' });
    await expect(d).toBeVisible();
    await expect(d).toContainText('병원 예약');
    await expect(panel(page)).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(d).toHaveCount(0);
    await expect(page).toHaveURL(/\/finance$/);
    await expect(page.getByTestId('finance-list')).toBeVisible();
  });

  test('budget row goes to /finance/budget (AC06)', async ({ page }) => {
    await open(page);
    await bell(page).click();
    await items(page).nth(2).getByRole('button').first().click();
    await expect(page).toHaveURL(/\/finance\/budget$/);
    await expect(page.getByTestId('budget-page')).toBeVisible();
  });

  test('record as expense: prefill, cancel keeps, save removes (AC04)', async ({ page }) => {
    await open(page);
    const count = () => page.evaluate(async () => (await window.__myerp.dump('transactions')).length);
    const before = await count();
    await bell(page).click();
    await items(page).nth(1).getByRole('button', { name: '카드 대금 지출로 기록' }).click();
    const f = page.getByRole('dialog', { name: '거래 입력' });
    await expect(f).toBeVisible();
    await expect(f.getByRole('radio', { name: '지출' })).toHaveAttribute('aria-checked', 'true');
    await expect(f.getByLabel(/거래명/)).toHaveValue('카드 대금');
    await expect(f.getByLabel(/금액/)).toHaveValue('560,320');
    await expect(f.getByLabel(/카테고리/)).toHaveValue('cat_living');
    await expect(f.getByLabel(/결제수단/)).toHaveValue('credit');
    await expect(f.getByLabel(/날짜/)).toHaveValue('2026.09.19');
    await expect(f.getByLabel(/메모/)).toHaveValue('');
    await f.getByRole('button', { name: '취소' }).click();
    await expect(f).toHaveCount(0);
    await expect(badge(page)).toHaveText('4'); // 취소하면 알림 상태 그대로(읽음 처리 안 됨)
    await bell(page).click();
    await expect(items(page).filter({ hasText: '카드 대금' })).toHaveAttribute('data-unread', 'true');
    await page.keyboard.press('Escape');
    await bell(page).click();
    await items(page).nth(1).getByRole('button', { name: '카드 대금 지출로 기록' }).click();
    await f.getByRole('button', { name: '저장' }).click();
    await expect(f).toHaveCount(0);
    expect(await count()).toBe(before + 1);
    await bell(page).click();
    await expect(items(page).filter({ hasText: '카드 대금' })).toHaveCount(0);
    await expect(items(page)).toHaveCount(3);
  });

  test('later hides the payment until 08:00 on the due date (AC05)', async ({ page }) => {
    await open(page);
    await bell(page).click();
    await items(page).nth(1).getByRole('button', { name: '카드 대금 나중에' }).click();
    await expect(items(page).filter({ hasText: '카드 대금' })).toHaveCount(0);
    await expect(badge(page)).toHaveText('3');
    await page.keyboard.press('Escape'); // 나중에 후에도 Focus 가 Panel 안에 있어 ESC 로 닫힌다
    await expect(panel(page)).toHaveCount(0);
    await bell(page).click();
    for (const [t, shown] of [['2026-09-18T20:00', false], ['2026-09-19T07:59', false], ['2026-09-19T08:00', true]] as const) {
      await page.evaluate((x) => window.__myerp.setNow(x), t);
      await page.keyboard.press('Escape');
      await bell(page).click();
      await expect(items(page).filter({ hasText: '카드 대금' })).toHaveCount(shown ? 1 : 0);
      if (shown) await expect(items(page).filter({ hasText: '카드 대금' })).toContainText('오늘 · 카드 대금');
      await page.keyboard.press('Escape');
    }
    // 새로고침 후에도 Snooze 유지
    await page.evaluate(() => window.__myerp.setNow('2026-09-17T10:00'));
    await page.reload();
    await page.waitForFunction(() => '__myerp' in window);
    await page.evaluate(() => window.__myerp.setNow('2026-09-17T10:00'));
    await bell(page).click();
    await expect(items(page).filter({ hasText: '카드 대금' })).toHaveCount(0);
  });

  test('empty state (AC08)', async ({ page }) => {
    await open(page, null);
    await expect(badge(page)).toHaveCount(0);
    await bell(page).click();
    await expect(panel(page)).toContainText('알림 없음');
    await expect(items(page)).toHaveCount(0);
  });

  test('deleting an event removes its notification (AC07)', async ({ page }) => {
    await open(page);
    await expect(badge(page)).toHaveText('4');
    await bell(page).click();
    await items(page).first().getByRole('button').first().click();
    const d = page.getByRole('dialog', { name: '일정 상세' });
    await d.getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await expect(d).toHaveCount(0);
    await expect(badge(page)).toHaveText('3');
    await bell(page).click();
    await expect(items(page).filter({ hasText: '병원 예약' })).toHaveCount(0);
  });

  test('a11y: focus moves in, ESC returns to bell, mobile sheet (AC10 AC11)', async ({ page }) => {
    await open(page);
    const mobile = (page.viewportSize()?.width ?? 0) <= 767;
    await bell(page).click();
    await expect(panel(page)).toBeVisible();
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))).toBe(true);
    if (mobile) {
      const bb = (await bell(page).boundingBox())!;
      expect(Math.min(bb.width, bb.height)).toBeGreaterThanOrEqual(44);
      const cb = (await panel(page).getByRole('button', { name: '닫기' }).boundingBox())!;
      expect(Math.min(cb.width, cb.height)).toBeGreaterThanOrEqual(44);
      await expect(page.getByTestId('backdrop')).toHaveCount(1);
      await expect(page.getByRole('banner')).toContainText('🔔');
    }
    await page.keyboard.press('Escape');
    await expect(panel(page)).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('aria-label'))).toMatch(/^알림/);
    if (mobile) {
      await bell(page).click();
      await page.getByTestId('backdrop').click({ position: { x: 5, y: 5 } });
      await expect(panel(page)).toHaveCount(0);
      await bell(page).click();
      await panel(page).getByRole('button', { name: '닫기' }).click();
      await expect(panel(page)).toHaveCount(0);
      await bell(page).click();
      await panel(page).getByRole('button', { name: '모두 읽음' }).click();
      await expect(badge(page)).toHaveCount(0);
    } else {
      await bell(page).click();
      await page.mouse.click(5, 400);
      await expect(panel(page)).toHaveCount(0);
    }
  });
});
