import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// @4-4 리포트 (3 Viewport)
type Fx = 'finance-reports' | 'finance-reports-12' | 'finance-reports-income-only' | 'finance-empty' | 'finance-basic';

async function open(page: Page, fx: Fx = 'finance-reports', now = '2026-09-16T09:30', url = '/finance/reports') {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(
    async ([n, f]) => {
      await window.__myerp.reset();
      window.__myerp.setNow(n as string);
      await window.__myerp.seedFixture(f as never);
    },
    [now, fx] as const,
  );
  await page.evaluate((u) => {
    history.pushState({}, '', u);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, url);
}
const info = (i: { project: { name: string } }) => i.project.name;
const rp = (page: Page) => page.getByTestId('reports-page');

test.describe('@4-4 reports', () => {
  test('layout (AC01)', async ({ page }) => {
    await open(page);
    const p = rp(page);
    await expect(p.getByRole('link', { name: '‹ 가계부' })).toBeVisible();
    await expect(p.getByRole('heading', { name: '리포트', level: 1 })).toBeVisible();
    await expect(p.getByText('월별 수입 · 지출 흐름과 카테고리별 지출 비중')).toBeVisible();
    await expect(p.getByRole('button', { name: '월별 추이' })).toHaveAttribute('aria-pressed', 'true');
    await expect(p.getByRole('button', { name: '최근 6개월' })).toHaveAttribute('aria-pressed', 'true');
    await expect(p.getByTestId('report-period')).toHaveText('2026.04 ~ 2026.09 · 이번 달 포함');
    await p.getByRole('button', { name: '최근 12개월' }).click();
    await expect(p.getByTestId('report-period')).toHaveText('2025.10 ~ 2026.09 · 이번 달 포함');
    await p.getByRole('button', { name: '카테고리별' }).click();
    await expect(p.getByTestId('report-period')).toHaveText('2025.10 ~ 2026.09 · 이번 달 포함');
    await expect(p.getByRole('button', { name: '최근 12개월' })).toHaveAttribute('aria-pressed', 'true');
    await expect(p.getByText(/직접|날짜 지정/)).toHaveCount(0);
  });

  test('trend chart + values (AC02 AC09)', async ({ page }, testInfo) => {
    await open(page);
    const p = rp(page);
    await expect(page.getByTestId('trend-chart')).toBeVisible();
    await expect(page.locator('[data-bar="income"]')).toHaveCount(6);
    await expect(page.locator('[data-bar="expense"]')).toHaveCount(6);
    await expect(page.locator('[data-current="true"]')).toHaveCount(1);
    await expect(p.getByText('수입 (채움)')).toBeVisible();
    await expect(p.getByText('지출 (빗금)')).toBeVisible();
    await expect(p.getByText('* 9월 = 진행 중')).toBeVisible();
    if (info(testInfo) === 'mobile') {
      const first = page.getByTestId('trend-list').locator('li').first();
      await expect(first).toHaveAttribute('data-month', '2026-09');
      await expect(first).toContainText('09월*');
      await expect(first).toContainText('+3.5M');
      await expect(first).toContainText('-1.24M');
    } else {
      await expect(page.locator('[data-row="income"]')).toContainText('3.2M');
      await expect(page.locator('[data-row="expense"]')).toContainText('1.24M');
      await expect(page.locator('th[data-month="2026-09"]')).toHaveText('09월*');
    }
    await expect(p.getByText(/AI|추천|예측/)).toHaveCount(0);
  });

  test('empty states (AC03)', async ({ page }) => {
    await open(page, 'finance-empty');
    await expect(rp(page).getByText('선택한 기간에 거래가 없습니다.')).toBeVisible();
    await expect(rp(page).getByText('최근 6개월 / 최근 12개월 중 다른 기간을 선택해 보세요.')).toBeVisible();
    await expect(rp(page).getByRole('heading', { name: '리포트' })).toBeVisible();
    await open(page, 'finance-reports-income-only', '2026-09-16T09:30', '/finance/reports?view=category');
    await expect(rp(page).getByText('선택한 기간에 지출 내역이 없습니다.')).toBeVisible();
    await expect(rp(page).getByText('지출을 기록하면 카테고리별 비중을 확인할 수 있습니다.')).toBeVisible();
    // 1개월만: 데이터 부족
    await open(page, 'finance-reports', '2026-09-16T09:30');
    await page.evaluate(async () => {
      await window.__myerp.reset();
      await window.__myerp.seed({ transactions: [{ id: 'one', type: 'income', title: 'x', amount: 1000, categoryId: 'cat_salary', date: '2026-09-02', method: 'transfer', createdAt: '2026-09-02T09:00:00', updatedAt: '2026-09-02T09:00:00' }] } as never);
    });
    await expect(rp(page).getByText('추이를 표시할 데이터가 부족합니다.')).toBeVisible();
    await expect(rp(page).getByText('거래가 쌓이면 월별 흐름을 확인할 수 있습니다.')).toBeVisible();
  });

  test('loading skeleton (AC04)', async ({ page }) => {
    await open(page);
    await page.evaluate(() => window.__myerp.fault.set({ target: 'transactions.read', mode: 'delay', ms: 1500 }));
    await page.evaluate(() => {
      history.pushState({}, '', '/finance');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await page.evaluate(() => {
      history.pushState({}, '', '/finance/reports');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByTestId('reports-skeleton')).toBeVisible();
    await expect(rp(page).getByRole('heading', { name: '리포트' })).toBeVisible();
    await expect(rp(page).getByRole('button', { name: '카테고리별' })).toBeVisible();
    await expect(page.getByTestId('trend-chart')).toBeVisible({ timeout: 8000 });
  });

  test('category view + nav (AC05 AC06)', async ({ page }) => {
    await open(page, 'finance-reports', '2026-09-16T09:30', '/finance/reports?view=category');
    const p = rp(page);
    // 식비 = 60% of 11,240,000 = 6,744,000 · 주거 4,496,000 · 합 11,240,000
    await expect(p.getByTestId('total-expense')).toHaveText('₩11,240,000');
    const rows = p.getByTestId('category-view').locator('li');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText('식비');
    await expect(rows.nth(0)).toContainText('₩6,744,000');
    await expect(rows.nth(0)).toContainText('60%');
    await expect(rows.nth(1)).toContainText('주거');
    await expect(rows.nth(1)).toContainText('40%');
    await expect(p.getByText('월급')).toHaveCount(0);
    await rows.nth(0).getByRole('button').click();
    await expect(page).toHaveURL(/\/finance\?/);
    const u = new URL(page.url());
    expect(u.searchParams.get('period')).toBe('custom');
    expect(u.searchParams.get('from')).toBe('2026-04-01');
    expect(u.searchParams.get('to')).toBe('2026-09-30');
    expect(u.searchParams.get('type')).toBe('expense');
    expect(u.searchParams.get('category')).toBe('cat_food');
    await expect(page.getByTestId('finance-list')).toBeVisible();
    await expect(page.getByTestId('period-range')).toHaveText('2026.04.01 ~ 2026.09.30');
  });

  test('responsive (AC07)', async ({ page }, testInfo) => {
    await open(page);
    const w = page.viewportSize()!.width;
    await expect(page.getByTestId('trend-chart')).toBeVisible();
    const box = await page.getByTestId('trend-chart').boundingBox();
    expect(box!.width).toBeLessThanOrEqual(w);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (info(testInfo) === 'mobile') {
      await expect(page.getByTestId('trend-list')).toBeVisible();
      await expect(page.getByTestId('trend-table')).toHaveCount(0);
      const seg = await rp(page).getByRole('group', { name: '보기' }).boundingBox();
      expect(seg!.width).toBeGreaterThan(w * 0.8);
    } else {
      await expect(page.getByTestId('trend-table')).toBeVisible();
    }
  });

  test('boundary 12 months / year cross / zero (AC08)', async ({ page }) => {
    await open(page, 'finance-reports-12', '2026-02-10T09:30', '/finance/reports?range=12');
    await expect(page.getByTestId('report-period')).toHaveText('2025.03 ~ 2026.02 · 이번 달 포함');
    await expect(page.locator('[data-bar="income"]')).toHaveCount(12);
    await expect(page.locator('[data-bar="expense"]')).toHaveCount(11); // 2025-07 지출 0 = 막대 없음
    const mobile = page.viewportSize()!.width < 768;
    await expect(page.locator('svg[data-testid="trend-chart"] text').nth(10)).toHaveText('2026.01월');
    if (mobile) {
      const list = page.getByTestId('trend-list');
      await expect(list.locator('[data-month="2025-07"]')).not.toContainText('-');
      await expect(list.locator('[data-month="2025-07"]')).toContainText(/0\s*$/);
      await expect(list.locator('[data-month="2026-01"]')).toContainText('2026.01월');
      await expect(list.locator('[data-month="2026-01"]')).toContainText('-52M');
      await expect(list.locator('[data-month="2025-12"]')).toContainText('-520k');
    } else {
      await expect(page.locator('th[data-month="2026-01"]')).toHaveText('2026.01월');
      await expect(page.locator('th[data-month="2025-12"]')).toHaveText('12월');
      await expect(page.locator('[data-row="expense"] td').nth(4)).toHaveText('0');
      await expect(page.locator('[data-row="expense"] td').nth(10)).toHaveText('52M');
      await expect(page.locator('[data-row="expense"] td').nth(9)).toHaveText('520k');
    }
  });

  test('a11y (AC09)', async ({ page }) => {
    await open(page);
    await expect(page.getByTestId('trend-chart')).toBeVisible();
    const r = await new AxeBuilder({ page }).include('[data-testid="reports-page"]').analyze();
    expect(r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
    await page.getByRole('button', { name: '카테고리별' }).click();
    const r2 = await new AxeBuilder({ page }).include('[data-testid="reports-page"]').analyze();
    expect(r2.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual([]);
  });
});
