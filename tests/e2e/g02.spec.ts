import { expect, test, type Page } from '@playwright/test';

// @G-02 빠른 등록 (3 Viewport). 기준 시각 2026-09-16 (수). Fixture finance-basic.
async function go(page: Page, u: string) {
  await page.evaluate((x) => {
    history.pushState({}, '', x);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, u);
}
async function open(page: Page, url = '/', fixture: string | null = 'finance-basic') {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(async (fx) => {
    await window.__myerp.reset();
    window.__myerp.setNow('2026-09-16T09:00');
    if (fx) await window.__myerp.seedFixture(fx as never);
  }, fixture);
  const before = await page.title();
  await go(page, url);
  // Router 전환(및 전환 시 Overlay 정리)이 끝난 뒤에 조작한다
  if (url !== '/') await page.waitForFunction((t) => document.title !== t, before);
}
const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) <= 767;
async function trigger(page: Page) {
  if (isMobile(page)) await page.getByRole('button', { name: '빠른 등록' }).click();
  else await page.getByRole('button', { name: '+ 빠른 등록' }).click();
}
const menu = (page: Page) => (isMobile(page) ? page.getByRole('dialog', { name: '빠른 등록' }) : page.getByRole('menu', { name: '빠른 등록' }));
const newTx = (page: Page) => page.getByRole('dialog', { name: '거래 입력' });
const eventForm = (page: Page) => page.getByRole('dialog', { name: '일정 추가' });

test.describe('@G-02 quick add', () => {
  for (const url of ['/', '/calendar', '/mail', '/finance', '/memo', '/settings/general']) {
    test(`menu items on ${url} (AC01 AC06)`, async ({ page }) => {
      await open(page, url);
      await trigger(page);
      const m = menu(page);
      await expect(m).toBeVisible();
      await expect(m.getByText('일정 추가')).toBeVisible();
      await expect(m.getByText('지출 입력')).toBeVisible();
      await expect(m.getByText('메모', { exact: true })).toBeVisible();
      await expect(m.getByText('최근 입력')).toBeVisible();
      if (!isMobile(page)) {
        await expect(m.getByText('⌘1').or(m.getByText('Ctrl+1'))).toBeVisible();
        await expect(m.getByText('⌘2').or(m.getByText('Ctrl+2'))).toBeVisible();
      }
    });
  }

  test('event / expense / memo entries and return (AC02 AC08)', async ({ page }) => {
    await open(page, '/finance');
    await trigger(page);
    await menu(page).getByText('일정 추가').click();
    await expect(eventForm(page)).toBeVisible();
    await expect(eventForm(page).getByLabel(/^날짜/)).toHaveValue('2026-09-16');
    await eventForm(page).getByRole('button', { name: /취소/ }).click();
    await expect(eventForm(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/finance$/);

    await trigger(page);
    await menu(page).getByText('지출 입력').click();
    await expect(newTx(page)).toBeVisible();
    await expect(newTx(page).getByLabel(/^날짜/)).toHaveValue('2026.09.16');
    await newTx(page).getByRole('button', { name: /취소/ }).click();
    await expect(newTx(page)).toHaveCount(0);
    await expect(page).toHaveURL(/\/finance$/);

    await trigger(page);
    await menu(page).getByText('메모', { exact: true }).click();
    await expect(page.getByRole('dialog', { name: '메모 작성' })).toBeVisible();
    await expect(page).toHaveURL(/\/finance$/);
  });

  test('memo is the 6-2 sheet, not the widget one-liner (AC08)', async ({ page }) => {
    await open(page, '/');
    const before = await page.evaluate(() => window.__myerp.dump('memos'));
    await trigger(page);
    await menu(page).getByText('메모', { exact: true }).click();
    await expect(page.getByRole('dialog', { name: '메모 작성' })).toBeVisible();
    expect(await page.evaluate(() => window.__myerp.dump('memos'))).toEqual(before);
  });

  test('recent top 2 and prefill (AC03)', async ({ page }) => {
    await open(page, '/');
    await trigger(page);
    const m = menu(page);
    await expect(m.getByText(/ · 스타벅스 5,500$/)).toBeVisible();
    await expect(m.getByText('최근 항목 없음')).toHaveCount(0);
    const recent = m.getByText(/ · .+ [\d,]+$/);
    await expect(recent).toHaveCount(2);
    await expect(recent.first()).toContainText('스타벅스 5,500');
    await expect(recent.nth(1)).toContainText('점심 백반 9,500');
    await recent.nth(1).click();
    const f = newTx(page);
    await expect(f.getByLabel(/^거래명/)).toHaveValue('점심 백반');
    await expect(f.getByLabel(/^금액/)).toHaveValue('9,500');
    await expect(f.getByLabel(/^카테고리/)).toHaveValue('cat_food');
    await expect(f.getByLabel(/^결제수단/)).toHaveValue('cash');
    await expect(f.getByLabel(/^날짜/)).toHaveValue('2026.09.16');
  });

  test('recent dedupes same title/category/amount (AC03)', async ({ page }) => {
    await open(page, '/', null);
    await page.evaluate(async () => {
      const mk = (id: string, date: string, title: string, amount: number) => ({
        id, type: 'expense', title, amount, categoryId: 'cat_food', date, method: 'cash', createdAt: `${date}T10:00:00`, updatedAt: `${date}T10:00:00`,
      });
      await window.__myerp.seed({ transactions: [mk('a', '2026-09-14', '김밥천국', 12000), mk('b', '2026-09-15', '김밥천국', 12000), mk('c', '2026-09-13', '지하철', 2800)] } as never);
    });
    await trigger(page);
    const recent = menu(page).getByText(/ · .+ [\d,]+$/);
    await expect(recent).toHaveText(['식비 · 김밥천국 12,000', '식비 · 지하철 2,800']);
  });

  test('empty recent (AC04)', async ({ page }) => {
    await open(page, '/', null);
    await trigger(page);
    await expect(menu(page).getByText('최근 항목 없음')).toBeVisible();
  });

  test('shortcuts (AC05)', async ({ page }) => {
    await open(page, '/calendar');
    if (isMobile(page)) test.skip(); // 키보드 단축키는 데스크톱 입력 기준
    await page.keyboard.press('Control+1');
    await expect(eventForm(page)).toBeVisible();
    await expect(page.getByRole('menu')).toHaveCount(0);
    // Form 이 열려 있으면 무시
    await page.keyboard.press('Control+2');
    await expect(newTx(page)).toHaveCount(0);
    await eventForm(page).getByRole('button', { name: /취소/ }).click();
    await page.keyboard.press('Control+2');
    await expect(newTx(page)).toBeVisible();
    await page.keyboard.press('Control+1');
    await expect(eventForm(page)).toHaveCount(0);
  });

  test('shortcut works from Meta too (AC05)', async ({ page }) => {
    await open(page, '/memo');
    if (isMobile(page)) test.skip();
    await page.keyboard.press('Meta+2');
    await expect(newTx(page)).toBeVisible();
  });

  test('keyboard a11y (AC07)', async ({ page }) => {
    await open(page, '/');
    if (isMobile(page)) test.skip();
    const btn = page.getByRole('button', { name: '+ 빠른 등록' });
    await btn.focus();
    await page.keyboard.press('Enter');
    const m = page.getByRole('menu');
    await expect(m).toBeVisible();
    const items = m.getByRole('menuitem');
    await expect(items.first()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(items.nth(1)).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(items.first()).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(items.last()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(m).toHaveCount(0);
    await expect(btn).toBeFocused();
    await btn.press('Enter');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(newTx(page)).toBeVisible();
  });

  test('mobile sheet closes with Escape / backdrop and focus returns (AC06)', async ({ page }) => {
    await open(page, '/');
    if (!isMobile(page)) test.skip();
    await trigger(page);
    await expect(menu(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: '빠른 등록' })).toBeFocused();
  });
});
