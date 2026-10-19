import { expect, test, type Page } from '@playwright/test';

// @1-1 대시보드 홈 (3 Viewport). 기준 시각 2026-09-01 (화) 09:30.
const NOW = '2026-09-01T09:30';
const ev = (id: string, title: string, date: string, startTime?: string, endTime?: string, extra: Record<string, unknown> = {}) => ({
  id, title, date, allDay: !startTime, startTime, endTime, exdates: [], createdAt: 't', updatedAt: 't', ...extra,
});
const memo = (id: string, body: string, extra: Record<string, unknown> = {}) => ({
  id, body, isTask: true, done: false, createdAt: '2026-08-30T09:00:00.000', updatedAt: '2026-08-30T09:00:00.000', ...extra,
});
const tx = (id: string, title: string, date: string, amount: number) => ({
  id, type: 'expense', title, amount, categoryId: 'cat_food', date, method: 'cash', createdAt: id, updatedAt: 't',
});
const mail = (id: string, subject: string, receivedAt: string, read: boolean, senderName = '발신자') => ({
  id, senderName, senderAddress: 'a@example.com', subject, receivedAt, read, hasAttachment: false, bodyText: '본문',
});

const SEED = {
  events: [
    ev('e1', '주간 업무 정리', '2026-09-01', '09:00', '10:00'),
    ev('e2', '병원 예약', '2026-09-01', '11:00', '12:00'),
    ev('e3', '스터디 모임', '2026-09-01', '16:30', '18:00'),
    ev('e4', '운동', '2026-09-01', '19:00', '20:00'),
    ev('e5', '내일 회의', '2026-09-02', '10:00', '11:00'),
    ev('e6', '금요 점검', '2026-09-04', '14:00', '15:00'),
    ev('e7', '창립기념일', '2026-09-10'),
    ev('e8', '월말 정산', '2026-09-30'),
  ],
  memos: [
    memo('t1', '주차 정산 물어보기', { dueDate: '2026-09-01' }),
    memo('t2', '관리사무소 8월분', { dueDate: '2026-09-01' }),
    memo('t3', '영수증 챙기기', { dueDate: '2026-09-01' }),
    memo('t4', '보험 서류 스캔', { dueDate: '2026-09-01', done: true, doneAt: '2026-09-01T08:00:00.000' }),
    memo('t5', '전기요금 확인', { dueDate: '2026-09-01', done: true, doneAt: '2026-09-01T08:10:00.000' }),
    memo('t6', '내일 할 일', { dueDate: '2026-09-02' }),
  ],
  transactions: [tx('x1', '장보기', '2026-09-01', 1240000), tx('x2', '지난달 지출', '2026-08-10', 1347826)],
  budgets: [{ effectiveMonth: '2026-09', amount: 2000000 }],
};
const MAILS = [
  mail('m1', '카드 명세서 도착', '2026-09-01T08:00', false, '국민카드'),
  mail('m2', '9월 전기 결제 안내', '2026-08-31T10:00', false, '한국전력'),
  mail('m3', '예약 확인 부탁드립니다', '2026-08-30T10:00', false, '병원'),
  mail('m4', '읽은 메일 하나', '2026-08-29T10:00', true, '친구'),
  mail('m5', '읽은 메일 둘', '2026-08-28T10:00', true, '동료'),
];

type Seed = Partial<typeof SEED>;
async function reenter(page: Page) {
  await page.evaluate(() => {
    history.pushState({}, '', '/search');
    window.dispatchEvent(new PopStateEvent('popstate'));
    history.pushState({}, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
}
const desktopLayout = (items: unknown[]) => ({ schemaVersion: 1, desktop: { items }, mobile: null });
const kpi = (page: Page, k: string) => page.locator(`[data-kpi="${k}"]`);
const widget = (page: Page, id: string) => page.locator(`[data-widget-id="${id}"]`);
const proj = () => test.info().project.name;

// 시계(setNow)는 메모리에만 있어 goto 로 새로고침하면 사라진다. SPA 이동으로 Dashboard 를 다시 그린다.
async function setup(page: Page, o: { seed?: Seed; mail?: Record<string, unknown> | null; layout?: unknown; raw?: string } = {}) {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(
    async ([seed, now, mailState, layout, raw]) => {
      await window.__myerp.reset();
      window.__myerp.setNow(now as string);
      await window.__myerp.seed(seed as never);
      if (mailState) (window.__myerp.mail.setState as (p: unknown) => void)(mailState);
      const text = raw ?? (layout ? JSON.stringify(layout) : null);
      if (text) localStorage.setItem('myerp.dashboard.layout.v1', text);
      window.dispatchEvent(new StorageEvent('storage', { key: null }));
    },
    [o.seed ?? SEED, NOW, o.mail === undefined ? { connection: 'connected', messages: MAILS } : o.mail, o.layout ?? null, o.raw ?? null] as const,
  );
  await reenter(page);
  await expect(page.getByTestId('widget-grid').or(page.getByTestId('widget-empty'))).toBeVisible();
}

test.describe('@1-1 dashboard home', () => {
  test('KPI 4: order, values, destinations (AC01-05)', async ({ page }) => {
    await setup(page);
    const row = page.getByTestId('kpi-row');
    await expect(row.locator('[data-kpi]')).toHaveCount(4);
    expect(await row.locator('[data-kpi]').evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.kpi))).toEqual(['todo', 'mail', 'spend', 'budget']);
    await expect(page.getByText('내 대시보드', { exact: true })).toBeVisible();
    await expect(page.getByText('위젯 배치는 내가 정한다')).toBeVisible();
    await expect(page.getByRole('button', { name: '+ 위젯 추가' })).toBeVisible();
    await expect(page.getByRole('button', { name: '대시보드 편집' })).toBeVisible();
    // AC02
    await expect(kpi(page, 'todo')).toContainText('3개 남음');
    await expect(kpi(page, 'todo')).toContainText('전체 5 · 완료 2');
    await expect(kpi(page, 'todo')).toHaveAttribute('href', '/memo?ctx=due-today');
    // AC03
    await expect(kpi(page, 'mail')).toContainText('3건');
    await expect(kpi(page, 'mail')).toContainText('받은편지함 · 안 읽음 →');
    await expect(kpi(page, 'mail')).toHaveAttribute('href', '/mail?filter=unread');
    // AC04
    await expect(kpi(page, 'spend')).toContainText('₩1,240,000');
    await expect(kpi(page, 'spend')).toContainText('지난달 대비 −8%');
    await expect(kpi(page, 'spend')).not.toContainText('%예산');
    await expect(kpi(page, 'spend')).toHaveAttribute('href', '/finance?period=month&type=all');
    // AC05
    await expect(kpi(page, 'budget')).toContainText('62%');
    await expect(kpi(page, 'budget')).toContainText('₩760,000 남음 · 총 ₩2,000,000');
    await expect(kpi(page, 'budget')).toHaveAttribute('href', '/finance/budget');
    await expect(kpi(page, 'budget')).not.toHaveAttribute('data-warning', 'true');
  });

  test('KPI click destinations incl. todo count = memo list count (AC02 AC03 AC05)', async ({ page }) => {
    await setup(page);
    await kpi(page, 'todo').click();
    await expect(page).toHaveURL(/\/memo\?ctx=due-today/);
    await expect(page.locator('[data-memo-id]')).toHaveCount(3);
    await page.goBack();
    await kpi(page, 'budget').click();
    await expect(page).toHaveURL(/\/finance\/budget$/);
    await expect(page.getByRole('dialog')).toHaveCount(0); // 예산 설정 Sheet 를 바로 열지 않음
  });

  test('KPI states: mail disconnected, budget unset/warning, spend prev=0 (AC03 AC04 AC05)', async ({ page }) => {
    await setup(page, { mail: null, seed: { ...SEED, budgets: [], transactions: [tx('x1', '이번 달', '2026-09-01', 5000)] } });
    await expect(kpi(page, 'mail')).toContainText('연동 필요');
    await expect(kpi(page, 'mail')).not.toContainText('0건');
    await expect(kpi(page, 'mail')).toHaveAttribute('href', '/settings/integrations');
    await expect(kpi(page, 'budget')).toContainText('예산 미설정');
    await expect(kpi(page, 'spend')).toContainText('₩5,000');
    await expect(kpi(page, 'spend')).not.toContainText('지난달 대비');
    await expect(kpi(page, 'spend')).not.toContainText('NaN');
    await kpi(page, 'mail').click();
    await expect(page).toHaveURL(/\/settings\/integrations/);
    await setup(page, { seed: { ...SEED, transactions: [tx('x1', '많이', '2026-09-01', 1840000)] } });
    await expect(kpi(page, 'budget')).toHaveAttribute('data-warning', 'true');
    await expect(kpi(page, 'budget')).toContainText('⚠');
    await expect(kpi(page, 'budget')).toContainText('92%');
  });

  test('Default Layout renders 5 widgets in a 4-col grid, placeholders = 3 (AC06)', async ({ page }) => {
    await setup(page);
    const expected: Record<string, [number, number, number, number]> = {
      timeline: [0, 0, 2, 2], recentMail: [2, 0, 2, 2], categorySpending: [0, 2, 3, 2], upcomingPayments: [3, 2, 1, 2], memo: [0, 4, 4, 2],
    };
    if (proj() === 'mobile') {
      await expect(page.getByTestId('widget-grid')).toHaveAttribute('data-mode', 'mobile');
      expect(await page.locator('[data-widget-slot]').evaluateAll((e) => e.map((x) => (x as HTMLElement).dataset.widgetSlot))).toEqual(['timeline', 'recentMail', 'categorySpending', 'upcomingPayments', 'memo']);
    } else {
      const g = await page.getByTestId('widget-grid').boundingBox();
      for (const [id, [x, y, w, h]] of Object.entries(expected)) {
        const b = (await page.locator(`[data-widget-slot="${id}"]`).boundingBox())!;
        const colW = (g!.width - 48) / 4;
        expect(Math.abs(b.x - g!.x - x * (colW + 16))).toBeLessThan(3);
        expect(Math.abs(b.width - (w * colW + (w - 1) * 16))).toBeLessThan(3);
        expect(Math.abs(b.height - (h * 112 + (h - 1) * 16))).toBeLessThan(3);
        expect(Math.abs(b.y - g!.y - y * 128)).toBeLessThan(3);
      }
    }
    for (const id of ['monthCalendar', 'budgetStatus']) await expect(widget(page, id)).toHaveCount(0);
    await expect(page.locator('[data-placeholder="true"]')).toHaveCount(3);
    await expect(page.locator('[data-placeholder="true"]').first()).toHaveText('');
  });

  test('timeline Medium: title, add, 3 events, gap, more, week footer (AC07)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout (Medium)');
    await setup(page);
    const w = widget(page, 'timeline');
    await expect(w).toContainText('오늘 타임라인 · 9/1 (화)');
    await expect(w.getByTestId('timeline-event')).toHaveCount(3);
    await expect(w.getByTestId('timeline-event').first()).toContainText('09:00');
    await expect(w.getByTestId('timeline-gap')).toHaveCount(1);
    await expect(w.getByTestId('timeline-gap')).toContainText('비어 있음 — 클릭해 추가');
    await expect(w.getByTestId('timeline-more')).toHaveText('이후 1건 더');
    await expect(w.getByTestId('timeline-week')).toHaveText('이번 주 6건'); // 9/1(4) + 9/2 + 9/4
    await expect(w.getByRole('link', { name: '캘린더 전체 보기 →' })).toHaveAttribute('href', '/calendar');
    await w.getByTestId('timeline-more').click();
    await expect(page).toHaveURL(/\/calendar\/day\/2026-09-01/);
  });

  test('timeline add / gap prefill / event detail returns to dashboard (AC07)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout (Medium)');
    await setup(page);
    const w = widget(page, 'timeline');
    await w.getByTestId('timeline-add').click();
    const f = page.getByRole('dialog', { name: '일정 추가' });
    await expect(f.getByLabel(/^날짜/)).toHaveValue(/2026[.-]09[.-]01/);
    await f.getByRole('button', { name: '취소' }).click();
    await w.getByTestId('timeline-gap').click();
    await expect(page.getByRole('dialog', { name: '일정 추가' })).toBeVisible();
    await page.keyboard.press('Escape');
    await w.getByTestId('timeline-event').first().click();
    await expect(page.getByRole('dialog', { name: '일정 상세' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/\/$/);
  });

  test('timeline Large / Wide (AC08)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    await setup(page, { layout: desktopLayout([{ id: 'timeline', size: 'L', x: 0, y: 0 }]) });
    let w = widget(page, 'timeline');
    await expect(w.getByTestId('timeline-event')).toHaveCount(4);
    await expect(w.getByTestId('timeline-tomorrow')).toContainText('내일 1건 · 10:00 내일 회의');
    await expect(w.getByRole('link', { name: '캘린더 전체 보기 →' })).toBeVisible();
    await setup(page, { layout: desktopLayout([{ id: 'timeline', size: 'W', x: 0, y: 0 }]) });
    w = widget(page, 'timeline');
    await expect(w.getByTestId('timeline-today').getByTestId('timeline-event')).toHaveCount(4);
    await expect(w.getByTestId('timeline-after').locator('button')).toHaveCount(4);
    await expect(w.getByTestId('timeline-after')).toContainText('09/02');
    await expect(w.getByTestId('timeline-total')).toHaveText('오늘 4건 · 이후 4건');
  });

  test('month calendar Medium / Large (AC09)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    await setup(page, { layout: desktopLayout([{ id: 'monthCalendar', size: 'M', x: 0, y: 0 }]) });
    let w = widget(page, 'monthCalendar');
    await expect(w).toContainText('2026년 9월');
    await expect(w.locator('[data-today="true"]')).toHaveAttribute('data-date', '2026-09-01');
    await expect(w.locator('[data-date="2026-09-01"]')).toContainText('●●●'); // 4건 -> 최대 3점
    await expect(w.locator('[data-date="2026-09-02"]')).toContainText('●');
    await expect(w.getByTestId('month-count')).toHaveText('이번 달 8건');
    await expect(w).not.toContainText('이번 주');
    await w.getByTestId('month-next').click();
    await expect(w).toContainText('2026년 10월');
    await w.getByTestId('month-prev').click();
    await w.getByTestId('month-prev').click();
    await expect(w).toContainText('2026년 8월');
    await expect(w.getByRole('link', { name: '캘린더 전체 보기 →' })).toBeVisible();
    await setup(page, { layout: desktopLayout([{ id: 'monthCalendar', size: 'L', x: 0, y: 0 }]) });
    w = widget(page, 'monthCalendar');
    await expect(w.getByTestId('month-panel-date')).toHaveText('9월 1일');
    await expect(w.getByTestId('month-panel')).toContainText('주간 업무 정리');
    await w.locator('[data-date="2026-09-10"]').click();
    await expect(w.getByTestId('month-panel-date')).toHaveText('9월 10일');
    await expect(w.getByTestId('month-panel')).toContainText('창립기념일');
    await expect(w.getByTestId('month-panel')).toContainText('종일');
    await w.getByTestId('month-panel-add').click();
    await expect(page.getByRole('dialog', { name: '일정 추가' })).toBeVisible();
  });

  test('recent mail S / M / L (AC10)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    for (const [size, n] of [['S', 1], ['M', 3], ['L', 5]] as const) {
      await setup(page, { layout: desktopLayout([{ id: 'recentMail', size, x: 0, y: 0 }]) });
      const w = widget(page, 'recentMail');
      await expect(w.getByTestId('widget-mail-row')).toHaveCount(n);
      await expect(w.getByRole('link', { name: '메일 전체 보기 →' })).toHaveAttribute('href', '/mail?filter=all');
      if (size === 'L') {
        await expect(w).toContainText('안 읽은 메일 3건');
        await expect(w.getByTestId('widget-mail-row').first()).toContainText('국민카드');
      }
      if (size === 'S') await expect(w).toContainText('안 읽은 메일 3건');
      if (size === 'M') {
        await expect(w.getByTestId('widget-mail-row').first()).toContainText('●');
        await expect(w.getByTestId('widget-mail-row').first()).not.toContainText('국민카드');
      }
    }
    await widget(page, 'recentMail').getByTestId('widget-mail-row').first().click();
    await expect(page.getByRole('dialog', { name: '메일 상세' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/$/);
  });

  test('mail widget disconnected: 연동 필요, CTA only to /mail (AC11)', async ({ page }) => {
    await setup(page, { mail: null });
    const w = widget(page, 'recentMail');
    await expect(w.getByTestId('mail-widget-need')).toHaveText('연동 필요');
    await expect(w.getByRole('link')).toHaveCount(1);
    await expect(w.getByRole('link', { name: '메일 전체 보기 →' })).toBeVisible();
    await expect(w.locator('a[href*="settings"]')).toHaveCount(0);
  });

  test('Density: row height constant across sizes, meta nowrap (AC12)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    const heights: number[] = [];
    for (const size of ['M', 'L'] as const) {
      await setup(page, { layout: desktopLayout([{ id: 'recentMail', size, x: 0, y: 0 }]) });
      const rows = widget(page, 'recentMail').getByTestId('density-row');
      for (const h of await rows.evaluateAll((e) => e.map((x) => Math.round(x.getBoundingClientRect().height)))) heights.push(h);
    }
    expect(new Set(heights).size).toBe(1);
    expect(heights[0]).toBeGreaterThanOrEqual(26);
    expect(heights[0]).toBeLessThanOrEqual(34);
    const r = await widget(page, 'recentMail').getByTestId('density-row').first().evaluate((e) => {
      const s = getComputedStyle(e);
      return { minH: s.minHeight, pad: s.paddingTop };
    });
    expect(r).toEqual({ minH: '26px', pad: '3px' });
  });

  test('Empty layout guidance (AC13)', async ({ page }) => {
    await setup(page, { layout: desktopLayout([]) });
    await expect(page.getByTestId('widget-empty')).toContainText('[+ 위젯 추가]');
    await expect(page.getByTestId('kpi-row')).toBeVisible();
    await expect(page.getByTestId('widget')).toHaveCount(0);
  });

  test('Loading: KPI + widget skeleton keep structure (AC14)', async ({ page }) => {
    await setup(page);
    await page.evaluate(() => {
      window.__myerp.fault.set({ target: 'transactions.read', mode: 'delay', ms: 2500 });
      window.__myerp.fault.set({ target: 'memos.read', mode: 'delay', ms: 2500 });
      window.__myerp.fault.set({ target: 'events.read', mode: 'delay', ms: 2500 });
      history.pushState({}, '', '/search');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page).toHaveURL(/\/search/);
    await expect(page.getByTestId('kpi-row')).toHaveCount(0);
    await page.evaluate(() => {
      history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByTestId('kpi-skeleton')).toBeVisible();
    await expect(page.getByTestId('kpi-skeleton').getByRole('status')).toHaveCount(4);
    await expect(page.getByText('내 대시보드', { exact: true })).toBeVisible();
    await expect(widget(page, 'timeline').getByRole('status')).toBeVisible();
    await expect(page.getByTestId('widget-grid')).toBeVisible();
    await expect(kpi(page, 'todo')).toBeVisible({ timeout: 8000 });
    await page.evaluate(() => window.__myerp.fault.clear());
  });

  test('Corrupt / old-version layouts recover to Default (AC15)', async ({ page }) => {
    test.skip(proj() === 'mobile', 'Desktop Layout');
    const bad = [
      '{oops',
      JSON.stringify({ schemaVersion: 9, desktop: { items: [{ id: 'memo', size: 'W', x: 0, y: 0 }] }, mobile: null }),
      JSON.stringify(desktopLayout([{ id: 'ghost', size: 'M', x: 0, y: 0 }])),
      JSON.stringify(desktopLayout([{ id: 'timeline', size: 'S', x: 0, y: 0 }])),
      JSON.stringify(desktopLayout([{ id: 'timeline', size: 'M', x: 3, y: 0 }])),
      JSON.stringify(desktopLayout([{ id: 'timeline', size: 'M', x: 0, y: 0 }, { id: 'recentMail', size: 'M', x: 1, y: 0 }])),
      JSON.stringify(desktopLayout([{ id: 'timeline', size: 'M', x: 0, y: 0 }, { id: 'timeline', size: 'M', x: 2, y: 0 }])),
    ];
    for (const raw of bad) {
      await setup(page, { raw });
      await expect(page.locator('[data-widget-slot]')).toHaveCount(5);
      expect(await page.locator('[data-widget-slot]').evaluateAll((e) => e.map((x) => (x as HTMLElement).dataset.widgetSlot))).toEqual(['timeline', 'recentMail', 'categorySpending', 'upcomingPayments', 'memo']);
    }
  });

  test('Responsive: KPI columns and mobile single column (AC16 AC17)', async ({ page }) => {
    await setup(page);
    const xs = await page.locator('[data-kpi]').evaluateAll((e) => e.map((x) => Math.round(x.getBoundingClientRect().x)));
    const cols = new Set(xs).size;
    if (proj() === 'desktop') expect(cols).toBe(4);
    else expect(cols).toBe(2);
    if (proj() === 'mobile') {
      const slots = await page.locator('[data-widget-slot]').evaluateAll((e) => e.map((x) => Math.round(x.getBoundingClientRect().x)));
      expect(new Set(slots).size).toBe(1);
      await expect(page.getByTestId('widget-grid')).toHaveAttribute('data-mode', 'mobile');
      const sizes = await page.locator('[data-widget-slot]').evaluateAll((e) => e.map((x) => x.querySelector('[data-widget-size]')?.getAttribute('data-widget-size')));
      expect(sizes).toEqual(['standard', 'standard', 'compact', 'compact', 'standard']);
      // 모바일 Layout 최초 생성 저장 (TD-A05)
      const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('myerp.dashboard.layout.v1')!));
      expect(stored.mobile.items.map((i: { id: string; size: string }) => `${i.id}:${i.size}`)).toEqual([
        'timeline:standard', 'recentMail:standard', 'categorySpending:compact', 'upcomingPayments:compact', 'memo:standard',
      ]);
      // Standard 타임라인 2~3건 + CTA 1개
      await expect(widget(page, 'timeline').getByTestId('timeline-event')).toHaveCount(3);
      await expect(widget(page, 'timeline').getByRole('link')).toHaveCount(2); // "이후 n건 더" + CTA
    } else {
      await expect(page.getByTestId('widget-grid')).toHaveAttribute('data-mode', 'desktop');
      const stored = await page.evaluate(() => localStorage.getItem('myerp.dashboard.layout.v1'));
      expect(stored).toBeNull();
    }
  });

  test('Mobile Compact variants (AC16)', async ({ page }) => {
    test.skip(proj() !== 'mobile', 'Mobile only');
    await setup(page, { layout: { schemaVersion: 1, desktop: null, mobile: { items: [{ id: 'timeline', size: 'compact' }, { id: 'recentMail', size: 'compact' }, { id: 'monthCalendar', size: 'compact' }] } } });
    await expect(widget(page, 'timeline').getByTestId('timeline-count')).toHaveText('오늘 4건');
    await expect(widget(page, 'timeline').getByTestId('timeline-event')).toHaveCount(1);
    await expect(widget(page, 'recentMail').getByTestId('widget-mail-row')).toHaveCount(1);
    await expect(widget(page, 'recentMail').getByTestId('mail-widget-unread')).toContainText('3건');
    await expect(widget(page, 'monthCalendar')).toContainText('8건');
  });

  test('Mobile Standard variants: 2-3 items + one CTA (AC16)', async ({ page }) => {
    test.skip(proj() !== 'mobile', 'Mobile only');
    await setup(page, { layout: { schemaVersion: 1, desktop: null, mobile: { items: [{ id: 'monthCalendar', size: 'standard' }, { id: 'recentMail', size: 'standard' }] } } });
    await expect(widget(page, 'recentMail').getByTestId('widget-mail-row')).toHaveCount(3);
    await expect(widget(page, 'recentMail').getByRole('link')).toHaveCount(1);
    await expect(widget(page, 'monthCalendar').locator('[role="gridcell"]').first()).toBeVisible();
    await expect(widget(page, 'monthCalendar').getByTestId('month-count')).toHaveText('이번 달 8건');
    await expect(page.locator('[data-widget-size="L"], [data-widget-size="W"]')).toHaveCount(0);
  });

  test('Back navigation returns to dashboard (AC18)', async ({ page }) => {
    await setup(page);
    await kpi(page, 'spend').click();
    await expect(page).toHaveURL(/\/finance\?period=month&type=all/);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId('kpi-row')).toBeVisible();
    await widget(page, 'recentMail').getByRole('link', { name: '메일 전체 보기 →' }).click();
    await expect(page).toHaveURL(/\/mail\?filter=all/);
    await page.goBack();
    await expect(page.getByTestId('kpi-row')).toBeVisible();
  });

  test('Live update without reload: memo check, mail read, new event, budget (AC19 + 4-2 AC06)', async ({ page }) => {
    await setup(page);
    // 메모 체크 -> KPI 즉시 감소 (메모 화면에서 체크 후 SPA 복귀)
    await kpi(page, 'todo').click();
    await page.locator('[data-memo-id="t1"]').getByRole('checkbox').click();
    await page.goBack();
    await expect(kpi(page, 'todo')).toContainText('2개 남음');
    await expect(kpi(page, 'todo')).toContainText('전체 5 · 완료 3');
    // 일정 추가 (DB 변경) -> 타임라인/주 건수 갱신
    await page.evaluate(() => window.__myerp.seed({ events: [{ id: 'e9', title: '새 일정', date: '2026-09-01', allDay: false, startTime: '13:00', endTime: '14:00', exdates: [], createdAt: 't', updatedAt: 't' }] } as never));
    if (proj() === 'mobile') await expect(widget(page, 'timeline').getByTestId('timeline-event')).toHaveCount(3);
    else await expect(widget(page, 'timeline').getByTestId('timeline-week')).toHaveText('이번 주 7건');
    await expect(widget(page, 'timeline').getByTestId('timeline-more')).toHaveText(proj() === 'mobile' ? '이후 2건 더' : '이후 2건 더');
    // 메일 읽음 상태 (Mock) -> KPI
    await page.evaluate(() => (window.__myerp.mail.setState as (p: unknown) => void)({ messages: [] }));
    await expect(kpi(page, 'mail')).toContainText('0건');
    // 4-2 AC06: 예산 설정 저장 -> 대시보드 예산 KPI 갱신 (새로고침 없음)
    await expect(kpi(page, 'budget')).toContainText('62%');
    await kpi(page, 'budget').click();
    await expect(page).toHaveURL(/\/finance\/budget$/);
    await page.getByRole('button', { name: '예산 수정' }).click();
    const s = page.getByRole('dialog', { name: '예산 수정' });
    await s.getByLabel(/월 예산 금액/).fill('1300000');
    await s.getByRole('button', { name: '저장' }).click();
    await expect(s).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(kpi(page, 'budget')).toContainText('95%');
    await expect(kpi(page, 'budget')).toContainText('₩60,000 남음 · 총 ₩1,300,000');
    await expect(kpi(page, 'budget')).toHaveAttribute('data-warning', 'true');
    // 대시보드가 열려 있는 채로 예산 값이 바뀌어도 즉시 반영 (Dexie liveQuery)
    await page.evaluate(() => window.__myerp.seed({ budgets: [{ effectiveMonth: '2026-09', amount: 4000000 }] } as never));
    await expect(kpi(page, 'budget')).toContainText('31%');
  });

  test('KPI a11y: link role, readable value + unit (AC20)', async ({ page }) => {
    await setup(page);
    await expect(page.getByRole('link', { name: /오늘 할 일 3개 남음/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /안 읽은 메일 3건/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /이번 달 지출 ₩1,240,000/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /예산 62%/ })).toBeVisible();
    await kpi(page, 'todo').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/memo\?ctx=due-today/);
  });
});
