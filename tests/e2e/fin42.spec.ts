import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// @4-2 예산 현황 · 예산 설정 Sheet (3 Viewport)
type Fx = 'finance-basic' | 'finance-budget-states';

async function open(page: Page, fx: Fx = 'finance-basic', now = '2026-09-16T09:30', url = '/finance/budget') {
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
const sheet = (page: Page, name: '예산 수정' | '예산 설정') => page.getByRole('dialog', { name });
const page_ = (page: Page) => page.getByTestId('budget-page');
async function goBudget(page: Page) {
  await page.evaluate(() => {
    history.pushState({}, '', '/finance');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page.getByTestId('finance-list')).toBeVisible();
  await page.evaluate(() => {
    history.pushState({}, '', '/finance/budget');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
}
const budgets = (page: Page) => page.evaluate(() => window.__myerp.dump('budgets')) as Promise<{ effectiveMonth: string; amount: number }[]>;

test.describe('@4-2 budget', () => {
  test('layout and summary (AC01)', async ({ page }) => {
    await open(page);
    const p = page_(page);
    await expect(p.getByRole('link', { name: '‹ 가계부' })).toBeVisible();
    await expect(p.getByRole('heading', { name: '예산', level: 1 })).toBeVisible();
    await expect(p.getByText('이번 달 전체 예산 사용 현황')).toBeVisible();
    await expect(p.getByRole('button', { name: '예산 수정' })).toBeVisible();
    await expect(p.getByText('2026년 9월')).toBeVisible();
    await expect(p.getByText('· 월 전체 예산 1개 · 당월 기준')).toBeVisible();
    await expect(p.locator('[data-kpi="budget"]')).toContainText('이번 달 예산');
    await expect(p.locator('[data-kpi="budget"]')).toContainText('₩2,000,000');
    await expect(p.locator('[data-kpi="expense"]')).toContainText('이번 달 지출');
    await expect(p.locator('[data-kpi="remaining"]')).toContainText('남은 예산');
    await expect(p.locator('[data-kpi="remaining"]')).toContainText('% 사용');
    await expect(p.getByRole('progressbar', { name: '예산 사용률' })).toBeVisible();
    await expect(p.getByText('설정한 예산은 다음 달에도 그대로 적용됩니다. 카테고리별 예산은 없습니다.')).toBeVisible();
    // 제외 범위 UI 없음 (AC10)
    await expect(p.getByText(/카테고리별 예산 설정|주간|연간|이월/)).toHaveCount(0);
  });

  test('states match 4-1 KPI (AC02)', async ({ page }) => {
    const cases: [string, string, string, string, string | null, string][] = [
      ['2026-03-20T09:00', 'warning', '92% 사용', '₩160,000', '⚠ 예산 경고', '남은 예산'],
      ['2026-04-20T09:00', 'full', '100% 사용', '₩0', '⚠ 예산 모두 사용', '남은 예산'],
      ['2026-05-20T09:00', 'over', '110% 사용', '₩200,000 초과', '⚠ 예산 초과', '예산 초과'],
      ['2026-01-20T09:00', 'normal', '50% 사용', '₩1,000,000', null, '남은 예산'],
    ];
    for (const [now, state, pct, val, txt, lab] of cases) {
      await open(page, 'finance-budget-states', now);
      const r = page_(page).locator('[data-kpi="remaining"]');
      await expect(r).toContainText(pct);
      await expect(r).toContainText(val);
      await expect(r).toContainText(lab);
      await expect(page_(page).locator('section[data-budget-state]')).toHaveAttribute('data-budget-state', state);
      if (txt) await expect(page.getByTestId('budget-state-text')).toHaveText(txt);
      else await expect(page.getByTestId('budget-state-text')).toHaveCount(0);
      if (state === 'full') await expect(r).not.toContainText('예산 초과');
      if (state === 'over') await expect(r.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
      // 4-1 KPI 와 같은 값
      await page.getByRole('link', { name: '‹ 가계부' }).click();
      const k = page.locator('[data-kpi="remaining"]');
      await expect(k).toHaveAttribute('data-budget-state', state);
      await expect(k).toContainText(val);
      await expect(k).toContainText(pct);
    }
  });

  test('empty state and set via sheet (AC03 AC04 AC05 AC06)', async ({ page }, i) => {
    await open(page, 'finance-budget-states', '2025-12-20T09:00');
    const p = page_(page);
    await expect(p.getByText('예산이 설정되지 않았습니다.')).toBeVisible();
    await expect(p.getByText('월 예산을 설정하면 이번 달 지출과 남은 예산을 확인할 수 있습니다.')).toBeVisible();
    await expect(p.getByRole('heading', { name: '예산', level: 1 })).toBeVisible();
    await p.getByRole('button', { name: '예산 설정' }).last().click();
    const s = sheet(page, '예산 설정');
    await expect(s).toBeVisible();
    const input = s.getByLabel(/월 예산 금액/);
    await expect(input).toHaveValue('');
    await expect(s.getByText('설정한 예산은 다음 달에도 그대로 적용됩니다.')).toBeVisible();
    await expect(s.getByRole('button', { name: '저장' })).toBeDisabled();
    await expect(s.getByRole('button', { name: '삭제' })).toHaveCount(0);
    if (info(i) === 'mobile') {
      const box = await s.boundingBox();
      expect(box!.y).toBeGreaterThan(200);
    } else {
      const box = await s.boundingBox();
      expect(box!.x + box!.width).toBeGreaterThan(page.viewportSize()!.width - 4);
    }
    await input.fill('0');
    await expect(s.getByText('⚠ 0보다 큰 금액을 입력하세요.')).toBeVisible();
    await expect(s.getByRole('button', { name: '저장' })).toBeDisabled();
    await input.fill('abc1234567');
    await expect(input).toHaveValue('1,234,567');
    await expect(s.getByRole('button', { name: '저장' })).toBeEnabled();
    await s.getByRole('button', { name: '저장' }).click();
    await expect(s).toHaveCount(0);
    await expect(p.locator('[data-kpi="budget"]')).toContainText('₩1,234,567');
    expect((await budgets(page)).find((b) => b.effectiveMonth === '2025-12')?.amount).toBe(1234567);
    // 4-1 KPI 갱신
    await page.getByRole('link', { name: '‹ 가계부' }).click();
    await expect(page.locator('[data-kpi="budget"]')).toContainText('₩1,234,567');
  });

  test('edit prefill, cancel/esc/close no save, month model (AC04 AC06 AC07 AC10)', async ({ page }) => {
    await open(page);
    const p = page_(page);
    await p.getByRole('button', { name: '예산 수정' }).click();
    let s = sheet(page, '예산 수정');
    await expect(s.getByLabel(/월 예산 금액/)).toHaveValue('2,000,000');
    await s.getByLabel(/월 예산 금액/).fill('9,999');
    await s.getByRole('button', { name: '취소' }).click();
    await expect(s).toHaveCount(0);
    await p.getByRole('button', { name: '예산 수정' }).click();
    s = sheet(page, '예산 수정');
    await s.getByLabel(/월 예산 금액/).fill('9999');
    await page.keyboard.press('Escape');
    await expect(s).toHaveCount(0);
    await p.getByRole('button', { name: '예산 수정' }).click();
    s = sheet(page, '예산 수정');
    await s.getByRole('button', { name: '닫기' }).click();
    await expect(s).toHaveCount(0);
    await expect(p.locator('[data-kpi="budget"]')).toContainText('₩2,000,000');
    expect(await budgets(page)).toEqual([{ effectiveMonth: '2026-09', amount: 2000000 }]);
    // 수정 저장 + 새로고침 유지
    await p.getByRole('button', { name: '예산 수정' }).click();
    s = sheet(page, '예산 수정');
    await s.getByLabel(/월 예산 금액/).fill('3000000');
    await s.getByRole('button', { name: '저장' }).click();
    await expect(p.locator('[data-kpi="budget"]')).toContainText('₩3,000,000');
    await page.evaluate(() => window.__myerp.setNow('2026-10-05T09:00'));
    await goBudget(page);
    await expect(page_(page).locator('[data-kpi="budget"]')).toContainText('₩3,000,000');
    await expect(page_(page).getByText('2026년 10월')).toBeVisible();
  });

  test('past month keeps previous value, no retroactive (AC07)', async ({ page }) => {
    await open(page, 'finance-budget-states', '2026-03-10T09:00');
    await page_(page).getByRole('button', { name: '예산 수정' }).click();
    await sheet(page, '예산 수정').getByLabel(/월 예산 금액/).fill('1000000');
    await sheet(page, '예산 수정').getByRole('button', { name: '저장' }).click();
    await expect(page_(page).locator('[data-kpi="budget"]')).toContainText('₩1,000,000');
    await page.evaluate(() => window.__myerp.setNow('2026-02-10T09:00'));
    await goBudget(page);
    await expect(page_(page).locator('[data-kpi="budget"]')).toContainText('₩2,000,000');
    await page.evaluate(() => window.__myerp.setNow('2026-04-10T09:00'));
    await goBudget(page);
    await expect(page_(page).locator('[data-kpi="budget"]')).toContainText('₩1,000,000');
  });

  test('save failure keeps sheet with inline error', async ({ page }) => {
    await open(page);
    await page_(page).getByRole('button', { name: '예산 수정' }).click();
    await page.evaluate(() => window.__myerp.fault.set({ target: 'budgets.write', mode: 'fail' }));
    const s = sheet(page, '예산 수정');
    await s.getByLabel(/월 예산 금액/).fill('5000');
    await s.getByRole('button', { name: '저장' }).click();
    await expect(s.getByText('저장하지 못했습니다. 잠시 후 다시 시도해 주세요.')).toBeVisible();
    await page.evaluate(() => window.__myerp.fault.clear());
    await s.getByRole('button', { name: '저장' }).click();
    await expect(s).toHaveCount(0);
  });

  test('loading skeleton keeps header (AC08)', async ({ page }) => {
    await open(page, 'finance-basic', '2026-09-16T09:30', '/calendar');
    await page.evaluate(() => window.__myerp.fault.set({ target: 'transactions.read', mode: 'delay', ms: 1500 }));
    await page.evaluate(() => {
      history.pushState({}, '', '/finance/budget');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByTestId('budget-skeleton')).toBeVisible();
    await expect(page_(page).getByRole('heading', { name: '예산', level: 1 })).toBeVisible();
    await expect(page_(page).getByText('2026년 9월')).toBeVisible();
    await expect(page.getByTestId('budget-skeleton')).toHaveCount(0, { timeout: 5000 });
  });

  test('mobile layout (AC09)', async ({ page }, i) => {
    test.skip(info(i) !== 'mobile', 'mobile only');
    await open(page);
    const p = page_(page);
    const r = await p.locator('[data-kpi="remaining"]').boundingBox();
    const b = await p.locator('[data-kpi="budget"]').boundingBox();
    const e = await p.locator('[data-kpi="expense"]').boundingBox();
    expect(r!.y).toBeLessThan(b!.y);
    expect(b!.y).toBeCloseTo(e!.y, 0);
    expect(r!.width).toBeGreaterThan(b!.width * 1.8);
    const hdr = await p.getByRole('button', { name: '예산 수정' }).boundingBox();
    expect(hdr!.x).toBeGreaterThan(200);
  });

  test('a11y: no serious axe violations on page and sheet', async ({ page }) => {
    await open(page);
    const bad = async () =>
      (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id);
    expect(await bad()).toEqual([]);
    await page_(page).getByRole('button', { name: '예산 수정' }).click();
    await expect(sheet(page, '예산 수정')).toBeVisible();
    expect(await bad()).toEqual([]);
  });
});
