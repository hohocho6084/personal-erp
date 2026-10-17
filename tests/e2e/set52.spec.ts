import { expect, test, type Page } from '@playwright/test';

// @5-2 설정 › 일반 (주 시작일) (3 Viewport)
async function open(page: Page, url = '/settings/general') {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(async () => {
    await window.__myerp.reset();
    window.__myerp.setNow('2026-09-30T12:00');
  });
  await page.goto(url);
}
const group = (page: Page) => page.getByRole('radiogroup', { name: '주 시작일' });

test.describe('@5-2 general', () => {
  test('default, options, scope (AC01 AC04)', async ({ page }) => {
    await open(page);
    await expect(page.getByText('캘린더 월 보기의 요일 순서에 적용됩니다.')).toBeVisible();
    const radios = group(page).getByRole('radio');
    await expect(radios).toHaveText(['월요일', '일요일']);
    await expect(radios.first()).toHaveAttribute('aria-checked', 'true');
    for (const t of ['통화', '테마', 'Theme', '알림', '기본 카테고리', '언어', '시간대'])
      await expect(page.getByTestId('general-page').getByText(t)).toHaveCount(0);
    await expect(page.getByRole('button', { name: '저장' })).toHaveCount(0);
  });

  test('instant save indicator (AC02)', async ({ page }) => {
    await open(page);
    await group(page).getByRole('radio', { name: '일요일' }).click();
    await expect(page.getByTestId('saved-indicator')).toHaveText('저장됨 ✓');
    await expect(page.getByTestId('saved-indicator')).toHaveText('', { timeout: 3000 });
  });

  test('calendar + memo reflect, persist (AC03 AC05)', async ({ page }) => {
    await open(page);
    await group(page).getByRole('radio', { name: '일요일' }).click();
    await page.reload();
    await expect(group(page).getByRole('radio', { name: '일요일' })).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('link', { name: '캘린더' }).first().click().catch(() => {});
    await page.goto('/calendar');
    await expect(page.getByRole('columnheader').first()).toHaveText(/일/);
    expect(await page.evaluate(() => window.__myerp.settings.get())).toBe('sun');
    await page.goto('/settings/general');
    await group(page).getByRole('radio', { name: '월요일' }).click();
    await page.goto('/calendar');
    await expect(page.getByRole('columnheader').first()).toHaveText(/월/);
  });

  test('other tab sync (AC05)', async ({ page, context }) => {
    await open(page);
    const p2 = await context.newPage();
    await p2.goto('/settings/general');
    await group(p2).getByRole('radio', { name: '일요일' }).click();
    await expect(group(page).getByRole('radio', { name: '일요일' })).toHaveAttribute('aria-checked', 'true');
  });

  test('mobile full-width segmented (AC06)', async ({ page }) => {
    await open(page);
    const w = page.viewportSize()?.width ?? 0;
    if (w > 767) test.skip();
    const box = await group(page).boundingBox();
    const card = await page.getByTestId('general-page').boundingBox();
    expect(box!.width).toBeGreaterThan(card!.width - 50);
  });
});
