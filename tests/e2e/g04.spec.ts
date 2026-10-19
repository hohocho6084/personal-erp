import { expect, test, type Page } from '@playwright/test';

// @G-04 통합 검색 (3 Viewport). 기준 시각 2026-09-16 (수) 10:50. Mail = mail-basic (스터디 발표 자료 공유드립니다, 09-30).
const ev = (id: string, title: string, date: string, extra: Record<string, unknown> = {}) => ({
  id, title, date, allDay: false, startTime: '15:00', endTime: '16:00', exdates: [], createdAt: 't', updatedAt: 't', ...extra,
});
const tx = (id: string, title: string, date: string, amount: number) => ({
  id, type: 'expense', title, amount, categoryId: 'cat_leisure', date, method: 'cash', createdAt: id, updatedAt: 't',
});
const SEED = {
  events: [
    ev('e1', '스터디 모임', '2026-09-02'),
    ev('e2', '스터디 발표', '2026-06-14', { allDay: true, startTime: undefined, endTime: undefined }),
    ev('e3', '스터디 정기', '2026-01-07', { repeat: { freq: 'weekly', weekdays: [3] } }),
    ev('e4', 'Dentist (예약)', '2026-09-20'),
  ],
  transactions: [tx('t1', '스터디 카페', '2026-06-14', 48000), tx('t2', '스터디 카페', '2026-03-02', 120000), tx('t3', '치과', '2026-09-10', 30000)],
};

async function go(page: Page, u: string) {
  await page.evaluate((x) => {
    history.pushState({}, '', x);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, u);
}
async function open(page: Page, url = '/calendar', mail: Record<string, unknown> | null = { connection: 'connected' }) {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(async ([s, n, m]) => {
    await window.__myerp.reset();
    window.__myerp.setNow(n as string);
    await window.__myerp.seed(s as never);
    if (m) (window.__myerp.mail.setState as (p: unknown) => void)(m);
  }, [SEED, '2026-09-16T10:50', mail] as const);
  await go(page, url);
}
const box = (page: Page) => page.getByRole('searchbox', { name: '통합 검색' });
const isMobile = (info: { project: { name: string } }) => info.project.name === 'mobile';
async function typeQuery(page: Page, text: string, mobile: boolean, submit = true) {
  if (mobile && !page.url().includes('/search')) await page.getByRole('button', { name: '통합 검색' }).click();
  await box(page).fill(text);
  if (submit) await box(page).press('Enter');
}
const tab = (page: Page, id: string) => page.getByTestId(`search-tab-${id}`);

test.describe('@G-04 global search', () => {
  test('submit, tabs, groups, rows, expense total (AC01 AC02 AC03)', async ({ page }, info) => {
    await open(page);
    await expect(box(page).or(page.getByRole('button', { name: '통합 검색' }))).toBeVisible();
    await typeQuery(page, '스터디', isMobile(info));
    await expect(page).toHaveURL(/\/search\?q=%EC%8A%A4%ED%84%B0%EB%94%94&scope=all$/);
    await expect(tab(page, 'all')).toHaveText('전체 6');
    await expect(tab(page, 'event')).toHaveText('일정 3');
    await expect(tab(page, 'mail')).toHaveText('메일 1');
    await expect(tab(page, 'tx')).toHaveText('지출 2');
    await expect(page.getByTestId('search-group-일정')).toBeVisible();
    await expect(page.getByTestId('search-group-메일')).toBeVisible();
    await expect(page.getByTestId('search-group-지출')).toBeVisible();
    // 반복 일정 = 시리즈당 1건(가장 가까운 회차 = 오늘 9/16)
    const evs = page.getByTestId('search-event');
    await expect(evs).toHaveCount(3);
    await expect(evs.filter({ hasText: '스터디 정기' })).toHaveCount(1);
    await expect(evs.filter({ hasText: '스터디 정기' })).toContainText('9/16 15:00');
    await expect(evs.filter({ hasText: '스터디 모임' })).toContainText('9/2 15:00');
    await expect(evs.filter({ hasText: '스터디 발표' })).toContainText('6/14 종일');
    await expect(page.getByTestId('search-mail')).toContainText('김지훈');
    await expect(page.getByTestId('search-mail')).toContainText('스터디 발표 자료 공유드립니다');
    const txs = page.getByTestId('search-tx');
    await expect(txs.first()).toContainText('6/14');
    await expect(txs.first()).toContainText('스터디 카페');
    await expect(txs.first()).toContainText('여가');
    await expect(txs.first()).toContainText('₩48,000');
    await expect(page.getByTestId('search-tx-total')).toHaveText(/지출 합계 2건\s*₩168,000/);
    // 탭 = 한 종류만
    await tab(page, 'mail').click();
    await expect(page.getByTestId('search-group-메일')).toBeVisible();
    await expect(page.getByTestId('search-group-일정')).toHaveCount(0);
    await expect(page.getByTestId('search-group-지출')).toHaveCount(0);
    // 지출 1건이면 합계 없음
    await go(page, '/search?q=%EC%B9%98%EA%B3%BC&scope=all');
    await expect(page.getByTestId('search-tx')).toHaveCount(1);
    await expect(page.getByTestId('search-tx-total')).toHaveCount(0);
  });

  test('blank / spaces / IME composing are not submitted (AC01 AC09)', async ({ page }, info) => {
    await open(page);
    const m = isMobile(info);
    if (m) await page.getByRole('button', { name: '통합 검색' }).click();
    await box(page).fill('   ');
    await box(page).press('Enter');
    await box(page).fill('');
    await box(page).press('Enter');
    if (!m) await expect(page).toHaveURL(/\/calendar$/);
    else await expect(page.getByText('검색어를 입력하세요.')).toBeVisible();
    await box(page).fill('스터디');
    await box(page).dispatchEvent('keydown', { key: 'Enter', isComposing: true, keyCode: 229 });
    await page.waitForTimeout(200);
    if (!m) await expect(page).toHaveURL(/\/calendar$/);
    else await expect(page.getByTestId('search-tab-all')).toHaveText('전체 0');
    await box(page).press('Enter');
    await expect(page).toHaveURL(/\/search\?q=/);
    await expect(tab(page, 'all')).toHaveText('전체 6');
  });

  test('matching rules: case-insensitive, special chars, long query, mail visibility (AC04 AC09)', async ({ page }, info) => {
    await open(page);
    const m = isMobile(info);
    await typeQuery(page, 'dENTIST', m);
    await expect(tab(page, 'event')).toHaveText('일정 1');
    await box(page).fill('(');
    await box(page).press('Enter');
    await expect(tab(page, 'event')).toHaveText('일정 1'); // 제목의 '(' 문자 일치
    await box(page).fill('.*');
    await box(page).press('Enter');
    await expect(page.getByText('결과 없음')).toBeVisible();
    await expect(page.getByTestId('search-page')).toBeVisible();
    // 긴 검색어: 잘리지 않음
    const long = '가'.repeat(400);
    await box(page).fill(long);
    await box(page).press('Enter');
    await expect(page.getByText('결과 없음')).toBeVisible();
    await expect.poll(() => page.url()).toContain(encodeURIComponent(long));
    await expect(box(page)).toHaveValue(long);
    // 메일: 7일 지난 읽은 메일은 대상 아님 / 안 읽은 오래된 메일은 대상 (Fixture 기준 시각 9/30)
    await page.evaluate(() => window.__myerp.setNow('2026-09-30T12:00'));
    await box(page).fill('8일 전');
    await box(page).press('Enter');
    await expect(tab(page, 'mail')).toHaveText('메일 0');
    await box(page).fill('전기요금');
    await box(page).press('Enter');
    await expect(tab(page, 'mail')).toHaveText('메일 1');
    // 미연동 = 메일 0건
    await page.evaluate(() => (window.__myerp.mail.setState as (p: unknown) => void)({ connection: 'disconnected' }));
    await expect(tab(page, 'mail')).toHaveText('메일 0');
  });

  test('scope select narrows, × clears and returns (AC06)', async ({ page }, info) => {
    await open(page, '/memo');
    const m = isMobile(info);
    await typeQuery(page, '스터디', m, false);
    await page.getByLabel('검색 범위').selectOption('tx');
    await box(page).press('Enter');
    await expect(page).toHaveURL(/scope=tx/);
    await expect(tab(page, 'all')).toHaveText('전체 2');
    await expect(tab(page, 'event')).toHaveText('일정 0');
    await expect(page.getByTestId('search-group-일정')).toHaveCount(0);
    await page.getByLabel('검색 범위').selectOption('event');
    await expect(page).toHaveURL(/scope=event/);
    await expect(tab(page, 'all')).toHaveText('전체 3');
    await page.getByRole('button', { name: '검색어 지우고 닫기' }).click();
    await expect(page).toHaveURL(/\/memo$/);
    await expect(page.getByTestId('memo-page')).toBeVisible();
  });

  test('result click navigation (AC05)', async ({ page }, info) => {
    await open(page, '/memo');
    await typeQuery(page, '스터디', isMobile(info));
    await expect(tab(page, 'all')).toHaveText('전체 6');
    // 일정 -> 2-4 (결과 Page 위)
    await page.getByTestId('search-event').filter({ hasText: '스터디 모임' }).click();
    const dlg = page.getByRole('dialog', { name: '일정 상세' });
    await expect(dlg).toBeVisible();
    await expect(dlg).toContainText('스터디 모임');
    await page.keyboard.press('Escape');
    await expect(dlg).toHaveCount(0);
    await expect(page).toHaveURL(/\/search\?q=/);
    await expect(page.getByTestId('search-page')).toBeVisible();
    // 메일 -> 3-2
    await page.getByTestId('search-mail').click();
    const md = page.getByRole('dialog', { name: '메일 상세' });
    await expect(md).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(md).toHaveCount(0);
    await expect(page).toHaveURL(/\/search\?q=/);
    // 지출 -> /finance?tx=<id>
    await page.getByTestId('search-tx').first().click();
    await expect(page).toHaveURL(/\/finance\?tx=t1$/);
    await expect(page.getByTestId('finance-list')).toBeVisible();
  });

  test('period control (AC07)', async ({ page }, info) => {
    await open(page);
    await typeQuery(page, '스터디', isMobile(info));
    await expect(page.getByLabel('기간')).toHaveValue('all');
    await page.getByLabel('기간').selectOption('month');
    await expect(page).toHaveURL(/period=month/);
    await expect(tab(page, 'all')).toHaveText('전체 3'); // 일정 2(모임 9/2, 정기 9/16) + 메일 1
    await expect(tab(page, 'event')).toHaveText('일정 2');
    await expect(tab(page, 'tx')).toHaveText('지출 0');
    await page.getByLabel('기간').selectOption('all');
    await expect(tab(page, 'all')).toHaveText('전체 6');
  });

  test('empty and loading (AC08)', async ({ page }, info) => {
    await open(page, '/calendar', { connection: 'connected', delayMs: 1500 });
    await typeQuery(page, '스터디', isMobile(info));
    await expect(page.getByTestId('search-loading')).toBeVisible();
    await expect(page.getByTestId('search-tab-all')).toBeVisible(); // 구조 유지
    await expect(page.getByTestId('search-loading')).toHaveCount(0, { timeout: 5000 });
    await box(page).fill('zzz-없는-검색어');
    await box(page).press('Enter');
    await expect(page.getByText('결과 없음')).toBeVisible();
    await expect(tab(page, 'all')).toHaveText('전체 0');
  });

  test('URL restores query / scope / tab / period on reload (AC11)', async ({ page }) => {
    await open(page, '/search?q=%EC%8A%A4%ED%84%B0%EB%94%94&scope=all&tab=tx&period=all');
    await expect(tab(page, 'tx')).toHaveAttribute('aria-selected', 'true');
    await page.reload();
    await page.waitForFunction(() => '__myerp' in window);
    await expect(box(page)).toHaveValue('스터디');
    await expect(tab(page, 'tx')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('search-tx')).toHaveCount(2);
    await expect(page.getByTestId('search-group-일정')).toHaveCount(0);
    await page.getByLabel('기간').selectOption('month');
    await page.reload();
    await expect(page.getByLabel('기간')).toHaveValue('month');
    await expect(page.getByLabel('검색 범위')).toHaveValue('all');
    await expect(tab(page, 'tx')).toHaveAttribute('aria-selected', 'true');
  });

  test('responsive layout and touch targets (AC10)', async ({ page }, info) => {
    await open(page);
    await typeQuery(page, '스터디', isMobile(info));
    await expect(tab(page, 'all')).toHaveText('전체 6');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (isMobile(info)) {
      for (const loc of [box(page), page.getByLabel('검색 범위'), page.getByLabel('기간'), tab(page, 'event'), page.getByTestId('search-event').first(), page.getByRole('button', { name: '검색어 지우고 닫기' })]) {
        const b = (await loc.boundingBox())!;
        expect(b.height).toBeGreaterThanOrEqual(43.5);
      }
      await expect(page.getByRole('banner').getByRole('button', { name: '통합 검색' })).toBeVisible();
      await expect(page.getByRole('banner').getByRole('searchbox')).toHaveCount(0);
    } else {
      await expect(page.getByRole('banner').getByRole('searchbox', { name: '통합 검색' })).toBeVisible();
    }
  });
});
