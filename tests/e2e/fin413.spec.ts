import { expect, test, type Page } from '@playwright/test';

// @4-1-3 카테고리 관리 (3 Viewport). 기준 시각 2026-09-16 09:30. finance-basic = 내 카테고리 데이트 · 반려동물(거래 0건)
async function open(page: Page, url = '/finance', mine = true) {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(
    async ([n, withMine]) => {
      await window.__myerp.reset();
      window.__myerp.setNow(n as string);
      await window.__myerp.seedFixture('finance-basic');
      if (!withMine) await window.__myerp.clearCategories();
    },
    ['2026-09-16T09:30', mine] as const,
  );
  await page.evaluate((u) => {
    history.pushState({}, '', u);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, url);
}
const info = (i: { project: { name: string } }) => i.project.name;
const mgr = (page: Page) => page.getByRole('dialog', { name: '카테고리 관리' });
async function openMgr(page: Page, i: { project: { name: string } }) {
  const list = page.getByTestId('finance-list');
  if (info(i) === 'mobile') {
    await list.getByRole('button', { name: '더보기' }).click();
    await page.getByRole('menuitem', { name: '카테고리 관리' }).click();
  } else await list.getByRole('button', { name: '카테고리 관리' }).click();
  await expect(mgr(page)).toBeVisible();
  return mgr(page);
}
// Drawer 가 버튼 위에 겹칠 수 있어 Keyboard 로 활성화한다
const activate = async (page: Page) => {
  await page.getByTestId('finance-list').getByRole('button', { name: '카테고리 관리' }).focus();
  await page.keyboard.press('Enter');
};
const cats = (page: Page) => page.evaluate(() => window.__myerp.dump('categories')) as Promise<{ id: string; name: string }[]>;

test.describe('@4-1-3 category manager', () => {
  test('layout, add validation, add, reopen initial state (AC01 AC02 AC07 AC09 AC11 AC13)', async ({ page }, i) => {
    await open(page);
    const m = await openMgr(page, i);
    await expect(m.getByRole('region', { name: '기본 카테고리' }).getByRole('listitem')).toHaveCount(13);
    await expect(m.getByRole('region', { name: '내 카테고리' }).getByRole('listitem').first()).toContainText('데이트');
    await expect(m.getByRole('button', { name: '데이트 수정' })).toBeVisible();
    await expect(m.getByRole('button', { name: '+ 새 카테고리 추가' })).toBeVisible();
    await expect(m.getByRole('tab')).toHaveCount(0);
    await m.getByRole('button', { name: '+ 새 카테고리 추가' }).click();
    await expect(m.getByRole('button', { name: '데이트 수정' })).toBeDisabled();
    await m.getByRole('button', { name: '추가', exact: true }).click();
    await expect(m.getByText('카테고리명을 입력해주세요.')).toBeVisible();
    await m.getByLabel('새 카테고리명').fill(' 식비 ');
    await m.getByRole('button', { name: '추가', exact: true }).click();
    await expect(m.getByText('이미 존재하는 카테고리입니다.')).toBeVisible();
    await expect(m.getByLabel('새 카테고리명')).toHaveValue(' 식비 ');
    await m.getByLabel('새 카테고리명').fill('여행');
    await m.getByRole('button', { name: '추가', exact: true }).click();
    await expect(m.getByRole('button', { name: '여행 수정' })).toBeVisible();
    expect((await cats(page)).map((c) => c.name)).toContain('여행');
    // 4-1 Filter 옵션에 즉시 반영
    await m.getByRole('button', { name: '닫기' }).click();
    await expect(mgr(page)).toHaveCount(0);
    await expect(page.getByTestId('finance-list').locator('select[aria-label="카테고리"]')).toContainText('여행');
    // 재오픈 = Initial
    await openMgr(page, i);
    await expect(mgr(page).getByLabel('새 카테고리명')).toHaveCount(0);
  });

  test('rename: same name disabled, unused immediate, used confirm (AC03 AC04)', async ({ page }, i) => {
    await open(page);
    await page.evaluate(() => window.__myerp.seed({ transactions: [{ id: 'tu', type: 'expense', title: '데이트 식사', amount: 1000, categoryId: 'cat_my_date', date: '2026-09-16', method: 'cash', createdAt: '', updatedAt: '' }] }));
    const m = await openMgr(page, i);
    await m.getByRole('button', { name: '반려동물 수정' }).click();
    await expect(m.getByRole('button', { name: '저장' })).toBeDisabled();
    await m.getByLabel('카테고리명').fill('펫');
    await m.getByRole('button', { name: '저장' }).click();
    await expect(m.getByTestId('rename-confirm')).toHaveCount(0);
    await expect(m.getByRole('button', { name: '펫 수정' })).toBeVisible();
    await m.getByRole('button', { name: '데이트 수정' }).click();
    await m.getByLabel('카테고리명').fill('연애');
    await m.getByRole('button', { name: '저장' }).click();
    await expect(m.getByTestId('rename-confirm')).toContainText('데이트 → 연애로 변경하면');
    await m.getByRole('button', { name: '취소' }).click();
    await expect(m.getByLabel('카테고리명')).toHaveValue('연애');
    await m.getByRole('button', { name: '저장' }).click();
    await m.getByRole('button', { name: '변경' }).click();
    await expect(m.getByRole('button', { name: '연애 수정' })).toBeVisible();
    expect((await cats(page)).find((c) => c.id === 'cat_my_date')?.name).toBe('연애');
  });

  test('delete: unused confirm, used blocked, filter reset (AC05 AC06 AC11)', async ({ page }, i) => {
    await open(page, '/finance?category=cat_my_pet');
    await page.evaluate(() => window.__myerp.seed({ transactions: [{ id: 'tu', type: 'expense', title: '데이트 식사', amount: 1000, categoryId: 'cat_my_date', date: '2026-09-16', method: 'cash', createdAt: '', updatedAt: '' }] }));
    const m = await openMgr(page, i);
    await m.getByRole('button', { name: '데이트 삭제' }).click();
    await expect(m.getByTestId('delete-blocked')).toContainText('이 카테고리를 사용 중인 거래가 있습니다.');
    await m.getByRole('button', { name: '확인' }).click();
    expect(await cats(page)).toHaveLength(2);
    await m.getByRole('button', { name: '반려동물 삭제' }).click();
    await expect(m.getByTestId('delete-confirm')).toContainText('반려동물 카테고리를 삭제할까요?');
    await m.getByRole('button', { name: '취소' }).click();
    await m.getByRole('button', { name: '반려동물 삭제' }).click();
    await m.getByTestId('delete-confirm').getByRole('button', { name: '삭제' }).click();
    await expect(m.getByRole('button', { name: '반려동물 수정' })).toHaveCount(0);
    expect(await cats(page)).toHaveLength(1);
    await m.getByRole('button', { name: '닫기' }).click();
    await expect(page.getByTestId('finance-list').locator('select[aria-label="카테고리"]')).toHaveValue('');
    expect(page.url()).not.toContain('category=');
  });

  test('empty state (AC10)', async ({ page }, i) => {
    await open(page, '/finance', false);
    const m = await openMgr(page, i);
    await expect(m.getByTestId('manager-empty')).toHaveText('아직 추가한 카테고리가 없습니다.');
    await expect(m.getByRole('button', { name: '+ 새 카테고리 추가' })).toBeVisible();
    await expect(m.getByRole('region', { name: '기본 카테고리' }).getByRole('listitem')).toHaveCount(13);
  });

  test('unsaved close: ESC / continue / discard (AC08)', async ({ page }, i) => {
    await open(page);
    let m = await openMgr(page, i);
    await page.keyboard.press('Escape');
    await expect(mgr(page)).toHaveCount(0);
    m = await openMgr(page, i);
    await m.getByRole('button', { name: '+ 새 카테고리 추가' }).click();
    await m.getByLabel('새 카테고리명').fill('임시');
    await page.keyboard.press('Escape');
    await expect(m.getByTestId('manager-unsaved')).toContainText('변경사항을 버리고 닫을까요?');
    await m.getByRole('button', { name: '계속 수정' }).click();
    await expect(m.getByLabel('새 카테고리명')).toHaveValue('임시');
    await m.getByRole('button', { name: '닫기' }).click();
    await m.getByRole('button', { name: '저장하지 않고 닫기' }).click();
    await expect(mgr(page)).toHaveCount(0);
    expect((await cats(page)).map((c) => c.name)).not.toContain('임시');
  });

  test('entry cleanup: detail closes, dirty form asks first (AC12)', async ({ page }, i) => {
    test.skip(info(i) === 'mobile', 'Desktop/Tablet Drawer 정리 규칙');
    await open(page);
    await page.getByRole('button', { name: /^스타벅스,/ }).click();
    await expect(page.getByRole('dialog', { name: '거래 상세' })).toBeVisible();
    await activate(page);
    await expect(mgr(page)).toBeVisible();
    await expect(page.getByRole('dialog', { name: '거래 상세' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: '+ 거래 입력' }).click();
    await page.getByRole('dialog', { name: '거래 입력' }).getByLabel(/^거래명/).fill('작성중');
    await activate(page);
    const c = page.getByRole('alertdialog');
    await c.getByRole('button', { name: '계속 수정' }).click();
    await expect(mgr(page)).toHaveCount(0);
    await activate(page);
    await page.getByRole('alertdialog').getByRole('button', { name: '저장하지 않고 나가기' }).click();
    await expect(mgr(page)).toBeVisible();
    await expect(page.getByRole('dialog', { name: '거래 입력' })).toHaveCount(0);
  });
});
