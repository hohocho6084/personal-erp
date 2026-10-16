import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// @4-1 가계부 거래 목록 · KPI · 요약 · 필터 · 상세 · 영수증 · 삭제/Undo (3 Viewport). 기준 시각 2026-09-16 09:30
type Fx = 'finance-basic' | 'finance-budget-states' | 'finance-empty' | 'finance-dense';

async function open(page: Page, url: string, fixtures: Fx[] = ['finance-basic'], now = '2026-09-16T09:30') {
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
  await page.evaluate((u) => {
    history.pushState({}, '', u);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, url);
}
const info = (i: { project: { name: string } }) => i.project.name;
const rows = (page: Page) => page.getByTestId('tx-row');
const row = (page: Page, title: string) => page.getByRole('button', { name: new RegExp(`^${title},`) });
const drawer = (page: Page) => page.getByRole('dialog', { name: '거래 상세' });
const kpi = (page: Page, k: string) => page.locator(`[data-kpi="${k}"]`);
const dump = (page: Page, t: 'transactions' | 'receipts') => page.evaluate((x) => window.__myerp.dump(x), t) as Promise<Record<string, unknown>[]>;
const search = (page: Page) => page.getByRole('searchbox', { name: '거래명 또는 메모 검색' });
const severe = (r: { violations: { impact?: string | null }[] }) => r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');

test.describe('@4-1 header and KPI', () => {
  test('header, actions, KPI 4, scope texts (AC01 AC02 AC06)', async ({ page }, i) => {
    await open(page, '/finance');
    await expect(page.getByRole('heading', { name: '가계부', level: 1 })).toBeVisible();
    await expect(page.getByText('수입과 지출을 한곳에서 관리하세요.')).toBeVisible();
    await expect(page.getByRole('button', { name: /^\+ (거래 )?입력$/ })).toBeVisible();
    if (info(i) === 'mobile') {
      await expect(page.getByRole('button', { name: '카테고리 관리' })).toHaveCount(0);
      await page.getByTestId('finance-list').getByRole('button', { name: '더보기' }).click();
      await expect(page.getByRole('menuitem', { name: '카테고리 관리' })).toBeVisible();
      await page.keyboard.press('Escape');
    } else {
      await expect(page.getByRole('button', { name: '+ 거래 입력' })).toBeVisible();
      await expect(page.getByRole('button', { name: '카테고리 관리' })).toBeVisible();
    }
    await expect(kpi(page, 'income')).toContainText('₩3,500,000');
    await expect(kpi(page, 'budget')).toContainText('₩2,000,000');
    await expect(kpi(page, 'expense')).toContainText('₩1,240,000');
    await expect(kpi(page, 'remaining')).toContainText('₩760,000');
    await expect(kpi(page, 'remaining')).toContainText('62% 사용');
    await expect(page.getByText('9월 기준')).toBeVisible();
    await expect(page.getByTestId('result-count')).toHaveText('16건 · 2026.09.01 ~ 2026.09.30');
    // KPI 는 기간 Filter 와 무관
    await page.getByRole('button', { name: '최근 30일' }).click();
    await expect(kpi(page, 'expense')).toContainText('₩1,240,000');
    await expect(page.getByTestId('result-count')).toContainText('2026.08.18 ~ 2026.09.16');
  });

  test('budget states at boundaries (AC03)', async ({ page }) => {
    const cases: [string, string, string, string, string][] = [
      ['2026-01-20T09:00', '남은 예산', '₩1,000,000', '50% 사용', 'normal'],
      ['2026-02-20T09:00', '남은 예산', '₩200,000', '90% 사용', 'warning'],
      ['2026-03-20T09:00', '남은 예산', '₩160,000', '92% 사용', 'warning'],
      ['2026-04-20T09:00', '남은 예산', '₩0', '100% 사용', 'full'],
      ['2026-05-20T09:00', '예산 초과', '₩200,000 초과', '110% 사용', 'over'],
    ];
    for (const [now, label, value, sub, state] of cases) {
      await open(page, '/finance', ['finance-budget-states'], now);
      const k = kpi(page, 'remaining');
      await expect(k).toContainText(label);
      await expect(k).toContainText(value);
      await expect(k).toContainText(sub);
      await expect(k).toHaveAttribute('data-budget-state', state);
      if (state === 'warning') await expect(k).toContainText('⚠');
      else await expect(k).not.toContainText('⚠');
      if (state === 'full' || state === 'over') {
        const w = await k.getByRole('progressbar').locator('div').evaluate((el) => (el as HTMLElement).style.width);
        expect(w).toBe('100%');
      }
    }
    if ((await page.viewportSize())!.width > 0) {
      await open(page, '/finance', ['finance-budget-states'], '2026-07-20T09:00');
      await expect(kpi(page, 'expense')).toContainText('₩999,999,999');
    }
  });

  test('budget unset and zero-spend show no NaN (AC04 AC21)', async ({ page }) => {
    await open(page, '/finance', ['finance-budget-states'], '2025-12-20T09:00');
    await expect(kpi(page, 'budget')).toContainText('예산 미설정');
    await expect(kpi(page, 'remaining')).toContainText('남은 예산');
    await expect(kpi(page, 'remaining')).toHaveText(/-/);
    await expect(kpi(page, 'remaining')).not.toContainText('%');
    await open(page, '/finance', ['finance-budget-states'], '2026-06-20T09:00');
    await expect(kpi(page, 'expense')).toContainText('₩0');
    await expect(kpi(page, 'remaining')).toContainText('0% 사용');
    await expect(page.getByText('이번 달 지출이 없습니다.')).toBeVisible();
    const body = await page.locator('main').innerText();
    expect(body).not.toMatch(/NaN|Infinity|undefined/);
  });
});

test.describe('@4-1 category summary', () => {
  test('top N by amount, denominator = whole month (AC05)', async ({ page }, i) => {
    await open(page, '/finance');
    const items = page.getByTestId('summary-row');
    if (info(i) === 'mobile') {
      await expect(items).toHaveCount(3);
      await expect(items.first()).not.toContainText('%');
    } else {
      await expect(items).toHaveCount(4);
      await expect(items.nth(0)).toContainText('식비');
      await expect(items.nth(0)).toContainText('₩520,000');
      await expect(items.nth(0)).toContainText('42%');
      await expect(items.nth(1)).toContainText('구독·고정비');
      await expect(items.nth(1)).toContainText('18%');
      await expect(items.nth(2)).toContainText('생활');
      await expect(items.nth(3)).toContainText('교통');
      await expect(items.nth(3)).toContainText('15%');
    }
    await expect(items.nth(0)).toContainText('식비');
    // 기간/유형 Filter 로 변하지 않는다
    await page.getByRole('button', { name: '최근 30일' }).click();
    await page.getByRole('group', { name: '거래 유형' }).getByRole('button', { name: '수입' }).click();
    await expect(items.first()).toContainText('₩520,000');
    await expect(page.getByRole('link', { name: '리포트에서 자세히 보기 →' })).toHaveAttribute('href', '/finance/reports');
  });
});

test.describe('@4-1 list and filters', () => {
  test('date groups, rows, signs (AC10)', async ({ page }) => {
    await open(page, '/finance');
    const groups = page.getByTestId('day-group');
    await expect(groups.first().locator('h3')).toContainText('9월 16일 · 오늘');
    await expect(groups.first().locator('h3')).toContainText('−₩34,000');
    await expect(groups.nth(1).locator('h3')).toContainText('9월 15일 · 어제');
    await expect(groups.nth(1).locator('h3')).toContainText('−₩18,000');
    const dates = await groups.locator('h3 span:first-child').allInnerTexts();
    expect(dates[0]).toContain('16일');
    expect(dates.slice(0, 4).map((d) => parseInt(d.split('월 ')[1]))).toEqual([16, 15, 14, 12]);
    // 같은 날 입력 순(최근 입력이 위): 스타벅스 → 점심 백반 → 다이소 (Wireframe)
    const t0 = await groups.first().getByTestId('tx-row').allInnerTexts();
    expect(t0.map((x) => x.split('\n')[0])).toEqual(['스타벅스', '점심 백반', '다이소']);
    await expect(row(page, '스타벅스')).toContainText('−₩5,500');
    await expect(row(page, '9월 월급')).toContainText('+₩3,200,000');
    const text = await row(page, '스타벅스').innerText();
    expect(text).not.toMatch(/\d{4}[.-]\d{2}|\d{2}:\d{2}/);
    // 수입만 있는 날(9/10 용돈 + ...)이 아니라 수입 전용 날짜는 합계 숨김: 9/10 은 수입만
    const g10 = groups.filter({ hasText: '9월 10일' });
    await expect(g10.locator('h3')).not.toContainText('₩');
    await expect(page.locator('main')).not.toContainText(/₩0|−₩0/);
  });

  test('period filters (AC07)', async ({ page }) => {
    await open(page, '/finance');
    await expect(rows(page)).toHaveCount(16);
    await page.getByRole('button', { name: '최근 30일' }).click();
    await expect(page).toHaveURL(/period=30d/);
    await expect(rows(page)).toHaveCount(19); // 8/17 제외
    await expect(page.getByTestId('period-range')).toHaveText('2026.08.18 ~ 2026.09.16');
    await page.getByRole('button', { name: '기간 직접 선택' }).click();
    const picker = page.getByRole('group', { name: '기간 직접 선택' });
    await picker.getByLabel('시작일').fill('2026-09-10');
    await picker.getByLabel('종료일').fill('2026-09-05');
    await expect(picker.getByRole('button', { name: '적용' })).toBeDisabled();
    await expect(picker.getByRole('alert')).toBeVisible();
    await picker.getByLabel('종료일').fill('2026-09-15');
    await picker.getByRole('button', { name: '적용' }).click();
    await expect(page.getByTestId('period-range')).toHaveText('2026.09.10 ~ 2026.09.15');
    await expect(page).toHaveURL(/period=custom&from=2026-09-10&to=2026-09-15/);
    await expect(rows(page)).toHaveCount(6);
    await expect(page.getByTestId('result-count')).toHaveText('6건 · 2026.09.10 ~ 2026.09.15');
    await page.getByRole('button', { name: '이번 달' }).click();
    await expect(rows(page)).toHaveCount(16);
  });

  test('type, category, method AND + labels + reset (AC08 AC09)', async ({ page }) => {
    await open(page, '/finance');
    const type = page.getByRole('group', { name: '거래 유형' });
    await expect(page.getByLabel('결제/입금 방식')).toBeVisible();
    await type.getByRole('button', { name: '지출' }).click();
    await expect(page.getByLabel('결제수단')).toBeVisible();
    await expect(page.getByLabel('결제수단').locator('option')).toHaveText(['전체', '신용카드', '체크카드', '현금', '계좌이체', '기타']);
    await page.getByLabel('카테고리', { exact: true }).selectOption({ label: '식비' });
    await page.getByLabel('결제수단').selectOption('credit');
    await expect(rows(page)).toHaveCount(4); // 스타벅스·마트·회식·외식
    // 유형 변경: 카테고리 유지, 방식은 전체
    await type.getByRole('button', { name: '수입' }).click();
    await expect(page.getByLabel('입금 방식').locator('option')).toHaveText(['전체', '계좌이체', '현금', '기타']);
    await expect(page.getByLabel('입금 방식')).toHaveValue('');
    await expect(page.getByLabel('카테고리', { exact: true })).toHaveValue('cat_food');
    await expect(page.getByTestId('finance-empty')).toHaveAttribute('data-empty', 'filter');
    // 카테고리 Option = 기본 13 + 내 카테고리
    await expect(page.getByLabel('카테고리', { exact: true }).locator('option')).toHaveCount(1 + 13 + 2);
    // 검색 + 초기화: 필터 초기화는 검색어/기간 유지
    await search(page).fill('월급');
    await page.getByRole('button', { name: '필터 초기화' }).first().click();
    await expect(search(page)).toHaveValue('월급');
    await expect(rows(page)).toHaveCount(1);
    await expect(type.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true');
    await search(page).fill('');
    await expect(rows(page)).toHaveCount(16);
  });

  test('search matches title or memo (AC09)', async ({ page }) => {
    await open(page, '/finance');
    await search(page).fill('커피');
    await expect(rows(page)).toHaveCount(1);
    await expect(row(page, '스타벅스')).toBeVisible();
    await search(page).fill('용돈');
    await expect(rows(page)).toHaveCount(1); // 제목 '용돈' + 메모 '부모님 용돈' = 같은 거래 1건
  });
});

test.describe('@4-1 detail, receipt, delete', () => {
  test('open, content order, switch row, ESC (AC11 AC12)', async ({ page }, i) => {
    await open(page, '/finance');
    await row(page, '스타벅스').click();
    const d = drawer(page);
    await expect(d).toBeVisible();
    await expect(row(page, '스타벅스')).toHaveAttribute('aria-pressed', 'true');
    const body = (await d.locator('[data-testid="transaction-detail"]').innerText()).replace(/\s+/g, ' ');
    const order = ['지출', '스타벅스', '−₩5,500', '카테고리', '식비', '날짜', '2026.09.16', '결제수단', '신용카드', '메모', '아침 커피', '영수증'];
    let at = -1;
    for (const k of order) {
      const idx = body.indexOf(k, at + 1);
      expect(idx, k).toBeGreaterThan(at);
      at = idx;
    }
    await expect(d.getByRole('button', { name: '수정' })).toBeVisible();
    await expect(d.getByRole('button', { name: '삭제' })).toBeVisible();
    await expect(page).toHaveURL(/tx=fx-tx-/);
    if (info(i) === 'mobile') {
      expect(await page.locator('[data-overlay="drawer"] [data-testid="backdrop"]').count()).toBe(1);
      const box = await d.boundingBox();
      expect(box!.y + box!.height).toBeGreaterThanOrEqual(843);
      await page.locator('[data-testid="backdrop"]').click({ position: { x: 190, y: 40 } });
    } else {
      // Non-modal: Backdrop 없음, 다른 Row 로 내용 교체
      await expect(page.getByTestId('backdrop')).toHaveCount(0);
      const w = (await d.boundingBox())!.width;
      expect(w).toBeLessThanOrEqual(352 + 1);
      await row(page, '점심 백반').click();
      await expect(d.getByRole('heading', { name: '점심 백반' })).toBeVisible();
      await expect(row(page, '점심 백반')).toHaveAttribute('aria-pressed', 'true');
      await expect(row(page, '스타벅스')).toHaveAttribute('aria-pressed', 'false');
      await expect(d).toHaveCount(1);
      await page.keyboard.press('Escape');
    }
    await expect(d).toHaveCount(0);
    await expect(rows(page).and(page.locator('[aria-pressed="true"]'))).toHaveCount(0);
    await expect(page).not.toHaveURL(/tx=/);
    // Filter 상태 유지
  });

  test('closing keeps period/filter/search (AC11)', async ({ page }) => {
    await open(page, '/finance');
    await page.getByRole('button', { name: '최근 30일' }).click();
    await search(page).fill('월');
    await row(page, '9월 월급').click();
    await expect(drawer(page)).toBeVisible();
    await page.getByRole('dialog', { name: '거래 상세' }).getByRole('button', { name: '닫기' }).click();
    await expect(page).toHaveURL(/period=30d/);
    await expect(search(page)).toHaveValue('월');
    await expect(page).not.toHaveURL(/tx=/);
  });

  test('no-receipt and income detail wording (AC12)', async ({ page }) => {
    await open(page, '/finance');
    await row(page, '9월 월급').click();
    const d = drawer(page);
    await expect(d).toContainText('수입');
    await expect(d).toContainText('입금 방식');
    await expect(d).toContainText('메모 없음');
    await expect(d).toContainText('첨부된 영수증 없음');
    await expect(d).toContainText('+₩3,200,000');
  });

  test('receipt preview modal keeps detail open (AC13)', async ({ page }) => {
    await open(page, '/finance');
    await row(page, '스타벅스').click();
    await drawer(page).getByRole('button', { name: '영수증 보기' }).click();
    const m = page.getByRole('dialog', { name: '영수증 미리보기' });
    await expect(m).toBeVisible();
    await expect(m.getByTestId('receipt-image')).toBeVisible();
    expect(await m.getByTestId('receipt-image').evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await expect(m.getByRole('link')).toHaveCount(0);
    await expect(m.getByRole('button')).toHaveCount(1); // 닫기만
    await m.getByRole('button', { name: '닫기' }).click();
    await expect(m).toHaveCount(0);
    await expect(drawer(page)).toBeVisible();
  });

  test('delete: confirm, cancel keeps, confirm removes + recalculates (AC14 AC16)', async ({ page }) => {
    await open(page, '/finance');
    await row(page, '다이소').click();
    await drawer(page).getByRole('button', { name: '삭제' }).click();
    const c = page.getByRole('alertdialog');
    await expect(c).toContainText('이 거래를 삭제할까요?');
    await expect(c).toContainText('삭제한 거래는 거래 목록에서 제거됩니다.');
    await c.getByRole('button', { name: '취소' }).click();
    await expect(drawer(page)).toBeVisible();
    await expect(rows(page)).toHaveCount(16);
    await drawer(page).getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await expect(drawer(page)).toHaveCount(0);
    await expect(rows(page)).toHaveCount(15);
    await expect(row(page, '다이소')).toHaveCount(0);
    await expect(page.getByText('거래가 삭제되었습니다.')).toBeVisible();
    await expect(kpi(page, 'expense')).toContainText('₩1,221,000');
    await expect(page.getByTestId('day-group').first().locator('h3')).toContainText('−₩15,000');
    await expect(page.getByTestId('summary-row').filter({ hasText: '생활' })).toContainText('₩181,000');
    expect((await dump(page, 'transactions')).length).toBe(19);
  });

  test('undo restores at original position, detail stays closed (AC15)', async ({ page }) => {
    await open(page, '/finance');
    await row(page, '점심 백반').click();
    await drawer(page).getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await page.getByRole('button', { name: '되돌리기' }).click();
    await expect(rows(page)).toHaveCount(16);
    const t0 = await page.getByTestId('day-group').first().getByTestId('tx-row').allInnerTexts();
    expect(t0.map((x) => x.split('\n')[0])).toEqual(['스타벅스', '점심 백반', '다이소']);
    await expect(drawer(page)).toHaveCount(0);
    await expect(kpi(page, 'expense')).toContainText('₩1,240,000');
  });

  test('toast 5s confirm deletes receipt; 2nd delete confirms 1st (AC15)', async ({ page }) => {
    await open(page, '/finance');
    await row(page, '스타벅스').click();
    await drawer(page).getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    expect((await dump(page, 'receipts')).length).toBe(1); // Undo 가능 구간: 영수증 유지
    await row(page, '택시').click();
    await drawer(page).getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await expect(page.getByText('거래가 삭제되었습니다.')).toHaveCount(1);
    await expect.poll(async () => (await dump(page, 'receipts')).length).toBe(0); // 이전 삭제 확정
    await page.waitForTimeout(5300);
    await expect(page.getByText('거래가 삭제되었습니다.')).toHaveCount(0);
    expect((await dump(page, 'transactions')).length).toBe(18);
  });

  test('page leave confirms; undo with receipt restores blob (AC15)', async ({ page }) => {
    await open(page, '/finance');
    await row(page, '스타벅스').click();
    await drawer(page).getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await page.getByRole('button', { name: '되돌리기' }).click();
    expect((await dump(page, 'receipts')).length).toBe(1);
    await row(page, '스타벅스').click();
    await drawer(page).getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await page.getByRole('navigation', { name: '가계부 탭' }).getByRole('link', { name: '예산 현황' }).click();
    await expect.poll(async () => (await dump(page, 'receipts')).length).toBe(0);
  });

  test('delete failure toast + retry (AC14)', async ({ page }) => {
    await open(page, '/finance');
    await row(page, '택시').click();
    await page.evaluate(() => window.__myerp.fault.set({ target: 'transactions.write', mode: 'fail' }));
    await drawer(page).getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await expect(page.getByText('거래를 삭제하지 못했습니다.')).toBeVisible();
    await expect(rows(page)).toHaveCount(16);
    await page.evaluate(() => window.__myerp.fault.clear());
    await page.getByRole('button', { name: '재시도' }).click();
    await expect(rows(page)).toHaveCount(15);
  });
});

test.describe('@4-1 empty, loading, error', () => {
  test('four empty states + last-delete (AC17)', async ({ page }) => {
    await open(page, '/finance', ['finance-empty']);
    const e = page.getByTestId('finance-empty');
    await expect(page.getByText('이 기간에 등록된 거래가 없습니다.')).toBeVisible();
    await expect(page.getByText('기간을 바꾸거나 새 거래를 입력해 보세요.')).toBeVisible();
    await expect(e.getByRole('button', { name: '+ 거래 입력' }).or(e.getByRole('button', { name: '+ 입력' }))).toBeVisible();
    await open(page, '/finance?type=income&category=cat_food');
    await expect(page.getByText('조건에 맞는 거래가 없습니다.')).toBeVisible();
    await expect(e.getByRole('button', { name: '필터 초기화' })).toBeVisible();
    await e.getByRole('button', { name: '필터 초기화' }).click();
    await expect(rows(page)).toHaveCount(16);
    await search(page).fill('zzz없음');
    await expect(page.getByText('검색 결과가 없습니다.')).toBeVisible();
    await expect(e).toContainText('zzz없음');
    await expect(e.getByRole('button', { name: '검색어 지우기' })).toBeVisible();
    await page.getByRole('group', { name: '거래 유형' }).getByRole('button', { name: '수입' }).click();
    await expect(page.getByText('현재 검색어와 필터 조건에 맞는 거래가 없습니다.')).toBeVisible();
    await expect(e.getByRole('button', { name: '필터 초기화' })).toBeVisible();
    await e.getByRole('button', { name: '검색어 지우기' }).click();
    await expect(search(page)).toHaveValue('');
    await expect(rows(page)).toHaveCount(2); // 수입 필터는 유지
  });

  test('deleting the last transaction shows the period empty state (AC17)', async ({ page }) => {
    await open(page, '/finance', ['finance-empty']);
    await page.evaluate(async () => {
      await window.__myerp.seed({
        transactions: [{ id: 'one', type: 'expense', title: '유일한 거래', amount: 1000, categoryId: 'cat_food', date: '2026-09-16', method: 'cash', createdAt: '2026-09-16T09:00:00', updatedAt: '' }],
      });
    });
    await row(page, '유일한 거래').click();
    await drawer(page).getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await expect(page.getByText('이 기간에 등록된 거래가 없습니다.')).toBeVisible();
  });

  test('loading: header/filter usable, areas skeleton (AC18)', async ({ page }) => {
    await open(page, '/calendar');
    await page.evaluate(() => window.__myerp.fault.set({ target: 'transactions.read', mode: 'delay', ms: 1500 }));
    await page.evaluate(() => {
      history.pushState({}, '', '/finance');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByTestId('kpi-skeleton')).toBeVisible();
    await expect(page.getByTestId('list-skeleton')).toBeVisible();
    await expect(page.getByRole('heading', { name: '가계부', level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: /^\+ (거래 )?입력$/ })).toBeEnabled();
    await page.getByRole('group', { name: '거래 유형' }).getByRole('button', { name: '지출' }).click();
    await expect(page.getByRole('group', { name: '거래 유형' }).getByRole('button', { name: '지출' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('kpi-skeleton')).toHaveCount(0, { timeout: 5000 });
  });

  test('read failure shows retry (AC18)', async ({ page }) => {
    await open(page, '/calendar');
    await page.evaluate(() => window.__myerp.fault.set({ target: 'transactions.read', mode: 'fail' }));
    await page.evaluate(() => {
      history.pushState({}, '', '/finance');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByRole('alert').filter({ hasText: '거래를 불러오지 못했습니다.' })).toBeVisible();
    await page.evaluate(() => window.__myerp.fault.clear());
    await page.getByRole('button', { name: '다시 시도' }).click();
    await expect(page.getByTestId('kpi-skeleton')).toHaveCount(0);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
});

test.describe('@4-1 responsive', () => {
  test('layout per viewport (AC19)', async ({ page }, i) => {
    await open(page, '/finance');
    await expect(rows(page).first()).toBeVisible();
    const xs = await page.locator('[data-kpi]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().x)));
    const cols = new Set(xs).size;
    if (info(i) === 'desktop') expect(cols).toBe(4);
    else expect(cols).toBe(2);
    await row(page, '스타벅스').click();
    const d = drawer(page);
    const box = (await d.boundingBox())!;
    if (info(i) === 'mobile') {
      expect(box.width).toBeGreaterThanOrEqual(388);
      // Row 2줄: 카테고리/결제수단이 거래명 아래
      await page.keyboard.press('Escape');
      const r = (await row(page, '다이소').boundingBox())!;
      expect(r.height).toBeGreaterThanOrEqual(44);
      const lines = await row(page, '다이소').locator('> span').count();
      expect(lines).toBe(2);
      await expect(page.getByRole('group', { name: '거래 유형' })).toBeVisible();
      await expect(page.getByRole('group', { name: '기간' })).toBeVisible();
    } else {
      expect(box.width).toBeLessThanOrEqual(352 + 1);
      expect(box.width).toBeGreaterThan(300);
      await expect(page.getByTestId('backdrop')).toHaveCount(0);
    }
    const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sw).toBeLessThanOrEqual(1);
  });

  test('dense data: long title / large amount do not overflow (AC21)', async ({ page }) => {
    await open(page, '/finance?period=30d', ['finance-dense']);
    await expect(rows(page).first()).toBeVisible();
    const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sw).toBeLessThanOrEqual(1);
    await search(page).fill('큰 금액');
    await page.getByRole('button', { name: '기간 직접 선택' }).click();
    await page.getByLabel('시작일').fill('2026-09-30');
    await page.getByLabel('종료일').fill('2026-09-30');
    await page.getByRole('button', { name: '적용' }).click();
    await expect(row(page, '큰 금액')).toContainText('−₩999,999,999');
  });
});

test.describe('@4-1 URL query', () => {
  test('filters survive reload; ?tx opens detail; unknown tx ignored (AC20)', async ({ page }) => {
    await open(page, '/finance?period=custom&from=2026-09-01&to=2026-09-30&type=expense&category=cat_food&method=credit&q=%EC%99%B8%EC%8B%9D');
    await expect(rows(page)).toHaveCount(1);
    await page.reload();
    await page.waitForFunction(() => '__myerp' in window);
    await expect(rows(page)).toHaveCount(1);
    await expect(row(page, '저녁 외식')).toBeVisible();
    await expect(search(page)).toHaveValue('외식');
    await expect(page.getByLabel('카테고리', { exact: true })).toHaveValue('cat_food');
    await expect(page.getByLabel('결제수단')).toHaveValue('credit');
    await expect(page.getByTestId('period-range')).toHaveText('2026.09.01 ~ 2026.09.30');
    // ?tx
    const id = await row(page, '저녁 외식').evaluate(() => '');
    void id;
    const txId = (await dump(page, 'transactions')).find((t) => t.title === '저녁 외식')!.id as string;
    await page.evaluate((u) => {
      history.replaceState({}, '', u);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, `/finance?period=custom&from=2026-09-01&to=2026-09-30&tx=${txId}`);
    await expect(drawer(page)).toBeVisible();
    await expect(drawer(page).getByRole('heading', { name: '저녁 외식' })).toBeVisible();
    await expect(row(page, '저녁 외식')).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expect(drawer(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await page.evaluate(() => {
      history.replaceState({}, '', '/finance?period=custom&from=2026-09-01&to=2026-09-30&tx=nope');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(rows(page).first()).toBeVisible();
    await expect(drawer(page)).toHaveCount(0);
  });

  test('invalid custom range rejected (AC21)', async ({ page }) => {
    await open(page, '/finance?period=custom&from=2026-09-20&to=2026-09-01');
    await expect(page.getByRole('button', { name: '이번 달' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('period-range')).toHaveText('2026.09.01 ~ 2026.09.30');
    await expect(rows(page)).toHaveCount(16);
  });

  test('Dashboard entry queries show selected filters; back goes to previous page (AC22)', async ({ page }) => {
    await open(page, '/');
    await page.evaluate(() => {
      history.pushState({}, '', '/finance?period=month&type=all');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByRole('button', { name: '이번 달' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('group', { name: '거래 유형' }).getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true');
    await page.evaluate(() => {
      history.pushState({}, '', '/finance?period=month&category=cat_food');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByLabel('카테고리', { exact: true })).toHaveValue('cat_food');
    await expect(rows(page)).toHaveCount(5);
    await page.getByRole('group', { name: '거래 유형' }).getByRole('button', { name: '지출' }).click();
    await page.goBack();
    await page.goBack();
    await expect(page).toHaveURL(/localhost:5173\/$/);
  });
});

test.describe('@4-1 a11y', () => {
  test('row is a button with spoken amount; Enter/Space select; axe (AC23)', async ({ page }) => {
    await open(page, '/finance');
    const r = row(page, '스타벅스');
    await expect(r).toHaveAttribute('aria-label', /마이너스 5,500원/);
    await expect(row(page, '9월 월급')).toHaveAttribute('aria-label', /플러스 3,200,000원/);
    await r.focus();
    await page.keyboard.press('Enter');
    await expect(drawer(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer(page)).toHaveCount(0);
    await row(page, '점심 백반').focus();
    await page.keyboard.press('Space');
    await expect(drawer(page)).toBeVisible();
    // 부호 기호가 색과 별개로 존재
    await expect(row(page, '점심 백반')).toContainText('−');
    let res = await new AxeBuilder({ page }).include('main').analyze();
    expect(severe(res)).toEqual([]);
    res = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
    expect(severe(res)).toEqual([]);
    // 경고 상태는 텍스트로도 구분
    await open(page, '/finance', ['finance-budget-states'], '2026-03-20T09:00');
    await expect(kpi(page, 'remaining')).toContainText('⚠');
    await expect(kpi(page, 'remaining')).toContainText('92% 사용');
  });
});

test.describe('@4-1 regression BUG-4-1-01..03', () => {
  test('detail buttons order 수정 then 삭제 (BUG-4-1-01)', async ({ page }) => {
    await open(page, '/finance');
    await row(page, '스타벅스').click();
    await expect(drawer(page).getByRole('button', { name: '삭제' })).toBeVisible();
    const names = await drawer(page).locator('[data-testid="transaction-detail"] button').evaluateAll((els) =>
      els.map((e) => ({ t: (e.textContent ?? '').trim(), x: e.getBoundingClientRect().x })).filter((b) => b.t === '수정' || b.t === '삭제'),
    );
    expect(names.map((n) => n.t)).toEqual(['수정', '삭제']);
    expect(names[0].x).toBeLessThan(names[1].x);
  });

  test('read failure does not show fake KPI values (BUG-4-1-02)', async ({ page }) => {
    await open(page, '/calendar');
    await page.evaluate(() => window.__myerp.fault.set({ target: 'transactions.read', mode: 'fail' }));
    await page.evaluate(() => {
      history.pushState({}, '', '/finance');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByText('이번 달 요약을 불러오지 못했습니다.')).toBeVisible();
    await expect(page.locator('[data-kpi]')).toHaveCount(0);
    await expect(page.getByText('이번 달 지출이 없습니다.')).toHaveCount(0);
  });

  test('back-to-back filter changes all land in URL (BUG-4-1-03)', async ({ page }) => {
    for (let n = 0; n < 5; n++) {
      await open(page, '/finance');
      await expect(rows(page).first()).toBeVisible();
      await page.getByRole('group', { name: '거래 유형' }).getByRole('button', { name: '지출' }).click();
      await page.getByLabel('카테고리', { exact: true }).selectOption('cat_food');
      await page.getByLabel('결제수단').selectOption('credit');
      await expect(page).toHaveURL(/type=expense/);
      await expect(page).toHaveURL(/category=cat_food/);
      await expect(page).toHaveURL(/method=credit/);
    }
  });
});
