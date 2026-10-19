import { expect, test, type Page } from '@playwright/test';

// @1-2 대시보드 편집 모드 (3 Viewport). 기준 시각 2026-09-10 (목) 09:30.
const NOW = '2026-09-10T09:30';
const KEY = 'myerp.dashboard.layout.v1';
const widget = (page: Page, id: string) => page.locator(`[data-widget-slot="${id}"]`);
const D = (...items: [string, string, number, number][]) => ({
  schemaVersion: 1,
  desktop: { items: items.map(([id, size, x, y]) => ({ id, size, x, y })) },
  mobile: null,
});
const M = (...items: [string, string][]) => ({ schemaVersion: 1, desktop: null, mobile: { items: items.map(([id, size]) => ({ id, size })) } });
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), KEY);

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
  await expect(page.getByTestId('widget-grid')).toBeVisible();
}
const edit = async (page: Page) => {
  await page.getByRole('button', { name: '대시보드 편집' }).click();
  await expect(page.getByTestId('edit-bar')).toBeVisible();
};
const box = async (loc: ReturnType<typeof widget>) => (await loc.boundingBox())!;

async function dragHandle(page: Page, id: string, to: { x: number; y: number }) {
  const h = widget(page, id).getByTestId('drag-handle');
  const b = (await h.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 10, b.y + b.height / 2 + 10, { steps: 3 });
  await page.mouse.move(to.x, to.y, { steps: 12 });
  return async () => {
    await page.mouse.up();
  };
}
const gridPoint = async (page: Page, col: number, row: number) => {
  const g = (await page.getByTestId('widget-grid').boundingBox())!;
  const colW = (g.width - 16 * 3) / 4;
  return { x: g.x + col * (colW + 16) + 20, y: g.y + row * (112 + 16) + 20 };
};

test.describe('@1-2 edit mode — Desktop', () => {
  // eslint-disable-next-line no-empty-pattern -- Playwright 은 첫 인자에 구조 분해 패턴을 요구한다
  test.beforeEach(({}, info) => {
    test.skip(info.project.name === 'mobile', 'Desktop 편집');
  });

  test('AC01/02 편집 State · KPI 잠금 · 위젯 Header · 본문 잠금', async ({ page }) => {
    await setup(page, null);
    const url = page.url();
    await edit(page);
    expect(page.url()).toBe(url);
    await expect(page.getByTestId('edit-badge')).toHaveText('대시보드 편집 중');
    await expect(page.getByText('끌어서 옮기고, 모서리를 끌어 크기를 바꿉니다')).toBeVisible();
    await expect(page.getByRole('button', { name: '+ 위젯 추가' })).toBeVisible();
    await expect(page.getByRole('button', { name: '기본값으로 초기화' })).toBeVisible();
    await expect(page.getByRole('button', { name: '완료' })).toBeVisible();
    await expect(page.locator('[data-locked="true"]')).toHaveCount(1);
    await expect(page.locator('[data-locked="true"]')).toHaveAttribute('inert', '');
    const mail = widget(page, 'recentMail');
    await expect(mail.getByTestId('size-label')).toHaveText('Medium · 2×2');
    await expect(mail.getByTestId('drag-handle')).toBeVisible();
    await expect(mail.getByTestId('widget-menu-button')).toBeVisible();
    await expect(mail.getByTestId('resize-handle')).toBeVisible();
    // 메모(Wide) 입력 잠금
    await expect(widget(page, 'memo').getByTestId('memo-widget-locked')).toHaveText('편집 중에는 입력할 수 없습니다');
    await expect(widget(page, 'memo').getByTestId('memo-widget-input')).toHaveCount(0);
    // 완료 = 편집 State 만 끝
    await page.getByRole('button', { name: '완료' }).click();
    await expect(page.getByTestId('edit-bar')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '대시보드 편집' })).toBeVisible();
  });

  test('AC03/04/09 본문 드래그 무시 · ≡ 드래그 · Placeholder · Reflow · 저장', async ({ page }) => {
    await setup(page, null);
    await edit(page);
    const before = await box(widget(page, 'recentMail'));
    // 본문 드래그: 아무 일 없음
    await page.mouse.move(before.x + 60, before.y + 100);
    await page.mouse.down();
    await page.mouse.move(before.x - 300, before.y + 100, { steps: 8 });
    await page.mouse.up();
    expect(await stored(page)).toBeNull();

    // ≡ 드래그 중: Floating + Placeholder
    const drop = await dragHandle(page, 'recentMail', await gridPoint(page, 0, 0));
    await expect(page.getByTestId('drag-overlay')).toBeVisible();
    const ph = page.getByTestId('drop-placeholder');
    await expect(ph).toBeVisible();
    const phb = (await ph.boundingBox())!;
    expect(Math.abs(phb.width - before.width)).toBeLessThan(2);
    await drop();
    await expect(page.getByTestId('drop-placeholder')).toHaveCount(0);
    const s = await stored(page);
    const mail = s.desktop.items.find((i: { id: string }) => i.id === 'recentMail');
    const tl = s.desktop.items.find((i: { id: string }) => i.id === 'timeline');
    expect(mail).toMatchObject({ x: 0, y: 0, size: 'M' });
    expect(tl).toMatchObject({ x: 2, y: 0, size: 'M' });
    // 새로고침해도 유지, 편집 State 는 복원 안 됨
    await page.reload();
    await expect(page.getByTestId('widget-grid')).toBeVisible();
    await expect(page.getByTestId('edit-bar')).toHaveCount(0);
    const mb = await box(widget(page, 'recentMail'));
    const tb = await box(widget(page, 'timeline'));
    expect(mb.x).toBeLessThan(tb.x);
  });

  test('AC05 ◢ 리사이즈: 외곽선 · 라벨 · Snap · 주변 Reflow', async ({ page }) => {
    await setup(page, D(['categorySpending', 'M', 0, 0], ['upcomingPayments', 'M', 2, 0]));
    await edit(page);
    const cat = widget(page, 'categorySpending');
    const h = (await cat.getByTestId('resize-handle').boundingBox())!;
    await page.mouse.move(h.x + 10, h.y + 10);
    await page.mouse.down();
    const target = await gridPoint(page, 3, 1);
    await page.mouse.move(target.x + 60, target.y + 60, { steps: 10 });
    await expect(page.getByTestId('resize-outline')).toContainText('Large · 3×2');
    await page.mouse.up();
    const s = await stored(page);
    expect(s.desktop.items.find((i: { id: string }) => i.id === 'categorySpending')).toMatchObject({ size: 'L' });
    expect(s.desktop.items.find((i: { id: string }) => i.id === 'upcomingPayments')).toMatchObject({ size: 'M', x: 0, y: 2 });
  });

  test('AC06/07/14 ⋯ 메뉴: 크기 변경 · 이동 · 제거 + Undo', async ({ page }) => {
    await setup(page, D(['recentMail', 'M', 0, 0], ['memo', 'M', 2, 0]));
    await edit(page);
    await widget(page, 'memo').getByTestId('widget-menu-button').click();
    const menu = page.getByTestId('widget-menu');
    await expect(menu.getByRole('menuitem', { name: /Medium · 2×2/ })).toHaveAttribute('aria-current', 'true');
    await expect(menu.getByRole('menuitem', { name: /Wide · 4×2/ })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: '대시보드에서 제거' })).toBeVisible();
    await expect(menu.getByText('데이터는 지워지지 않고 목록에서 다시 추가할 수 있습니다')).toBeVisible();
    await expect(menu.getByText('위젯 설정')).toHaveCount(0);
    await expect(menu).not.toContainText('삭제');
    await menu.getByRole('menuitem', { name: /Wide · 4×2/ }).click();
    expect((await stored(page)).desktop.items.find((i: { id: string }) => i.id === 'memo')).toMatchObject({ size: 'W' });
    await expect(page.getByTestId('edit-live')).toContainText('메모 위젯 크기를');

    // 한 크기만 지원: 없음(모든 위젯 2종 이상) → 이동 명령
    await widget(page, 'recentMail').getByTestId('widget-menu-button').click();
    await page.getByRole('menuitem', { name: '왼쪽으로 이동' }).isDisabled();
    await page.keyboard.press('Escape');

    await widget(page, 'recentMail').getByTestId('widget-menu-button').click();
    await page.getByRole('menuitem', { name: '대시보드에서 제거' }).click();
    await expect(page.getByTestId('toast')).toContainText('대시보드에서 제거했습니다');
    await expect(widget(page, 'recentMail')).toHaveCount(0);
    // 데이터/모듈은 그대로
    expect((await stored(page)).desktop.items.map((i: { id: string }) => i.id)).toEqual(['memo']);
    await page.getByTestId('toast').getByRole('button', { name: '되돌리기' }).click();
    await expect(widget(page, 'recentMail')).toHaveCount(1);
    expect((await stored(page)).desktop.items.find((i: { id: string }) => i.id === 'recentMail')).toMatchObject({ x: 0, y: 2 });
  });

  test('AC14 접근성 이동 명령 + 키보드 드래그 + aria-live', async ({ page }) => {
    await setup(page, D(['timeline', 'M', 0, 0], ['recentMail', 'M', 2, 0]));
    await edit(page);
    await widget(page, 'recentMail').getByTestId('widget-menu-button').click();
    await page.getByRole('menuitem', { name: '왼쪽으로 이동' }).click();
    const s = await stored(page);
    expect(s.desktop.items.find((i: { id: string }) => i.id === 'recentMail')).toMatchObject({ x: 1, y: 0 });
    await expect(page.getByTestId('edit-live')).toContainText('최근 메일 위젯을');
    // 키보드 드래그: 타임라인(밀려서 0,2)을 오른쪽으로 두 칸 → 놓은 열 유지 + 위로 Compact
    await widget(page, 'timeline').getByTestId('drag-handle').focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Space');
    const s2 = await stored(page);
    expect(s2.desktop.items.find((i: { id: string }) => i.id === 'timeline')).toMatchObject({ x: 2 });
    expect(s2.desktop.items).toHaveLength(2);
    // 겹침 없음
    const [a, b] = s2.desktop.items;
    expect(a.x + 2 <= b.x || b.x + 2 <= a.x || a.y + 2 <= b.y || b.y + 2 <= a.y).toBe(true);
  });

  test('AC08 초기화 Modal · Default 복원 · 편집 유지 · Undo', async ({ page }) => {
    await setup(page, D(['memo', 'W', 0, 0]));
    await edit(page);
    await page.getByRole('button', { name: '기본값으로 초기화' }).click();
    const dlg = page.getByRole('alertdialog');
    await expect(dlg).toContainText('대시보드 배치를 기본값으로 되돌릴까요?');
    await expect(dlg).toContainText('위젯의 위치, 크기 및 숨김 상태가 기본 설정으로 복원됩니다.');
    await expect(dlg).toContainText('메모 · 일정 · 지출 데이터는 그대로 유지됩니다');
    await dlg.getByRole('button', { name: '취소' }).click();
    expect((await stored(page)).desktop.items).toHaveLength(1);
    await page.getByRole('button', { name: '기본값으로 초기화' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '기본값으로 초기화' }).click();
    await expect(page.getByTestId('toast')).toContainText('기본값으로 되돌렸습니다.');
    await expect(page.getByTestId('edit-bar')).toBeVisible();
    expect((await stored(page)).desktop).toBeNull();
    await expect(page.locator('[data-widget-slot]')).toHaveCount(5);
    await page.getByTestId('toast').getByRole('button', { name: '되돌리기' }).click();
    expect((await stored(page)).desktop.items).toEqual([{ id: 'memo', size: 'W', x: 0, y: 0 }]);
  });

  test('AC10 Desktop 편집은 Mobile Layout 에 영향 없음', async ({ page }) => {
    await setup(page, { ...D(['timeline', 'M', 0, 0], ['recentMail', 'M', 2, 0]), mobile: { items: [{ id: 'memo', size: 'compact' }] } });
    await edit(page);
    await widget(page, 'recentMail').getByTestId('widget-menu-button').click();
    await page.getByRole('menuitem', { name: '대시보드에서 제거' }).click();
    const s = await stored(page);
    expect(s.mobile.items).toEqual([{ id: 'memo', size: 'compact' }]);
    expect(s.desktop.items).toHaveLength(1);
  });

  test('AC11 손상 Layout → Default 복구 후 정상 저장 · 연속 조작 유효', async ({ page }) => {
    await setup(page, { schemaVersion: 1, desktop: { items: [{ id: 'timeline', size: 'M', x: 0, y: 0 }, { id: 'recentMail', size: 'M', x: 1, y: 0 }] }, mobile: null });
    await expect(page.locator('[data-widget-slot]')).toHaveCount(5);
    await edit(page);
    await widget(page, 'timeline').getByTestId('widget-menu-button').click();
    await page.getByRole('menuitem', { name: /Wide · 4×3/ }).click();
    await widget(page, 'memo').getByTestId('widget-menu-button').click();
    await page.getByRole('menuitem', { name: '대시보드에서 제거' }).click();
    await page.getByTestId('toast').getByRole('button', { name: '되돌리기' }).click();
    const s = await stored(page);
    const items = s.desktop.items as { id: string; size: string; x: number; y: number }[];
    const w = { S: 1, M: 2, L: 3, W: 4 } as Record<string, number>;
    expect(items).toHaveLength(5);
    for (const a of items) expect(a.x + (w[a.size] ?? 0)).toBeLessThanOrEqual(4);
  });

  test('AC15 KPI 는 편집 불가', async ({ page }) => {
    await setup(page, null);
    await edit(page);
    await expect(page.getByTestId('kpi-row').getByTestId('drag-handle')).toHaveCount(0);
    await expect(page.getByTestId('kpi-row').getByTestId('widget-menu-button')).toHaveCount(0);
  });
});

test.describe('@1-2 edit mode — Mobile', () => {
  // eslint-disable-next-line no-empty-pattern -- Playwright 은 첫 인자에 구조 분해 패턴을 요구한다
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'mobile', 'Mobile 편집');
  });

  test('AC12/13 모바일 편집 바 · ≡/⋯ · ◢ 없음 · 메뉴 · 이동 · 비활성', async ({ page }) => {
    await setup(page, M(['timeline', 'standard'], ['recentMail', 'standard'], ['memo', 'compact']));
    await edit(page);
    await expect(page.getByTestId('edit-badge')).toHaveText('편집 중');
    await expect(page.getByRole('button', { name: '+ 위젯 추가' })).toBeVisible();
    await expect(page.getByRole('button', { name: '기본값으로 초기화' })).toBeVisible();
    await expect(page.getByTestId('resize-handle')).toHaveCount(0);
    await expect(page.getByTestId('drag-handle')).toHaveCount(3);

    await widget(page, 'timeline').getByTestId('widget-menu-button').click();
    let menu = page.getByTestId('widget-menu');
    await expect(menu.getByRole('menuitem', { name: '간단히 보기 (Compact)' })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: '자세히 보기 (Standard)' })).toHaveAttribute('aria-current', 'true');
    await expect(menu.getByRole('menuitem', { name: '위로 이동', exact: true })).toBeDisabled();
    await expect(menu.getByRole('menuitem', { name: '맨 위로 이동' })).toBeDisabled();
    await menu.getByRole('menuitem', { name: '맨 아래로 이동' }).click();
    expect((await stored(page)).mobile.items.map((i: { id: string }) => i.id)).toEqual(['recentMail', 'memo', 'timeline']);

    await widget(page, 'timeline').getByTestId('widget-menu-button').click();
    menu = page.getByTestId('widget-menu');
    await expect(menu.getByRole('menuitem', { name: '아래로 이동', exact: true })).toBeDisabled();
    await expect(menu.getByRole('menuitem', { name: '맨 아래로 이동' })).toBeDisabled();
    await menu.getByRole('menuitem', { name: '간단히 보기 (Compact)' }).click();
    expect((await stored(page)).mobile.items.find((i: { id: string }) => i.id === 'timeline').size).toBe('compact');
    // Desktop Layout 은 건드리지 않는다
    expect((await stored(page)).desktop).toBeNull();
  });

  test('AC12 ≡ 드래그: 같은 높이 슬롯 + "여기로 이동" + 저장', async ({ page }) => {
    await setup(page, M(['timeline', 'compact'], ['recentMail', 'compact'], ['memo', 'compact']));
    await edit(page);
    const h = (await widget(page, 'memo').getByTestId('drag-handle').boundingBox())!;
    const first = await box(widget(page, 'timeline'));
    await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
    await page.mouse.down();
    await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2 - 20, { steps: 3 });
    await page.mouse.move(first.x + 40, first.y + 10, { steps: 15 });
    await expect(page.getByTestId('drop-placeholder')).toContainText('여기로 이동');
    await page.mouse.up();
    expect((await stored(page)).mobile.items[0].id).toBe('memo');
  });

  test('AC08 모바일 초기화는 모바일만 Default 로', async ({ page }) => {
    await setup(page, { schemaVersion: 1, desktop: { items: [{ id: 'memo', size: 'W', x: 0, y: 0 }] }, mobile: { items: [{ id: 'memo', size: 'compact' }] } });
    await edit(page);
    await page.getByRole('button', { name: '기본값으로 초기화' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '기본값으로 초기화' }).click();
    const s = await stored(page);
    expect(s.mobile.items.map((i: { id: string }) => i.id)).toEqual(['timeline', 'recentMail', 'categorySpending', 'upcomingPayments', 'memo']);
    expect(s.desktop.items).toHaveLength(1);
  });
});
