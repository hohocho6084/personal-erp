import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// @G-01 Shell smoke (3 Viewport). project 이름 = desktop | tablet | mobile
const ROUTES = [
  '/', '/search?q=a', '/calendar', '/calendar/day/2026-09-01', '/mail', '/finance', '/finance/budget',
  '/finance/recurring', '/finance/reports', '/settings/integrations', '/settings/general', '/settings/data', '/memo',
];

async function ready(page: Page, url = '/') {
  await page.goto(url);
  await page.waitForFunction(() => '__myerp' in window);
}

test.describe('@G-01 navigation', () => {
  test('sidebar / rail / bottom nav per viewport', async ({ page }, info) => {
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await ready(page);
    const p = info.project.name;
    if (p === 'desktop') {
      const nav = page.getByRole('navigation', { name: '주 메뉴' });
      await expect(nav.getByRole('link')).toHaveText([/대시보드$/, /캘린더$/, /메일$/, /가계부$/, /메모·할 일$/, /설정$/, /연동 예정Gmail · Google 캘린더/]);
      await expect(nav.getByRole('link', { name: '대시보드' })).toHaveAttribute('aria-current', 'page');
      await expect(page.getByTestId('integration-box')).toContainText('연동 예정');
      await page.getByTestId('integration-box').click();
      await expect(page).toHaveURL(/\/settings\/integrations$/);
      for (const [name, url] of [['캘린더', '/calendar'], ['메일', '/mail'], ['가계부', '/finance'], ['메모·할 일', '/memo'], ['설정', '/settings/integrations'], ['대시보드', '/']] as const) {
        await nav.getByRole('link', { name, exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`${url.replace(/\//g, '\\/')}$`));
      }
      await expect(page.getByRole('navigation', { name: '하단 메뉴' })).toHaveCount(0);
    } else if (p === 'tablet') {
      const nav = page.getByRole('navigation', { name: '주 메뉴' });
      expect((await nav.boundingBox())!.width).toBeLessThan(80);
      for (const n of ['대시보드', '캘린더', '메일', '가계부', '메모·할 일', '설정']) await expect(nav.getByRole('link', { name: n })).toBeVisible();
      await expect(page.getByTestId('integration-box')).toHaveCount(0);
      await expect(page.getByRole('navigation', { name: '하단 메뉴' })).toHaveCount(0);
    } else {
      const bn = page.getByRole('navigation', { name: '하단 메뉴' });
      await expect(bn.locator('a,button')).toHaveText([/대시보드/, /캘린더/, /＋/, /가계부/, /더보기/]);
      await expect(bn.getByRole('button', { name: '빠른 등록' })).toBeVisible();
      await expect(page.getByRole('navigation', { name: '주 메뉴' })).toHaveCount(0);
      await bn.getByRole('button', { name: /더보기/ }).click();
      const sheet = page.getByRole('dialog', { name: '더보기' });
      for (const t of ['메모·할 일', '메일', '설정', '연동 상태']) await expect(sheet.getByRole('link', { name: t })).toBeVisible();
      await sheet.getByRole('link', { name: '메일' }).click();
      await expect(page).toHaveURL(/\/mail$/);
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });

  test('topbar slots and tabs', async ({ page }, info) => {
    await ready(page);
    if (info.project.name === 'mobile') {
      await expect(page.getByRole('banner').getByRole('button', { name: '통합 검색' })).toBeVisible();
      await expect(page.getByRole('banner').getByRole('button', { name: '알림' })).toBeVisible();
    } else {
      await expect(page.getByRole('banner').getByRole('searchbox', { name: '통합 검색' })).toBeVisible();
      await expect(page.getByRole('banner').getByRole('button', { name: '알림' })).toBeVisible();
      await expect(page.getByRole('banner').getByRole('button', { name: '+ 빠른 등록' })).toBeVisible();
    }
    await page.goto('/finance');
    const tabs = page.getByRole('navigation', { name: '가계부 탭' });
    await expect(tabs.getByRole('link')).toHaveText(['거래', '예산 현황', '예정 결제', '리포트']);
    await tabs.getByRole('link', { name: '리포트' }).click();
    await expect(page).toHaveURL(/\/finance\/reports$/);
    await page.goto('/settings');
    await expect(page).toHaveURL(/\/settings\/integrations$/);
    const st = page.getByRole('navigation', { name: '설정 탭' });
    await expect(st.getByRole('link')).toHaveText(['연동', '일반', '데이터 관리']);
  });

  test('NotFound and every route renders without console errors', async ({ page }) => {
    test.slow(); // 17개 route 순차 goto
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/no/such/page');
    await expect(page.getByRole('heading', { name: '페이지를 찾을 수 없습니다' })).toBeVisible();
    await page.getByRole('link', { name: '대시보드로 이동' }).click();
    await expect(page).toHaveURL(/localhost:5173\/$/);
    for (const r of ROUTES) {
      await page.goto(r);
      // 캘린더(2-1 / 2-2)는 DEV-2-1에서 구현되어 placeholder 가 아니다.
      if (r.startsWith('/calendar')) await expect(page.getByRole('region', { name: /월 뷰|일 뷰/ })).toBeVisible();
      else if (r === '/finance') await expect(page.getByTestId('finance-list')).toBeVisible(); // 4-1 은 DEV-4-1 에서 구현
      else if (r === '/finance/budget') await expect(page.getByTestId('budget-page')).toBeVisible(); // 4-2 는 DEV-4-2 에서 구현
      else if (r === '/finance/recurring') await expect(page.getByTestId('recurring-page')).toBeVisible(); // 4-5 는 DEV-4-5 에서 구현
      else if (r === '/finance/reports') await expect(page.getByRole('heading', { level: 1, name: '리포트' })).toBeVisible(); // 4-4 는 DEV-4-4 에서 구현 (기존 g01 미갱신 보정)
      else if (r === '/mail') await expect(page.getByTestId('mail-page')).toBeVisible(); // 3-1 은 DEV-3-1 에서 구현
      else if (r === '/settings/integrations') await expect(page.getByTestId('integrations-page')).toBeVisible(); // 5-1 은 DEV-5-1 에서 구현
      else if (r === '/memo') await expect(page.getByTestId('memo-page')).toBeVisible(); // 6-1 은 DEV-6-1 에서 구현
      else if (r.startsWith('/search')) await expect(page.getByTestId('search-page')).toBeVisible(); // 1-1-4 는 DEV-G-04 에서 구현
      else if (r === '/settings/general') await expect(page.getByTestId('general-page')).toBeVisible(); // 5-2 는 DEV-5-2 에서 구현
      else if (r === '/settings/data') await expect(page.getByTestId('data-page')).toBeVisible(); // 5-3 은 DEV-5-3 에서 구현
      else if (r === '/') await expect(page.getByTestId('dashboard-page')).toBeVisible(); // 1-1 은 DEV-1-1 에서 구현
      else await expect(page.getByTestId('route-placeholder')).toBeVisible();
    }
    await page.goto('/calendar/day/2026-09-01');
    await expect(page.getByRole('button', { name: /필터/ })).toHaveCount(0);
    await page.goto('/calendar/filter');
    await expect(page.getByRole('heading', { name: '페이지를 찾을 수 없습니다' })).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe('@G-01 overlay', () => {
  test('modal / drawer / sheet+confirm', async ({ page }, info) => {
    const mobile = info.project.name === 'mobile';
    await ready(page);
    const opener = page.getByRole('link', { name: '대시보드' }).first();
    await opener.focus();
    // Modal (mobile -> Sheet)
    await page.evaluate(() => window.__myerp.overlay.open('modal', '모달'));
    const dlg = page.getByRole('dialog', { name: '모달' });
    await expect(dlg).toBeVisible();
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(dlg).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('href'))).toBe('/');
    await page.evaluate(() => window.__myerp.overlay.open('modal', '모달'));
    await page.getByTestId('backdrop').click({ position: { x: 5, y: 5 } });
    await expect(page.getByRole('dialog')).toHaveCount(0);
    // Drawer
    await page.evaluate(() => window.__myerp.overlay.open('drawer', '드로어'));
    const d = page.getByRole('dialog', { name: mobile ? '드로어' : '드로어' });
    await expect(d).toBeVisible();
    if (!mobile) {
      await expect(page.getByTestId('backdrop')).toHaveCount(0);
      const w = (await d.boundingBox())!.width;
      expect(Math.round(w)).toBe(info.project.name === 'desktop' ? 352 : Math.round(Math.min(352, 900 * 0.8)));
      // 뒤 Page 조작 가능
      await page.getByRole('searchbox', { name: '통합 검색' }).fill('abc');
      await expect(page.getByRole('searchbox', { name: '통합 검색' })).toHaveValue('abc');
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
    } else {
      await expect(page.getByTestId('backdrop')).toHaveCount(1);
      await page.getByRole('button', { name: '닫기' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    }
    // Sheet + Confirm
    await page.evaluate(() => window.__myerp.overlay.open('sheet', '시트'));
    await page.evaluate(() => window.__myerp.overlay.confirm('삭제할까요?'));
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await expect(page.locator('[data-overlay=sheet]')).toHaveAttribute('data-dimmed', 'true');
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role=alertdialog]'))).toBe(true);
    await page.getByRole('button', { name: '취소' }).click();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(page.getByRole('dialog', { name: '시트' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});

test.describe('@G-01 toast', () => {
  test('single slot and undo 5s expiry', async ({ page }) => {
    await ready(page);
    await page.evaluate(() => window.__myerp.toast.undo('첫째 삭제'));
    await expect(page.getByTestId('toast')).toContainText('첫째 삭제');
    await expect(page.getByRole('button', { name: '되돌리기' })).toBeVisible();
    await page.evaluate(() => window.__myerp.toast.undo('둘째 삭제'));
    await expect(page.getByTestId('toast')).toHaveCount(1);
    await expect(page.getByTestId('toast')).toContainText('둘째 삭제');
    await page.waitForTimeout(4000);
    await expect(page.getByTestId('toast')).toHaveCount(1);
    await expect(page.getByTestId('toast')).toHaveCount(0, { timeout: 2500 });
  });
});

test.describe('@G-01 tokens, fonts, storage, hooks', () => {
  test('density token and self-hosted fonts (no external requests)', async ({ page }) => {
    const external: string[] = [];
    page.on('request', (r) => {
      const u = new URL(r.url());
      if (!['localhost', '127.0.0.1'].includes(u.hostname) && u.protocol.startsWith('http')) external.push(r.url());
    });
    await ready(page);
    const v = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      return [cs.getPropertyValue('--row-min-h').trim(), cs.getPropertyValue('--row-pad-y').trim()];
    });
    expect(v).toEqual(['26px', '3px']);
    await page.evaluate(() => document.fonts.load('300 28px "Noto Serif KR Variable"', '대시보드'));
    await page.evaluate(() => document.fonts.load('400 14px "Space Mono"', '0123'));
    const faces = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family));
    expect(faces.join(' ')).toMatch(/Pretendard/);
    expect(faces.join(' ')).toMatch(/Noto Serif KR/);
    expect(faces.join(' ')).toMatch(/Space Mono/);
    expect(external).toEqual([]);
  });

  test('dexie persists after reload; test hook now/reset/fault', async ({ page }) => {
    await ready(page);
    await page.evaluate(() => window.__myerp.reset());
    await page.evaluate(() => window.__myerp.seed({
      events: [{ id: 'e1', title: 'a', date: '2026-09-01', allDay: true, exdates: [], createdAt: 't', updatedAt: 't' }],
      memos: [{ id: 'm1', body: 'a', isTask: false, done: false, createdAt: 't', updatedAt: 't' }],
      transactions: [{ id: 't1', type: 'expense', title: 'a', amount: 1, categoryId: 'cat_food', date: '2026-09-01', method: 'cash', createdAt: 't', updatedAt: 't' }],
      categories: [{ id: 'c1', name: 'x', createdAt: 't' }],
      budgets: [{ effectiveMonth: '2026-09', amount: 100 }],
      recurringRules: [{ id: 'r1', title: 'a', amount: 1, categoryId: 'c1', method: 'cash', freq: 'monthly', startDate: '2026-09-01', createdAt: 't' }],
      receipts: [{ id: 'x1', blob: new Blob(['a']), mime: 'image/png', name: 'a', size: 1, createdAt: 't' }],
    }));
    await page.reload();
    await page.waitForFunction(() => '__myerp' in window);
    const counts = await page.evaluate(async () => {
      const h = window.__myerp;
      return Object.fromEntries(await Promise.all(h.tables.map(async (t) => [t, (await h.dump(t as never)).length])));
    });
    expect(Object.keys(counts).sort()).toEqual(['budgets', 'categories', 'events', 'memos', 'receipts', 'recurringRules', 'transactions']);
    expect(Object.values(counts)).toEqual(Array(7).fill(1));
    // fault
    const failed = await page.evaluate(async () => {
      window.__myerp.fault.set({ target: 'transactions.write', mode: 'fail' });
      try { await window.__myerp.writeTx(); return false; } catch { return true; }
    });
    expect(failed).toBe(true);
    await page.evaluate(() => window.__myerp.reset());
    // weekStart default
    expect(await page.evaluate(() => localStorage.getItem('myerp.settings.v1'))).toBeNull();
  });

  test('setNow / reset changes clock', async ({ page }) => {
    await ready(page);
    await page.evaluate(() => window.__myerp.setNow('2026-09-01T09:00'));
    expect(await page.evaluate(() => window.__myerp.nowStr())).toBe('2026-09-01');
    await page.evaluate(() => window.__myerp.reset());
    const [hook, real] = await page.evaluate(() => {
      const d = new Date();
      const p = (n: number) => String(n).padStart(2, '0');
      return [window.__myerp.nowStr(), `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`];
    });
    expect(hook).toBe(real);
  });

  test('weekStart syncs across tabs', async ({ page, context }) => {
    await ready(page);
    const page2 = await context.newPage();
    await ready(page2);
    await page2.evaluate(() => window.__myerp.settings.setWeekStart('sun'));
    await expect.poll(() => page.evaluate(() => window.__myerp.settings.get())).toBe('sun');
    await page.evaluate(() => window.__myerp.reset());
  });
});

test.describe('@G-01 a11y', () => {
  test('landmarks and axe', async ({ page }) => {
    await ready(page);
    await expect(page.locator('header')).toHaveCount(1);
    await expect(page.locator('nav').first()).toBeVisible();
    await expect(page.locator('main')).toHaveCount(1);
    // placeholder 가 남은 route(설정 데이터 DEV-5-3 전까지) + 구현된 1-1 · 5-2 는 자체 testid
    for (const [r, testId] of [['/', 'dashboard-page'], ['/settings/data', 'data-page'], ['/settings/general', 'general-page']]) {
      await page.goto(r);
      await expect(page.getByTestId(testId)).toBeVisible();
      const res = await new AxeBuilder({ page }).analyze();
      const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(bad.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
    }
  });
});
