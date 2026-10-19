import { expect, test, type Page } from '@playwright/test';

// @1-1-W 대시보드 가계부 · 메모 위젯 4종 (3 Viewport). 기준 시각 2026-09-10 (목) 09:30 · 이번 달 남은 일수 21.
const NOW = '2026-09-10T09:30';
const tx = (id: string, title: string, date: string, amount: number, categoryId: string) => ({
  id, type: 'expense', title, amount, categoryId, date, method: 'cash', createdAt: id, updatedAt: 't',
});
const memo = (id: string, body: string, extra: Record<string, unknown> = {}) => ({
  id, body, isTask: true, done: false, createdAt: '2026-09-0' + id.slice(-1) + 'T09:00:00.000', updatedAt: 't', ...extra,
});
const rule = (id: string, title: string, amount: number, startDate: string, createdAt = '2026-08-01T00:00:00.000') => ({
  id, title, amount, categoryId: 'cat_subscription', method: 'credit', freq: 'monthly', startDate, createdAt,
});

const SEED = {
  events: [],
  memos: [
    memo('t1', '주차 정산 물어보기', { dueDate: '2026-09-10' }),
    memo('t2', '관리사무소 8월분', { dueDate: '2026-09-10', description: '우편함 확인' }),
    memo('t3', '영수증 챙기기'),
    memo('t4', '보험 서류 스캔', { done: true, doneAt: '2026-09-09T08:00:00.000' }),
    memo('m5', '순수 메모 하나', { isTask: false }),
    memo('t6', '여섯째 할 일'),
  ],
  transactions: [
    tx('x1', '장보기', '2026-09-02', 400000, 'cat_food'),
    tx('x2', '구독', '2026-09-03', 300000, 'cat_subscription'),
    tx('x3', '교통', '2026-09-04', 100000, 'cat_transport'),
    tx('x4', '지난달 식비', '2026-08-10', 300000, 'cat_food'),
    tx('x5', '지난달 구독', '2026-08-11', 250000, 'cat_subscription'),
    tx('x6', '지난달 교통', '2026-08-12', 100000, 'cat_transport'),
  ],
  budgets: [{ effectiveMonth: '2026-09', amount: 1000000 }],
  recurringRules: [
    rule('r1', '넷플릭스', 17000, '2026-09-12'),
    rule('r2', '월세', 500000, '2026-09-25'),
    rule('r3', '보험', 30000, '2026-09-05'),
    rule('r4', '다음 달 결제', 9000, '2026-10-03'),
  ],
};
type Seed = Partial<typeof SEED>;

const desktopLayout = (items: unknown[]) => ({ schemaVersion: 1, desktop: { items }, mobile: null });
const mobileLayout = (items: unknown[]) => ({ schemaVersion: 1, desktop: null, mobile: { items } });
const widget = (page: Page, id: string) => page.locator(`[data-widget-id="${id}"]`);
const proj = () => test.info().project.name;

async function setup(page: Page, layout: unknown, seed: Seed = SEED) {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(
    async ([s, now, lay]) => {
      await window.__myerp.reset();
      window.__myerp.setNow(now as string);
      await window.__myerp.seed(s as never);
      localStorage.setItem('myerp.dashboard.layout.v1', JSON.stringify(lay));
      window.dispatchEvent(new StorageEvent('storage', { key: null }));
    },
    [seed, NOW, layout] as const,
  );
  await page.evaluate(() => {
    history.pushState({}, '', '/search');
    window.dispatchEvent(new PopStateEvent('popstate'));
    history.pushState({}, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page.getByTestId('widget-grid')).toBeVisible();
}
const one = (id: string, size: string) => desktopLayout([{ id, size, x: 0, y: 0 }]);
const noOverflow = async (w: ReturnType<typeof widget>) => {
  const o = await w.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return [...el.querySelectorAll('*')].filter((c) => c.getBoundingClientRect().bottom > r.bottom + 1 && c.getBoundingClientRect().height > 0).length;
  });
  expect(o).toBe(0);
};

test.describe('@1-1-W category spending', () => {
  test('S / M / L content (AC01)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    await setup(page, one('categorySpending', 'S'));
    const s = widget(page, 'categorySpending');
    await expect(s.getByTestId('category-bar')).toHaveCount(1);
    await expect(s.getByTestId('category-bar')).toContainText('50%');
    await expect(s.getByTestId('category-bar')).toContainText('식비');
    await expect(s.getByTestId('category-bar')).toContainText('₩400,000');
    await expect(s.getByRole('link', { name: '리포트 보기 →' })).toHaveAttribute('href', '/finance/reports');

    await setup(page, one('categorySpending', 'M'));
    const m = widget(page, 'categorySpending');
    await expect(m.getByTestId('category-bar')).toHaveCount(3);
    await expect(m.getByTestId('category-total')).toContainText('₩800,000');
    await expect(m.getByRole('link', { name: '리포트 보기 →' })).toBeVisible();
    // 전월 대비 증가 항목 강조 (식비 +33%, 구독 +20%), 교통 0% = 강조 없음
    await expect(m.locator('[data-category="cat_food"]')).toHaveAttribute('data-increased', 'true');
    await expect(m.locator('[data-category="cat_transport"]')).not.toHaveAttribute('data-increased', 'true');
    await noOverflow(m);

    await setup(page, one('categorySpending', 'L'));
    const l = widget(page, 'categorySpending');
    await expect(l.getByTestId('category-bar')).toHaveCount(3); // 데이터 카테고리 3개
    await expect(l.getByTestId('category-bar').first()).toContainText('₩400,000');
    await expect(l.getByTestId('category-comment')).toHaveText('식비가 전월보다 +33% 늘었습니다');
    await expect(l.getByRole('link', { name: '리포트 보기 →' })).toBeVisible();
    await noOverflow(l);
  });

  test('L shows top 5 with 8 categories without overflow', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    const cats = ['cat_food', 'cat_transport', 'cat_shopping', 'cat_living', 'cat_housing', 'cat_health', 'cat_leisure', 'cat_etc'];
    await setup(page, one('categorySpending', 'L'), { ...SEED, transactions: cats.map((c, i) => tx('y' + i, c, '2026-09-02', 10000 * (i + 1), c)) });
    const l = widget(page, 'categorySpending');
    await expect(l.getByTestId('category-bar')).toHaveCount(5);
    await noOverflow(l);
  });

  test('Navigation: bar -> filtered finance, + 지출 입력 -> form (AC02)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    await setup(page, one('categorySpending', 'M'));
    const w = widget(page, 'categorySpending');
    await expect(w.locator('[data-category="cat_food"]')).toHaveAttribute('href', '/finance?period=month&category=cat_food');
    await w.getByTestId('category-add-expense').click();
    const dlg = page.getByRole('dialog');
    await expect(dlg).toBeVisible();
    await expect(dlg.getByRole('radio', { name: '지출' })).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('dashboard-page')).toBeVisible();
    await w.locator('[data-category="cat_food"]').click();
    await expect(page).toHaveURL(/\/finance\?period=month&category=cat_food/);
  });

  test('Boundary: no expense / previous month 0 (AC09)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    await setup(page, one('categorySpending', 'L'), { ...SEED, transactions: [] });
    const w = widget(page, 'categorySpending');
    await expect(w).toContainText('이번 달 지출이 없습니다.');
    await expect(w).not.toContainText('NaN');
    await setup(page, one('categorySpending', 'L'), { ...SEED, transactions: [tx('x1', 'a', '2026-09-02', 5000, 'cat_food')] });
    await expect(widget(page, 'categorySpending').getByTestId('category-comment')).toHaveText('지난달 지출이 없어 비교할 수 없습니다.');
    await expect(widget(page, 'categorySpending')).not.toContainText('NaN');
  });
});

test.describe('@1-1-W upcoming payments', () => {
  test('S / M / L content (AC03)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    await setup(page, one('upcomingPayments', 'S'));
    const s = widget(page, 'upcomingPayments');
    await expect(s.getByTestId('upcoming-summary')).toHaveText('3건 · ₩547,000');
    await expect(s.getByTestId('upcoming-row')).toHaveCount(1);
    await expect(s.getByTestId('upcoming-row')).toContainText('보험'); // 지난 미기록이 가장 빠름
    await expect(s.getByRole('link', { name: '전체 보기 →' })).toHaveAttribute('href', '/finance/recurring');

    await setup(page, one('upcomingPayments', 'M'));
    const m = widget(page, 'upcomingPayments');
    await expect(m.getByTestId('upcoming-row')).toHaveCount(3);
    await expect(m.getByTestId('upcoming-total')).toContainText('₩547,000');
    await noOverflow(m);

    await setup(page, one('upcomingPayments', 'L'));
    const l = widget(page, 'upcomingPayments');
    await expect(l.getByTestId('upcoming-row')).toHaveCount(3);
    await expect(l.getByTestId('upcoming-context')).toContainText('남은 예산 ₩200,000');
    await expect(l.getByTestId('upcoming-context')).toContainText('−₩347,000');
    await expect(l.getByRole('link', { name: '전체 보기 →' })).toBeVisible();
    await noOverflow(l);
  });

  test('Boundary: none / no budget (AC09)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    await setup(page, one('upcomingPayments', 'L'), { ...SEED, recurringRules: [], budgets: [] });
    const w = widget(page, 'upcomingPayments');
    await expect(w).toContainText('예정된 결제가 없습니다.');
    await expect(w).not.toContainText('NaN');
    await setup(page, one('upcomingPayments', 'L'), { ...SEED, budgets: [] });
    await expect(widget(page, 'upcomingPayments').getByTestId('upcoming-context')).toContainText('예산이 설정되지 않아');
  });
});

test.describe('@1-1-W budget status', () => {
  test('S / M (AC04)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    await setup(page, one('budgetStatus', 'S'));
    const s = widget(page, 'budgetStatus');
    await expect(s.getByTestId('budget-pct')).toContainText('80%');
    await expect(s.getByTestId('budget-remaining')).toContainText('₩200,000');
    await expect(s.getByTestId('budget-daily')).toHaveCount(0);

    await setup(page, one('budgetStatus', 'M'));
    const m = widget(page, 'budgetStatus');
    await expect(m.getByTestId('budget-total')).toContainText('₩1,000,000');
    await expect(m.getByTestId('budget-total')).toContainText('₩800,000');
    await expect(m.getByTestId('budget-daily')).toContainText('₩9,523');
    await expect(m.getByTestId('budget-daily')).toContainText('남은 21일');
    await expect(m.getByRole('link', { name: '예산 보기 →' })).toHaveAttribute('href', '/finance/budget');
    await expect(m.getByTestId('budget-body')).not.toHaveAttribute('data-warning', 'true');
    await noOverflow(m);
  });

  test('warning >= 90%, over, unset (AC04 AC09)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    await setup(page, one('budgetStatus', 'M'), { ...SEED, transactions: [tx('x1', 'a', '2026-09-02', 920000, 'cat_food')] });
    let w = widget(page, 'budgetStatus');
    await expect(w.getByTestId('budget-body')).toHaveAttribute('data-warning', 'true');
    await expect(w.getByTestId('budget-pct')).toContainText('⚠');
    await expect(w.getByTestId('budget-pct')).toContainText('92%');
    await setup(page, one('budgetStatus', 'M'), { ...SEED, transactions: [tx('x1', 'a', '2026-09-02', 1200000, 'cat_food')] });
    w = widget(page, 'budgetStatus');
    await expect(w.getByTestId('budget-remaining')).toContainText('초과 ₩200,000');
    await expect(w.getByTestId('budget-daily')).toContainText('₩0');
    await expect(w).not.toContainText('NaN');
    await expect(w).not.toContainText('−');
    await setup(page, one('budgetStatus', 'M'), { ...SEED, budgets: [] });
    w = widget(page, 'budgetStatus');
    await expect(w.getByTestId('budget-unset')).toHaveText('예산 미설정');
    await expect(w.getByRole('link', { name: /예산 설정하기/ })).toHaveAttribute('href', '/finance/budget');
  });
});

test.describe('@1-1-W memo', () => {
  test('Medium: max 4 open (tasks first), date, second line, counts (AC05)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    await setup(page, one('memo', 'M'));
    const w = widget(page, 'memo');
    const rows = w.getByTestId('memo-widget-row');
    await expect(rows).toHaveCount(4);
    // 미완료 할 일(최신 작성순) -> 순수 메모: t6, t3, t2, t1 (4건 제한) 이므로 순수 메모는 5번째로 밀린다
    expect(await rows.evaluateAll((e) => e.map((x) => (x as HTMLElement).dataset.memoId))).toEqual(['t6', 't3', 't2', 't1']);
    await expect(rows.locator('input[type=checkbox]')).toHaveCount(4);
    await expect(w.locator('[data-memo-id="t2"]').getByTestId('memo-widget-second')).toHaveText('우편함 확인');
    await expect(w.locator('[data-memo-id="t1"]').getByTestId('memo-widget-second')).toHaveCount(0);
    await expect(w.getByTestId('memo-widget-counts')).toHaveText('미완료 4');
    await expect(w.getByRole('link', { name: '메모 전체 보기 →' })).toHaveAttribute('href', '/memo');
    await expect(w.getByTestId('memo-widget-input')).toHaveCount(0);
    await noOverflow(w);
  });

  test('Wide: quick input, saved mark, long write (AC05 AC06)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    await setup(page, one('memo', 'W'));
    const w = widget(page, 'memo');
    await expect(w.getByTestId('memo-widget-counts')).toHaveText('미완료 4 · 완료 1');
    await expect(w.getByTestId('memo-widget-done').getByTestId('memo-widget-row')).toHaveCount(1);
    await noOverflow(w);
    const input = w.getByTestId('memo-widget-input');
    await input.click(); // 클릭 없이도 입력 가능한 일반 input
    await input.fill('빠른 메모 입력');
    await input.press('Enter');
    await expect(w.getByTestId('memo-widget-saved')).toHaveText('저장됨 ✓');
    await expect(input).toHaveValue('');
    const saved = (await page.evaluate(() => window.__myerp.dump('memos'))) as { body: string; isTask: boolean }[];
    expect(saved.find((m) => m.body === '빠른 메모 입력')).toMatchObject({ isTask: false });
    await expect(w.getByTestId('memo-widget-saved')).toHaveText('', { timeout: 4000 });
    // 빈 입력은 저장되지 않는다
    const before = saved.length;
    await input.press('Enter');
    expect(((await page.evaluate(() => window.__myerp.dump('memos'))) as unknown[]).length).toBe(before);
    // 길게 쓰기 -> 6-2 New 에 본문 Prefill, 취소하면 Dashboard
    await input.fill('길게');
    await w.getByTestId('memo-widget-long').click();
    const dlg = page.getByRole('dialog');
    await expect(dlg).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('dashboard-page')).toBeVisible();
  });

  test('check -> KPI decreases, card click -> Detail (AC07)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    await setup(page, desktopLayout([{ id: 'memo', size: 'M', x: 0, y: 0 }]));
    const kpi = page.locator('[data-kpi="todo"]');
    await expect(kpi).toContainText('2개 남음');
    const w = widget(page, 'memo');
    await w.locator('[data-memo-id="t1"] input[type=checkbox]').click();
    await expect(kpi).toContainText('1개 남음');
    await expect(w.locator('[data-memo-id="t1"]')).toHaveCount(0);
    await w.locator('[data-memo-id="t2"] button').click();
    await expect(page.getByRole('dialog', { name: '메모 상세' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('dashboard-page')).toBeVisible();
  });

  test('Boundary: no memos', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    await setup(page, one('memo', 'W'), { ...SEED, memos: [] });
    const w = widget(page, 'memo');
    await expect(w).toContainText('메모가 없습니다.');
    await expect(w.getByTestId('memo-widget-counts')).toHaveText('미완료 0 · 완료 0');
  });
});

test.describe('@1-1-W mobile', () => {
  test('Compact / Standard (AC08)', async ({ page }) => {
    test.skip(proj() !== 'mobile', 'Mobile only');
    const ids = ['categorySpending', 'upcomingPayments', 'budgetStatus', 'memo'];
    await setup(page, mobileLayout(ids.map((id) => ({ id, size: 'compact' }))));
    for (const id of ids) {
      const w = widget(page, id);
      await expect(w).toHaveAttribute('data-widget-size', 'compact');
      await expect(w).not.toContainText('NaN');
      await expect(w.locator('[data-testid="category-bar"],[data-testid="upcoming-row"],[data-testid="memo-widget-row"]')).toHaveCount(id === 'budgetStatus' ? 0 : 1);
    }
    await setup(page, mobileLayout(ids.map((id) => ({ id, size: 'standard' }))));
    await expect(widget(page, 'categorySpending').getByTestId('category-bar')).toHaveCount(3);
    await expect(widget(page, 'upcomingPayments').getByTestId('upcoming-row')).toHaveCount(3);
    await expect(widget(page, 'memo').getByTestId('memo-widget-row')).toHaveCount(3);
    await expect(widget(page, 'budgetStatus').getByTestId('budget-daily')).toBeVisible();
    for (const id of ids) {
      await expect(widget(page, id).getByRole('link').last()).toBeVisible();
      await expect(widget(page, id).getByTestId('category-add-expense')).toHaveCount(0);
      await noOverflow(widget(page, id));
    }
  });
});

test.describe('@1-1-W default layout', () => {
  test('all 5 default widgets render real content, no placeholder (AC10)', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => '__myerp' in window);
    await page.evaluate(async ([s, now]) => {
      await window.__myerp.reset();
      window.__myerp.setNow(now as string);
      await window.__myerp.seed(s as never);
    }, [SEED, NOW] as const);
    await page.evaluate(() => {
      history.pushState({}, '', '/search');
      window.dispatchEvent(new PopStateEvent('popstate'));
      history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByTestId('widget-grid')).toBeVisible();
    await expect(page.locator('[data-placeholder]')).toHaveCount(0);
    for (const id of ['timeline', 'recentMail', 'categorySpending', 'upcomingPayments', 'memo']) {
      await expect(widget(page, id)).toBeVisible();
      await expect(widget(page, id).locator('h2')).not.toHaveText('');
    }
  });
});
