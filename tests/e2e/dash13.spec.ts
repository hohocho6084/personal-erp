import { expect, test, type Page } from '@playwright/test';

// @1-3 위젯 추가 Drawer · Size Preview · Drag/Click Add (3 Viewport). 기준 시각 2026-09-10 (목) 09:30.
const NOW = '2026-09-10T09:30';
const KEY = 'myerp.dashboard.layout.v1';
const widget = (page: Page, id: string) => page.locator(`[data-widget-slot="${id}"]`);
const D = (...items: [string, string, number, number][]) => ({
  schemaVersion: 1,
  desktop: { items: items.map(([id, size, x, y]) => ({ id, size, x, y })) },
  mobile: null,
});
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), KEY);
type Item = { id: string; size: string; x: number; y: number };
const desktopItem = async (page: Page, id: string) => ((await stored(page)).desktop.items as Item[]).find((i) => i.id === id);

async function setup(page: Page, layout: unknown) {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(
    async ([now, lay, key]) => {
      await window.__myerp.reset();
      window.__myerp.setNow(now as string);
      await window.__myerp.seed({ events: [], memos: [], transactions: [], budgets: [], recurringRules: [] } as never);
      if (lay) localStorage.setItem(key as string, JSON.stringify(lay));
      else localStorage.removeItem(key as string);
      window.dispatchEvent(new StorageEvent('storage', { key: null }));
    },
    [NOW, layout, KEY] as const,
  );
  await expect(page.getByTestId('widget-grid').or(page.getByTestId('widget-empty'))).toBeVisible();
}
const openDrawer = async (page: Page) => {
  await page.getByTestId('widget-add-open').click();
  await expect(page.getByRole('dialog', { name: '위젯 추가' })).toBeVisible();
};
const item = (page: Page, id: string) => page.locator(`[data-drawer-item="${id}"]`);
const gridPoint = async (page: Page, col: number, row: number) => {
  const g = (await page.getByTestId('widget-grid').boundingBox())!;
  const colW = (g.width - 16 * 3) / 4;
  return { x: g.x + col * (colW + 16) + 20, y: g.y + row * (112 + 16) + 20 };
};

test.describe('@1-3 widget drawer — Desktop/Tablet', () => {
  // eslint-disable-next-line no-empty-pattern -- Playwright 은 첫 인자에 구조 분해 패턴을 요구한다
  test.beforeEach(({}, info) => {
    test.skip(info.project.name === 'mobile', 'Desktop/Tablet Drawer');
  });

  test('AC01 Drawer 구성 · 카테고리 순서 · 기본 배치 제외 · × 닫기는 편집 유지', async ({ page }) => {
    await setup(page, null);
    await openDrawer(page);
    const dlg = page.getByRole('dialog', { name: '위젯 추가' });
    await expect(dlg.getByRole('searchbox', { name: '위젯 검색' })).toBeFocused();
    await expect(dlg.getByRole('heading', { level: 3 })).toHaveText(['일정', '메일', '가계부', '생산성']);
    const ids = await dlg.locator('[data-drawer-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-drawer-item')));
    expect(ids).toEqual(['timeline', 'monthCalendar', 'recentMail', 'categorySpending', 'upcomingPayments', 'budgetStatus', 'memo']);
    await expect(item(page, 'timeline')).toContainText('Medium · Large · Wide');
    await expect(item(page, 'timeline').getByTestId('drawer-thumb')).toBeVisible();
    await expect(item(page, 'monthCalendar')).toContainText('기본 배치 제외');
    await expect(item(page, 'budgetStatus')).toContainText('기본 배치 제외');
    await expect(item(page, 'memo')).not.toContainText('기본 배치 제외');
    await expect(item(page, 'monthCalendar').getByRole('button', { name: '월간 캘린더 선택' })).toBeVisible();
    // 대시보드를 덮지 않는다: Drawer 는 오른쪽 폭 352 이하, 왼쪽 위젯은 그대로 보인다
    const d = (await dlg.boundingBox())!;
    expect(d.width).toBeLessThanOrEqual(353);
    expect(d.x + d.width).toBeGreaterThan(page.viewportSize()!.width - 2);
    await expect(widget(page, 'timeline')).toBeVisible();
    await dlg.getByRole('button', { name: '닫기', exact: true }).click();
    await expect(dlg).toHaveCount(0);
    // 편집 중 열고 닫아도 편집 State 유지
    await page.getByRole('button', { name: '대시보드 편집' }).click();
    await openDrawer(page);
    await page.getByRole('dialog', { name: '위젯 추가' }).getByRole('button', { name: '닫기', exact: true }).click();
    await expect(page.getByTestId('edit-bar')).toBeVisible();
    await expect(page.getByTestId('widget-add-open')).toBeFocused();
  });

  test('AC02 추가됨 Dimmed · Click Add 불가 · 제거하면 다시 활성화', async ({ page }) => {
    await setup(page, null);
    await openDrawer(page);
    const memo = item(page, 'memo');
    await expect(memo).toContainText('추가됨');
    await expect(memo.getByRole('button', { name: '메모 선택' })).toHaveCount(0);
    await expect(memo.getByRole('button', { name: '메모 미리보기' })).toBeVisible();
    // 편집 모드에서 제거 -> 다시 활성화
    await page.getByRole('dialog', { name: '위젯 추가' }).getByRole('button', { name: '닫기', exact: true }).click();
    await expect(page.getByRole('dialog', { name: '위젯 추가' })).toHaveCount(0);
    await expect(page.getByTestId('widget-add-open')).toBeFocused();
    await page.getByRole('button', { name: '대시보드 편집' }).click();
    // memo 위젯이 viewport 밖이면 click 의 스크롤 이벤트가 메뉴를 닫는 race -> 먼저 스크롤 후 settle, 재시도
    const memoMenu = widget(page, 'memo').getByTestId('widget-menu-button');
    await memoMenu.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await expect(async () => {
      if ((await memoMenu.getAttribute('aria-expanded')) !== 'true') await memoMenu.click();
      await page.getByRole('menuitem', { name: '대시보드에서 제거' }).click({ timeout: 2000 });
    }).toPass({ timeout: 15000 });
    await openDrawer(page);
    await expect(item(page, 'memo')).not.toContainText('추가됨');
    await expect(item(page, 'memo').getByRole('button', { name: '메모 선택' })).toBeVisible();
  });

  test('AC03 Size Preview Panel: Hover 유지 · 지원 Size 탭 · Footprint · 추가된 위젯 안내', async ({ page }) => {
    await setup(page, null);
    await openDrawer(page);
    const dlg = page.getByRole('dialog', { name: '위젯 추가' });
    // Hover 로 열림 -> 마우스를 Preview 로 옮겨도 유지
    await item(page, 'monthCalendar').hover();
    const panel = page.getByTestId('size-preview');
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('tab')).toHaveText(['Medium', 'Large']);
    await expect(panel.getByRole('tab', { name: 'Small' })).toHaveCount(0);
    await expect(page.getByTestId('preview-footprint')).toHaveText('2칸 × 2행');
    const pb = (await panel.boundingBox())!;
    const db = (await dlg.boundingBox())!;
    expect(pb.x + pb.width).toBeLessThanOrEqual(db.x + 1); // Drawer 를 가리지 않는다
    await panel.hover();
    await page.waitForTimeout(500);
    await expect(panel).toBeVisible();
    await panel.getByRole('tab', { name: 'Large' }).click();
    await expect(page.getByTestId('preview-footprint')).toHaveText('4칸 × 3행');
    // 실제 위젯 UI
    await expect(panel.getByTestId('widget')).toBeVisible();
    // Drawer 밖으로 나가면 닫힘
    await page.mouse.move(10, 400);
    await expect(panel).toHaveCount(0);
    // [선택] = 고정
    await item(page, 'budgetStatus').getByRole('button', { name: '예산 현황 선택' }).click();
    await page.mouse.move(10, 400);
    await page.waitForTimeout(500);
    await expect(page.getByTestId('size-preview')).toBeVisible();
    await expect(page.getByTestId('size-preview').getByRole('tab')).toHaveText(['Small', 'Medium']);
    // 추가된 위젯
    await item(page, 'memo').getByRole('button', { name: '메모 미리보기' }).click();
    await expect(page.getByTestId('size-preview')).toContainText('이미 올려둔 위젯이라 다른 크기 모습만 확인합니다');
    await expect(page.getByTestId('preview-card')).toHaveAttribute('aria-disabled', 'true');
    await page.getByTestId('preview-card').click({ force: true });
    expect((await stored(page)) ?? { desktop: null }).toMatchObject({ desktop: null });
  });

  test('AC04 Drag Add: 점선 영역 · Reflow 미리보기 · Drop 즉시 생성/저장', async ({ page }) => {
    await setup(page, null);
    await openDrawer(page);
    await item(page, 'monthCalendar').getByRole('button', { name: '월간 캘린더 선택' }).click();
    const card = page.getByTestId('preview-card');
    const cb = (await card.boundingBox())!;
    await page.mouse.move(cb.x + 30, cb.y + 30);
    await page.mouse.down();
    await page.mouse.move(cb.x - 20, cb.y + 40, { steps: 3 });
    const p = await gridPoint(page, 0, 0);
    await page.mouse.move(p.x, p.y, { steps: 10 });
    const ph = page.getByTestId('add-drop-placeholder');
    await expect(ph).toBeVisible();
    await expect(page.getByTestId('add-ghost')).toBeVisible();
    // 점유된 자리 -> 기존 위젯이 Reflow (타임라인이 아래로)
    const tl = (await widget(page, 'timeline').boundingBox())!;
    const phb = (await ph.boundingBox())!;
    expect(tl.y).toBeGreaterThanOrEqual(phb.y + phb.height - 2);
    expect(await stored(page)).toBeNull();
    await page.mouse.up();
    await expect(page.getByTestId('add-drop-placeholder')).toHaveCount(0);
    expect(await desktopItem(page, 'monthCalendar')).toMatchObject({ size: 'M', x: 0, y: 0 });
    await expect(item(page, 'monthCalendar')).toContainText('추가됨');
    await expect(widget(page, 'monthCalendar')).toBeVisible();
    await page.reload();
    await expect(widget(page, 'monthCalendar')).toBeVisible();
  });

  test('AC04 Drag Add: Grid 밖에 놓으면 추가되지 않고 ESC 로 취소', async ({ page }) => {
    await setup(page, null);
    await openDrawer(page);
    await item(page, 'budgetStatus').getByRole('button', { name: '예산 현황 선택' }).click();
    const cb = (await page.getByTestId('preview-card').boundingBox())!;
    await page.mouse.move(cb.x + 20, cb.y + 20);
    await page.mouse.down();
    await page.mouse.move(60, 8, { steps: 6 });
    await page.mouse.up();
    expect(await stored(page)).toBeNull();
    // ESC 취소
    await item(page, 'budgetStatus').getByRole('button', { name: '예산 현황 선택' }).click();
    const cb2 = (await page.getByTestId('preview-card').boundingBox())!;
    await page.mouse.move(cb2.x + 20, cb2.y + 20);
    await page.mouse.down();
    const p = await gridPoint(page, 0, 0);
    await page.mouse.move(p.x, p.y, { steps: 8 });
    await expect(page.getByTestId('add-drop-placeholder')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(page.getByTestId('add-drop-placeholder')).toHaveCount(0);
    expect(await stored(page)).toBeNull();
  });

  test('AC05 Click Add: 첫 유효 슬롯 · 강조 · 즉시 저장 · 편집 모드 Drag Add 공통', async ({ page }) => {
    await setup(page, D(['timeline', 'M', 0, 0], ['memo', 'W', 0, 2]));
    await page.getByRole('button', { name: '대시보드 편집' }).click();
    await openDrawer(page);
    await item(page, 'budgetStatus').getByRole('button', { name: '예산 현황 선택' }).click();
    await page.getByTestId('preview-card').click();
    expect(await desktopItem(page, 'budgetStatus')).toMatchObject({ size: 'M', x: 2, y: 0 });
    await expect(widget(page, 'budgetStatus')).toHaveAttribute('data-highlight', 'true');
    await expect(page.getByTestId('add-live')).toContainText('예산 현황 위젯을');
    await expect(widget(page, 'budgetStatus')).not.toHaveAttribute('data-highlight', 'true', { timeout: 5000 });
    // 편집 모드에서 Drag Add 도 동작
    await item(page, 'recentMail').getByRole('button', { name: '최근 메일 선택' }).click();
    const cb = (await page.getByTestId('preview-card').boundingBox())!;
    await page.mouse.move(cb.x + 30, cb.y + 30);
    await page.mouse.down();
    const p = await gridPoint(page, 0, 4);
    await page.mouse.move(p.x, p.y, { steps: 12 });
    await expect(page.getByTestId('add-drop-placeholder')).toBeVisible();
    await page.mouse.up();
    expect(await desktopItem(page, 'recentMail')).toMatchObject({ x: 0, y: 4 });
    // 이후 편집 모드에서 이동 가능
    await expect(widget(page, 'recentMail').getByTestId('drag-handle')).toBeVisible();
  });

  test('AC06 검색: 이름 부분 일치 · 결과 없음', async ({ page }) => {
    await setup(page, null);
    await openDrawer(page);
    const search = page.getByRole('searchbox', { name: '위젯 검색' });
    await search.fill('지출');
    await expect(page.locator('[data-drawer-item]')).toHaveCount(1);
    await expect(item(page, 'categorySpending')).toBeVisible();
    await search.fill('캘');
    await expect(item(page, 'monthCalendar')).toBeVisible();
    await search.fill('없는위젯');
    await expect(page.getByTestId('drawer-empty')).toHaveText('검색 결과 없음');
    await search.fill('');
    await expect(page.locator('[data-drawer-item]')).toHaveCount(7);
  });

  test('AC08 키보드: Enter 로 Click Add · ESC 닫기 · aria-live · Non-modal', async ({ page }) => {
    await setup(page, null);
    await openDrawer(page);
    const dlg = page.getByRole('dialog', { name: '위젯 추가' });
    await expect(dlg).toHaveAttribute('aria-modal', 'false');
    await item(page, 'budgetStatus').getByRole('button', { name: '예산 현황 선택' }).focus();
    await page.keyboard.press('Enter');
    const card = page.getByTestId('preview-card');
    await expect(card).toBeFocused();
    await page.keyboard.press('Enter');
    expect(await desktopItem(page, 'budgetStatus')).toBeTruthy();
    await expect(page.getByTestId('add-live')).toContainText('예산 현황 위젯을 Medium 크기(2칸 × 2행)로 추가했습니다.');
    await expect(page.getByTestId('size-preview')).toHaveCount(0);
    // Space
    await item(page, 'monthCalendar').getByRole('button', { name: '월간 캘린더 선택' }).focus();
    await page.keyboard.press('Space');
    await expect(page.getByTestId('preview-card')).toBeFocused();
    // ESC: Preview 먼저, 그다음 Drawer
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('size-preview')).toHaveCount(0);
    await expect(dlg).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dlg).toHaveCount(0);
    await expect(page.getByTestId('widget-add-open')).toBeFocused();
  });

  test('AC09 경계: 가득 찬 Layout · 4칸 큰 Size 는 겹침 없이 마지막 행 아래 · 새로고침 유지', async ({ page }) => {
    await setup(page, D(['timeline', 'W', 0, 0], ['categorySpending', 'L', 0, 3], ['upcomingPayments', 'S', 3, 3], ['memo', 'W', 0, 5]));
    await openDrawer(page);
    await item(page, 'monthCalendar').getByRole('button', { name: '월간 캘린더 선택' }).click();
    await page.getByTestId('size-preview').getByRole('tab', { name: 'Large' }).click();
    await page.getByTestId('preview-card').click();
    expect(await desktopItem(page, 'monthCalendar')).toMatchObject({ size: 'L', x: 0, y: 7 });
    await item(page, 'recentMail').getByRole('button', { name: '최근 메일 선택' }).click();
    await page.getByTestId('size-preview').getByRole('tab', { name: 'Small' }).click();
    await page.getByTestId('preview-card').click();
    const items = (await stored(page)).desktop.items as Item[];
    expect(items).toHaveLength(6);
    // 겹침 없음
    const sz: Record<string, [number, number]> = { W2: [4, 2], W3: [4, 3], L2: [3, 2], L3: [4, 3], S: [1, 2] };
    void sz;
    await page.reload();
    await expect(widget(page, 'monthCalendar')).toBeVisible();
    await expect(widget(page, 'recentMail')).toBeVisible();
    const boxes = await Promise.all(items.map(async (i) => (await widget(page, i.id).boundingBox())!));
    for (let a = 0; a < boxes.length; a++)
      for (let b = a + 1; b < boxes.length; b++) {
        const A = boxes[a];
        const B = boxes[b];
        const overlap = A.x < B.x + B.width - 1 && B.x < A.x + A.width - 1 && A.y < B.y + B.height - 1 && B.y < A.y + A.height - 1;
        expect(overlap).toBe(false);
      }
  });

  test('AC01/09 빈 대시보드에도 Drag Add 가능', async ({ page }) => {
    await setup(page, D());
    await expect(page.getByTestId('widget-empty')).toBeVisible();
    await openDrawer(page);
    await item(page, 'memo').getByRole('button', { name: '메모 선택' }).click();
    const cb = (await page.getByTestId('preview-card').boundingBox())!;
    await page.mouse.move(cb.x + 30, cb.y + 30);
    await page.mouse.down();
    await page.mouse.move(cb.x, cb.y + 40, { steps: 4 });
    const p = await gridPoint(page, 0, 0);
    await page.mouse.move(p.x, p.y + 10, { steps: 8 });
    await expect(page.getByTestId('add-drop-placeholder')).toBeVisible();
    await page.mouse.up();
    expect(await desktopItem(page, 'memo')).toMatchObject({ x: 0, y: 0 });
  });
});

test.describe('@1-3 BUG-1-3-01 Drawer 아래 칸 Drop', () => {
  test('오른쪽 끝 열(Drawer 아래)에도 Drag Add', async ({ page }, info) => {
    test.skip(info.project.name === 'mobile', 'Desktop/Tablet');
    await setup(page, null);
    await openDrawer(page);
    await item(page, 'memo').getByRole('button', { name: '메모 미리보기' }).waitFor();
    await item(page, 'budgetStatus').getByRole('button', { name: '예산 현황 선택' }).click();
    const cb = (await page.getByTestId('preview-card').boundingBox())!;
    await page.mouse.move(cb.x + 30, cb.y + 30);
    await page.mouse.down();
    const p = await gridPoint(page, 3, 0);
    await page.mouse.move(p.x, p.y, { steps: 12 });
    await expect(page.getByTestId('add-drop-placeholder')).toBeVisible();
    await page.mouse.up();
    const it = await desktopItem(page, 'budgetStatus');
    expect(it!.x + 2).toBeLessThanOrEqual(4);
    await expect(page.getByRole('dialog', { name: '위젯 추가' })).toBeVisible();
  });
});

test.describe('@1-3 widget drawer — Mobile', () => {
  // eslint-disable-next-line no-empty-pattern -- Playwright 은 첫 인자에 구조 분해 패턴을 요구한다
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'mobile', 'Mobile Sheet');
  });

  test('AC07 Full-height Sheet · Click Add 만 · 맨 아래 Standard · 미리보기 Compact/Standard', async ({ page }) => {
    await setup(page, null);
    await page.getByTestId('widget-add-open').click();
    const sheet = page.getByRole('dialog', { name: '위젯 추가' });
    await expect(sheet).toBeVisible();
    const sb = (await sheet.boundingBox())!;
    expect(sb.height).toBeGreaterThan(800);
    // Drag Add 없음
    await expect(sheet.getByTestId('preview-card')).toHaveCount(0);
    await item(page, 'monthCalendar').getByRole('button', { name: '월간 캘린더 미리보기' }).click();
    const panel = item(page, 'monthCalendar').getByTestId('size-preview');
    await expect(panel.getByRole('tab')).toHaveText(['Compact', 'Standard']);
    await panel.getByRole('tab', { name: 'Compact' }).click();
    await expect(panel.getByTestId('widget')).toBeVisible();
    await expect(item(page, 'memo')).toContainText('추가됨');
    await expect(item(page, 'memo').getByRole('button', { name: '메모 선택' })).toBeDisabled();
    await item(page, 'monthCalendar').getByRole('button', { name: '월간 캘린더 선택' }).click();
    await expect(sheet).toHaveCount(0);
    const mobile = (await stored(page)).mobile.items as { id: string; size: string }[];
    expect(mobile.at(-1)).toEqual({ id: 'monthCalendar', size: 'standard' });
    await expect(page.getByTestId('add-live')).toContainText('월간 캘린더 위젯을 맨 아래에 추가했습니다.');
    await expect(widget(page, 'monthCalendar')).toBeVisible();
    await page.reload();
    await expect(widget(page, 'monthCalendar')).toBeVisible();
  });
  test('BUG-REG-05 Sheet 의 ✕ 에 Focus 가 있어도 Escape 로 닫히고 호출 요소로 Focus 복귀', async ({ page }) => {
    await setup(page, null);
    await openDrawer(page);
    await page.getByRole('dialog', { name: '위젯 추가' }).getByRole('button', { name: /닫기/ }).focus();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: '위젯 추가' })).toHaveCount(0);
    await expect(page.getByTestId('widget-add-open')).toBeFocused();
  });
});
