import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// @2-1 Calendar 월 뷰 / 일 뷰 (3 Viewport). 기준 시각 2026-09-16 09:30
type Fx = 'calendar-basic' | 'calendar-recurring' | 'calendar-dense';

async function open(page: Page, url: string, fixtures: Fx[] = [], now = '2026-09-16T09:30') {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(
    async ([n, fx]) => {
      await window.__myerp.reset();
      window.__myerp.setNow(n as string);
      for (const f of fx as string[]) await window.__myerp.seedFixture(f as never);
    },
    [now, fixtures] as const,
  );
  // 새로고침하면 시계가 초기화되므로, setNow 이후에는 앱 안에서 Route 를 이동한다.
  await page.evaluate((u) => {
    history.pushState({}, '', u);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, url);
}
const isMobile = (info: { project: { name: string } }) => info.project.name === 'mobile';
const selector = (page: Page) => page.locator('[data-date-selector]');

test.describe('@2-1 month view', () => {
  test('header, weekday order, today cell, no filter (AC01-03)', async ({ page }, info) => {
    await open(page, '/calendar', ['calendar-basic']);
    await expect(selector(page)).toContainText(isMobile(info) ? '2026. 9' : '2026년 9월');
    for (const n of ['이전 월', '다음 월']) await expect(page.getByRole('button', { name: n })).toBeVisible();
    await expect(page.getByRole('button', { name: '오늘', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '+ 일정' })).toBeVisible();
    await expect(page.getByRole('button', { name: /필터/ })).toHaveCount(0);
    await expect(page.getByRole('columnheader')).toHaveText(['월', '화', '수', '목', '금', '토', '일']);
    const today = page.locator('[data-date="2026-09-16"]');
    await expect(today).toHaveAttribute('data-today', 'true');
    expect(await today.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('2px');
    // 다른 달: 오늘 표시 없음
    await page.getByRole('button', { name: '다음 월' }).click();
    await expect(page).toHaveURL(/month=2026-10/);
    await expect(page.locator('[data-today]')).toHaveCount(0);
    // 일요일 시작
    await page.evaluate(() => window.__myerp.settings.setWeekStart('sun'));
    await expect(page.getByRole('columnheader').first()).toHaveText('일');
  });

  test('prev/next/today/picker (AC04-06)', async ({ page }, info) => {
    await open(page, '/calendar', ['calendar-basic']);
    await page.getByRole('button', { name: '이전 월' }).click();
    await expect(page).toHaveURL(/\/calendar\?month=2026-08$/);
    await selector(page).click();
    const dlg = page.getByRole('dialog', { name: '연·월 선택' });
    await expect(dlg).toBeVisible();
    await expect(selector(page)).toHaveAttribute('aria-expanded', 'true');
    if (!isMobile(info)) await expect(selector(page)).toContainText('▴');
    await dlg.getByRole('button', { name: '다음 연도' }).click();
    await expect(page).toHaveURL(/month=2026-08/); // 연도 이동만으로 월 뷰는 바뀌지 않음
    await expect(dlg.getByTestId('today-month-dot')).toHaveCount(0); // 2027에는 점 없음
    await dlg.getByRole('button', { name: '이전 연도' }).click();
    await expect(dlg.getByTestId('today-month-dot')).toHaveCount(1);
    await dlg.getByRole('button', { name: '11월' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/month=2026-11$/);
    await page.getByRole('button', { name: '오늘', exact: true }).click();
    await expect(page).toHaveURL(/month=2026-09$/);
    await expect(page.locator('[data-date="2026-09-16"]')).toHaveAttribute('data-today', 'true');
    if (!isMobile(info)) {
      await selector(page).click();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await selector(page).click();
      await page.mouse.click(5, 400);
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
  });

  test('preview limit, all-day vs timed, + n개 더, count/legend (AC07-09, AC11)', async ({ page }, info) => {
    test.skip(isMobile(info), 'Mobile 은 Dot 표기');
    await open(page, '/calendar?month=2026-09', ['calendar-dense', 'calendar-basic']);
    const cell = page.locator('[data-date="2026-09-16"]');
    await expect(cell.locator('[data-preview]')).toHaveCount(3);
    await expect(cell.getByText('+ 2개 더')).toBeVisible();
    const h1 = (await cell.boundingBox())!.height;
    const h2 = (await page.locator('[data-date="2026-09-02"]').boundingBox())!.height;
    expect(h1).toBe(h2);
    const d5 = page.locator('[data-date="2026-09-05"]');
    await expect(d5.locator('[data-preview="allday"]')).toHaveText('종일 · 회사 창립기념일');
    await expect(d5.locator('[data-preview="timed"]').first()).toContainText('09:00 팀 회의');
    await expect(page.getByTestId('month-count')).toHaveText('9월 일정 20건');
    await expect(page.getByText('시간 일정', { exact: true })).toBeVisible();
    await expect(page.getByText('종일', { exact: true })).toBeVisible();
    // ＋ 는 Hover 에서만 보이고, 본문 클릭은 일 뷰로
    const plus = cell.getByRole('button', { name: /일정 추가/ });
    await expect(plus).toHaveCSS('opacity', '0');
    await cell.hover();
    await expect(plus).toHaveCSS('opacity', '1');
    await cell.getByText('+ 2개 더').click();
    await expect(page).toHaveURL(/\/calendar\/day\/2026-09-16$/);
  });

  test('selection kept via day view, cleared on month move, adjacent date (AC10, AC23)', async ({ page }) => {
    await open(page, '/calendar?month=2026-09', ['calendar-basic']);
    // DEV-2-3: Preview 는 상세로 연결되므로 Cell 빈 영역(좌상단)을 눌러 일 뷰로 간다
    await page.getByRole('button', { name: /^9월 5일 토요일, 일정/ }).click({ position: { x: 3, y: 3 } });
    await expect(page).toHaveURL(/\/calendar\/day\/2026-09-05$/);
    await page.getByRole('link', { name: '‹ 월간 보기' }).click();
    await expect(page).toHaveURL(/month=2026-09&sel=2026-09-05/);
    const c = page.locator('[data-date="2026-09-05"]');
    await expect(c).toHaveAttribute('data-selected', 'true');
    expect(await c.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('dashed');
    await page.getByRole('button', { name: '다음 월' }).click();
    await expect(page.locator('[data-selected]')).toHaveCount(0);
    await page.getByRole('button', { name: '이전 월' }).click();
    // 이전/다음 달 날짜 -> 그 달로 이동 + 선택
    await page.getByRole('button', { name: /^10월 1일 목요일, 일정/ }).click();
    await expect(page).toHaveURL(/month=2026-10&sel=2026-10-01/);
    await expect(page.locator('[data-date="2026-10-01"]')).toHaveAttribute('data-selected', 'true');
  });

  test('recurring counts and boundaries (AC14-15)', async ({ page }) => {
    await open(page, '/calendar?month=2026-09', ['calendar-recurring']);
    await expect(page.getByTestId('month-count')).toHaveText('9월 일정 16건');
    const count = (d: string) => page.locator(`[data-date="${d}"] button[data-cell]`);
    await expect(count('2026-09-03')).toHaveAttribute('aria-label', /일정 1건/); // 스탠드업 exdate 제외, 월목 운동만
    await expect(count('2026-09-08')).toHaveAttribute('aria-label', /일정 0건/); // until(9/7) 이후
    await expect(count('2026-09-30')).toHaveAttribute('aria-label', /일정 1건/); // 월말 정산
    await page.goto('/calendar?month=2026-02');
    await expect(count('2026-02-28')).toHaveAttribute('aria-label', /일정 2건/); // 월말 정산(평년 2월 말일) + 2/29 -> 2/28
    await page.goto('/calendar?month=2028-02');
    await expect(count('2028-02-29')).toHaveAttribute('aria-label', /일정 2건/); // 윤년 2/29
    await page.goto('/calendar?month=2026-12');
    await page.getByRole('button', { name: '다음 월' }).click();
    await expect(page).toHaveURL(/month=2027-01/);
    await expect(selector(page)).toContainText('2027');
  });

  test('empty state and loading skeleton (AC12-13)', async ({ page }) => {
    await open(page, '/calendar');
    await expect(page.getByText('아직 등록된 일정이 없습니다')).toBeVisible();
    await expect(page.getByRole('button', { name: '+ 첫 일정 추가' })).toBeVisible();
    await expect(page.getByTestId('month-grid')).toBeVisible();
    await page.evaluate(() => window.__myerp.fault.set({ target: 'events.read', mode: 'delay', ms: 1500 }));
    await page.getByRole('button', { name: '다음 월' }).click();
    await expect(page.getByTestId('month-grid')).toHaveAttribute('aria-busy', 'true');
    await expect(page.locator('[data-skeleton]').first()).toBeVisible();
    await expect(page.getByText('불러오는 중…')).toHaveCount(0);
    await expect(selector(page)).toBeEnabled();
    await expect(page.getByRole('button', { name: '이전 월' })).toBeEnabled();
    await expect(page.getByTestId('month-grid')).toHaveAttribute('aria-busy', 'false', { timeout: 5000 });
  });

  test('mobile dots / desktop titles (AC16)', async ({ page }, info) => {
    await open(page, '/calendar?month=2026-09', ['calendar-dense', 'calendar-basic']);
    if (!isMobile(info)) {
      await expect(page.locator('[data-marks]')).toHaveCount(0);
      return;
    }
    await expect(page.locator('[data-date="2026-09-16"] [data-marks=count]')).toHaveText('5');
    await expect(page.locator('[data-date="2026-09-17"] [data-marks=dots]')).toHaveText('•••');
    await expect(page.locator('[data-date="2026-09-11"] [data-marks=dots]')).toHaveText('▪');
    await expect(page.locator('[data-date="2026-09-16"]')).not.toContainText('일정 A');
    const box = await page.locator('[data-date="2026-09-16"] button[data-cell]').boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await selector(page).click();
    const sheet = page.getByRole('dialog', { name: '연·월 선택' });
    await expect(sheet).toBeVisible();
    await sheet.getByRole('button', { name: '3월' }).click();
    await expect(page).toHaveURL(/month=2026-03/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('URL month persists on reload, invalid falls back (AC24)', async ({ page }) => {
    await open(page, '/calendar?month=2026-11', ['calendar-basic']);
    await page.reload();
    await expect(page).toHaveURL(/month=2026-11/);
    await page.waitForFunction(() => '__myerp' in window);
    await expect(page.locator('[data-date="2026-11-15"]')).toBeVisible();
    for (const bad of ['/calendar?month=2026-13', '/calendar?month=abc']) {
      await page.goto(bad);
      await expect(page.locator('[data-date="2026-09-16"], [data-date]').first()).toBeVisible();
      await expect(page.getByRole('heading', { name: '페이지를 찾을 수 없습니다' })).toHaveCount(0);
    }
    await page.goto('/calendar/day/2026-13-01');
    await expect(page.getByTestId('timeline')).toBeVisible();
    await page.goto('/calendar/day/abc');
    await expect(page.getByTestId('timeline')).toBeVisible();
  });

  test('keyboard grid navigation and a11y (AC25)', async ({ page }, info) => {
    test.skip(isMobile(info), '키보드 이동은 Desktop/Tablet');
    await open(page, '/calendar?month=2026-09', ['calendar-basic']);
    const cell = page.getByRole('button', { name: /^9월 16일 수요일, 일정/ });
    await cell.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('button', { name: /^9월 17일 목요일, 일정/ })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('button', { name: /^9월 24일 목요일, 일정/ })).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('button', { name: /^9월 16일 수요일, 일정/ })).toBeFocused();
    await expect(page.getByRole('button', { name: /^9월 5일 토요일, 일정 6건/ })).toBeVisible();
    await page.getByRole('button', { name: /^9월 5일 토요일, 일정/ }).focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/calendar\/day\/2026-09-05$/);
    // Focus ring
    await page.goBack();
    await selector(page).focus();
    await page.keyboard.press('Tab'); // 키보드 Focus 로 :focus-visible 활성
    await selector(page).focus();
    const outline = await selector(page).evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe('none');
  });
});

test.describe('@2-1 day view', () => {
  test('header, timeline, all-day area (AC17)', async ({ page }, info) => {
    await open(page, '/calendar/day/2026-09-05', ['calendar-basic']);
    await expect(selector(page)).toContainText(isMobile(info) ? '9월 5일' : '9월 5일 금요일'.replace('금', '토'));
    for (const n of ['이전 날짜', '다음 날짜']) await expect(page.getByRole('button', { name: n })).toBeVisible();
    await expect(page.getByRole('button', { name: '+ 일정' })).toBeVisible();
    await expect(page.getByRole('link', { name: '‹ 월간 보기' })).toBeVisible();
    await expect(page.getByTestId('day-count')).toHaveText('일정 6건');
    await expect(page.getByTestId('allday-area')).toContainText('회사 창립기념일');
    const labels = page.locator('[data-hour-label]');
    await expect(labels).toHaveCount(24);
    expect(await labels.first().evaluate((el) => getComputedStyle(el).fontFamily)).toContain('Space Mono');
    expect(await labels.first().evaluate((el) => getComputedStyle(el).textAlign)).toBe('left');
    // 06:00 부터 보이고 00:00-06:00 은 스크롤로 도달
    const top = await page.getByTestId('timeline').evaluate((el) => el.scrollTop);
    expect(top).toBeGreaterThan(300);
    await page.getByTestId('timeline').evaluate((el) => (el.scrollTop = 0));
    await expect(labels.first()).toBeInViewport();
  });

  test('navigation: arrows, picker, return to month (AC18, AC23)', async ({ page }) => {
    await open(page, '/calendar/day/2026-09-05', ['calendar-basic']);
    await page.getByRole('button', { name: '다음 날짜' }).click();
    await expect(page).toHaveURL(/day\/2026-09-06$/);
    await page.getByRole('button', { name: '이전 날짜' }).click();
    await page.getByRole('button', { name: '이전 날짜' }).click();
    await expect(page).toHaveURL(/day\/2026-09-04$/);
    await selector(page).click();
    const dlg = page.getByRole('dialog', { name: '날짜 선택' });
    await expect(dlg).toBeVisible();
    await expect(dlg.getByRole('button', { name: '오늘로' })).toBeVisible();
    await dlg.getByRole('button', { name: '2026년 9월 23일' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/day\/2026-09-23$/);
    await page.getByRole('button', { name: '오늘', exact: true }).click();
    await expect(page).toHaveURL(/day\/2026-09-16$/);
    await page.getByRole('link', { name: '‹ 월간 보기' }).click();
    await expect(page).toHaveURL(/month=2026-09&sel=2026-09-16/);
    await expect(page.locator('[data-date="2026-09-16"]')).toHaveAttribute('data-selected', 'true');
  });

  test('now line only today and scrolled into view (AC19)', async ({ page }) => {
    await open(page, '/calendar/day/2026-09-05', ['calendar-basic']);
    await expect(page.getByTestId('now-line')).toHaveCount(0);
    await page.getByRole('button', { name: '오늘', exact: true }).click();
    const line = page.getByTestId('now-line');
    await expect(line).toBeInViewport();
    await expect(line).toHaveClass(/border-red-600/);
  });

  test('overlap: desktop 2 columns + "+n", mobile stack (AC20)', async ({ page }, info) => {
    await open(page, '/calendar/day/2026-09-17', ['calendar-dense']);
    const cards = page.locator('[data-event-card]');
    if (isMobile(info)) {
      await expect(cards).toHaveCount(3);
      await expect(page.locator('[data-more]')).toHaveCount(0);
      const tops = await cards.evaluateAll((els) => els.map((e) => (e as HTMLElement).offsetTop));
      expect(new Set(tops).size).toBe(3);
    } else {
      await expect(cards).toHaveCount(2);
      await expect(page.locator('[data-more]')).toHaveText('+1');
      const lefts = await cards.evaluateAll((els) => els.map((e) => (e as HTMLElement).offsetLeft));
      expect(new Set(lefts).size).toBe(2);
    }
  });

  test('empty gap text and empty day (AC21-22)', async ({ page }, info) => {
    await open(page, '/calendar/day/2026-09-05', ['calendar-basic']);
    await expect(page.getByText(isMobile(info) ? '비어 있음 — 탭해 추가' : '비어 있음 — 클릭해 추가').first()).toBeAttached();
    expect(await page.locator('[data-gap]').first().evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('dashed');
    await page.goto('/calendar/day/2026-09-09');
    await expect(page.getByText('이 날에는 예정된 일정이 없습니다')).toBeVisible();
    await expect(page.locator('[data-hour-label]')).toHaveCount(24);
    await expect(page.getByRole('button', { name: '+ 일정 추가' })).toBeVisible();
  });

  test('axe: month and day (Serious/Critical 0)', async ({ page }) => {
    for (const url of ['/calendar?month=2026-09', '/calendar/day/2026-09-05']) {
      await open(page, url, ['calendar-basic', 'calendar-dense']);
      await expect(page.locator('[data-date], [data-hour-label]').first()).toBeVisible();
      const res = await new AxeBuilder({ page }).analyze();
      const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(bad.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 160)}`)).toEqual([]);
    }
  });
});
