import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// @4-5 예정·반복 결제 · 4-5-1 설정 Sheet (3 Viewport). 기준 시각 2026-09-29 (finance-recurring)
type Fx = 'finance-recurring' | 'finance-empty';
type Rule = { id: string; createdAt: string; title: string; amount: number; freq: string; startDate: string; categoryId: string; method: string };
type Tx = { id: string; title: string; date: string; recurringRuleId?: string; recurringOccurrence?: string; amount: number; type: string; categoryId: string; method: string; memo?: string };

async function open(page: Page, fx: Fx = 'finance-recurring', now = '2026-09-29T09:00', url = '/finance/recurring') {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(
    async ([n, f]) => {
      await window.__myerp.reset();
      window.__myerp.setNow(n as string);
      await window.__myerp.seedFixture(f as never);
    },
    [now, fx] as const,
  );
  await go(page, url);
}
async function go(page: Page, u: string) {
  await page.evaluate((x) => {
    history.pushState({}, '', x);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, u);
}
const info = (i: { project: { name: string } }) => i.project.name;
const pg = (page: Page) => page.getByTestId('recurring-page');
const row = (page: Page, id: string) => page.locator(`[data-rule-id="${id}"]`);
const sheet = (page: Page, name: '반복 결제 추가' | '반복 결제 수정') => page.getByRole('dialog', { name });
const rules = (page: Page) => page.evaluate(() => window.__myerp.dump('recurringRules')) as Promise<Rule[]>;
const txs = (page: Page) => page.evaluate(() => window.__myerp.dump('transactions')) as Promise<Tx[]>;
const order = (page: Page) => page.locator('[data-rule-id]').evaluateAll((els) => els.map((e) => e.getAttribute('data-rule-id')));

test.describe('@4-5 recurring', () => {
  test('layout, sort, columns, notice (AC01 AC03)', async ({ page }, i) => {
    await open(page);
    const p = pg(page);
    await expect(p.getByRole('link', { name: '‹ 가계부' })).toBeVisible();
    await expect(p.getByRole('heading', { name: '예정 · 반복 결제', level: 1 })).toBeVisible();
    await expect(p.getByText('직접 등록한 반복 결제의 다음 예정일을 확인하세요.')).toBeVisible();
    await expect(p.getByRole('button', { name: info(i) === 'mobile' ? '+ 반복' : '+ 반복 결제' })).toBeVisible();
    expect(await order(page)).toEqual(['rr-lunch', 'rr-rent', 'rr-netflix', 'rr-car']);
    if (info(i) !== 'mobile') {
      for (const h of ['거래명', '금액', '다음 예정일', '주기', '카테고리 · 결제수단']) await expect(p.getByRole('columnheader', { name: h })).toBeVisible();
    }
    const lunch = row(page, 'rr-lunch');
    await expect(lunch.getByTestId('overdue-label')).toHaveText('⚠ 지난 결제 · 미기록');
    await expect(lunch).toContainText('09.28 (월)');
    await expect(lunch).toContainText('−₩45,000');
    await expect(lunch).toContainText('매주');
    await expect(lunch).toContainText('식비');
    await expect(row(page, 'rr-rent')).toContainText('10.01 (목)');
    await expect(row(page, 'rr-rent')).toContainText('매월');
    await expect(row(page, 'rr-rent')).toContainText('주거');
    await expect(row(page, 'rr-car')).toContainText('2027.03.14');
    await expect(row(page, 'rr-car')).toContainText('매년');
    await expect(row(page, 'rr-rent').getByTestId('overdue-label')).toHaveCount(0);
    for (const id of ['rr-lunch', 'rr-rent', 'rr-netflix', 'rr-car']) await expect(row(page, id).getByRole('button', { name: /지출로 기록/ })).toBeVisible();
    await expect(p.getByTestId('recurring-notice')).toHaveText('예정 결제는 자동으로 거래가 되지 않습니다. [지출로 기록]에서 확인하고 저장해야 실제 지출로 기록됩니다.');
    await expect(p.getByText(/매일|격주|Custom/)).toHaveCount(0);
    // 자동 생성 없음: 결제일이 지나도 거래 수 그대로
    expect((await txs(page)).length).toBe(5);
  });

  test('record as expense: prefill, lock, cancel, save (AC04 AC05)', async ({ page }, i) => {
    await open(page);
    const before = (await txs(page)).length;
    await row(page, 'rr-lunch').getByRole('button', { name: '도시락 정기 배송 지출로 기록' }).click();
    const f = page.getByRole('dialog', { name: '거래 입력' });
    await expect(f).toBeVisible();
    await expect(f.getByRole('radio', { name: '지출' })).toHaveAttribute('aria-checked', 'true');
    await expect(f.getByRole('radio', { name: '수입' })).toHaveAttribute('aria-disabled', 'true');
    await expect(f.getByLabel(/거래명/)).toHaveValue('도시락 정기 배송');
    await expect(f.getByLabel(/금액/)).toHaveValue('45,000');
    await expect(f.getByLabel(/카테고리/)).toHaveValue('cat_food');
    await expect(f.getByLabel(/결제수단/)).toHaveValue('debit');
    await expect(f.getByLabel(/날짜/)).toHaveValue('2026.09.28');
    await expect(f.getByLabel(/메모/)).toHaveValue('');
    // 취소: 거래 없음, 회차 그대로
    await f.getByRole('button', { name: '취소' }).click();
    await expect(f).toHaveCount(0);
    expect((await txs(page)).length).toBe(before);
    await expect(row(page, 'rr-lunch').getByTestId('overdue-label')).toBeVisible();
    // 저장
    await row(page, 'rr-lunch').getByRole('button', { name: /지출로 기록/ }).click();
    await f.getByRole('button', { name: '저장' }).click();
    await expect(f).toHaveCount(0);
    await expect(row(page, 'rr-lunch')).toContainText('10.05 (월)');
    await expect(row(page, 'rr-lunch').getByTestId('overdue-label')).toHaveCount(0);
    const all = await txs(page);
    expect(all.length).toBe(before + 1);
    const made = all.find((t) => t.recurringOccurrence === '2026-09-28')!;
    expect(made).toMatchObject({ recurringRuleId: 'rr-lunch', type: 'expense', amount: 45000, date: '2026-09-28' });
    expect(order(page)).resolves.toEqual(['rr-rent', 'rr-netflix', 'rr-lunch', 'rr-car']);
    // 거래 상세: 반복 결제에서 생성됨
    await go(page, '/finance');
    await expect(page.getByTestId('finance-list')).toBeVisible();
    await page.getByTestId('tx-row').filter({ hasText: '도시락 정기 배송' }).first().click();
    await expect(page.getByTestId('recurring-origin')).toHaveText('반복 결제에서 생성됨');
    void i;
  });

  test('changed date on record still marks the occurrence (AC05)', async ({ page }) => {
    await open(page);
    await row(page, 'rr-rent').getByRole('button', { name: /지출로 기록/ }).click();
    const f = page.getByRole('dialog', { name: '거래 입력' });
    await f.getByLabel(/날짜/).fill('2026.10.02');
    await f.getByLabel(/메모/).fill('집주인 확인');
    await f.getByRole('button', { name: '저장' }).click();
    await expect(row(page, 'rr-rent')).toContainText('11.01');
    const t = (await txs(page)).find((x) => x.recurringRuleId === 'rr-rent' && x.date === '2026-10-02')!;
    expect(t.recurringOccurrence).toBe('2026-10-01');
    expect(t.memo).toBe('집주인 확인');
  });

  test('new rule sheet: fields, hint, validation, save (AC06 AC07)', async ({ page }, i) => {
    await open(page);
    await pg(page).getByRole('button', { name: /^\+ 반복/ }).first().click();
    const s = sheet(page, '반복 결제 추가');
    await expect(s).toBeVisible();
    for (const l of [/거래명/, /금액/, /카테고리/, /결제수단/, /시작일/]) await expect(s.getByLabel(l)).toBeVisible();
    await expect(s.getByRole('radio')).toHaveCount(3);
    for (const n of ['매주', '매월', '매년']) await expect(s.getByRole('radio', { name: n })).toBeVisible();
    await expect(s.getByRole('button', { name: '삭제' })).toHaveCount(0);
    const box = (await s.boundingBox())!;
    if (info(i) === 'mobile') expect(box.y).toBeGreaterThan(100);
    else expect(box.x + box.width).toBeGreaterThan(page.viewportSize()!.width - 4);
    // 검증
    await s.getByRole('button', { name: '저장' }).click();
    await expect(s.getByText('거래명을 입력해주세요.')).toBeVisible();
    await expect(s.getByText('금액을 입력해주세요.')).toBeVisible();
    await expect(s.getByText('카테고리를 선택해주세요.')).toBeVisible();
    await expect(s.getByText('결제수단을 선택해주세요.')).toBeVisible();
    await expect(s.getByText('반복 주기를 선택해주세요.')).toBeVisible();
    await expect(s.getByText('시작일을 입력해주세요.')).toBeVisible();
    expect((await rules(page)).length).toBe(4);
    await s.getByLabel(/금액/).fill('0');
    await s.getByRole('button', { name: '저장' }).click();
    await expect(s.getByText('0보다 큰 금액을 입력해주세요.')).toBeVisible();
    // 입력 + 보조 Text
    await s.getByLabel(/거래명/).fill('헬스장');
    await s.getByLabel(/금액/).fill('55000');
    await expect(s.getByLabel(/금액/)).toHaveValue('55,000');
    await s.getByLabel(/카테고리/).selectOption('cat_health');
    await s.getByLabel(/결제수단/).selectOption('credit');
    await s.getByRole('radio', { name: '매월' }).click();
    await s.getByLabel(/시작일/).fill('20261015');
    await expect(s.getByTestId('cadence-hint')).toHaveText('매월 15일마다 예정');
    await s.getByRole('radio', { name: '매주' }).click();
    await expect(s.getByTestId('cadence-hint')).toHaveText('매주 목요일마다 예정');
    await s.getByRole('radio', { name: '매월' }).click();
    await s.getByRole('button', { name: '저장' }).click();
    await expect(s).toHaveCount(0);
    await expect(row(page, (await rules(page)).find((r) => r.title === '헬스장')!.id)).toContainText('10.15 (목)');
    const saved = (await rules(page)).find((r) => r.title === '헬스장')!;
    expect(saved).toMatchObject({ amount: 55000, freq: 'monthly', startDate: '2026-10-15', categoryId: 'cat_health', method: 'credit' });
  });

  test('past start date does not pile up; end-of-month rule (AC12)', async ({ page }) => {
    await open(page, 'finance-empty');
    await pg(page).getByRole('button', { name: /^\+ 반복/ }).first().click();
    const s = sheet(page, '반복 결제 추가');
    await s.getByLabel(/거래명/).fill('월말 결제');
    await s.getByLabel(/금액/).fill('1000');
    await s.getByLabel(/카테고리/).selectOption('cat_etc');
    await s.getByLabel(/결제수단/).selectOption('cash');
    await s.getByRole('radio', { name: '매월' }).click();
    await s.getByLabel(/시작일/).fill('20250131');
    await expect(s.getByTestId('cadence-hint')).toContainText('매월 31일마다 예정');
    await s.getByRole('button', { name: '저장' }).click();
    const r = (await rules(page))[0];
    await expect(row(page, r.id)).toContainText('09.30 (수)'); // 오늘 9/29 이후 첫 회차 = 9/30, 과거 회차 미누적
    await expect(row(page, r.id).getByTestId('overdue-label')).toHaveCount(0);
  });

  test('edit prefill, save, row click, esc/cancel (AC06 AC07)', async ({ page }) => {
    await open(page);
    await row(page, 'rr-rent').getByText('월세').first().click();
    let s = sheet(page, '반복 결제 수정');
    await expect(s.getByLabel(/거래명/)).toHaveValue('월세');
    await expect(s.getByLabel(/금액/)).toHaveValue('700,000');
    await expect(s.getByLabel(/카테고리/)).toHaveValue('cat_housing');
    await expect(s.getByLabel(/결제수단/)).toHaveValue('transfer');
    await expect(s.getByRole('radio', { name: '매월' })).toHaveAttribute('aria-checked', 'true');
    await expect(s.getByLabel(/시작일/)).toHaveValue('2026.01.01');
    await expect(s.getByTestId('cadence-hint')).toHaveText('매월 1일마다 예정');
    await expect(s.getByRole('button', { name: '삭제' })).toBeVisible();
    await s.getByLabel(/금액/).fill('750000');
    await page.keyboard.press('Escape');
    await expect(s).toHaveCount(0);
    expect((await rules(page)).find((r) => r.id === 'rr-rent')!.amount).toBe(700000);
    await row(page, 'rr-rent').getByText('월세').first().click();
    s = sheet(page, '반복 결제 수정');
    await s.getByRole('button', { name: '취소' }).click();
    await expect(s).toHaveCount(0);
    await row(page, 'rr-rent').getByText('월세').first().click();
    s = sheet(page, '반복 결제 수정');
    await s.getByLabel(/금액/).fill('750000');
    await s.getByRole('button', { name: '저장' }).click();
    await expect(s).toHaveCount(0);
    await expect(row(page, 'rr-rent')).toContainText('−₩750,000');
    expect((await rules(page)).find((r) => r.id === 'rr-rent')!.createdAt).toBe('2026-09-01T09:00:00');
  });

  test('delete confirm modal nested over sheet (AC08)', async ({ page }) => {
    await open(page);
    const before = (await txs(page)).length;
    await row(page, 'rr-rent').getByText('월세').first().click();
    const s = sheet(page, '반복 결제 수정');
    await s.getByRole('button', { name: '삭제' }).click();
    const c = page.getByRole('alertdialog', { name: '반복 결제를 삭제할까요?' });
    await expect(c).toBeVisible();
    await expect(c).toContainText("'월세' 반복 규칙이 삭제되어 이후 예정 결제가 더 이상 표시되지 않습니다. 이미 기록한 거래는 유지됩니다.");
    await expect(page.locator('[data-dimmed="true"]')).toHaveCount(1); // 아래 Sheet Dimmed
    await c.getByRole('button', { name: '취소' }).click();
    await expect(c).toHaveCount(0);
    await expect(s).toBeVisible();
    expect((await rules(page)).length).toBe(4);
    await s.getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog', { name: '반복 결제를 삭제할까요?' }).getByRole('button', { name: '삭제' }).click();
    await expect(s).toHaveCount(0);
    await expect(row(page, 'rr-rent')).toHaveCount(0);
    expect((await rules(page)).length).toBe(3);
    expect((await txs(page)).length).toBe(before); // 기록한 거래 유지
    await expect(page.getByText(/되돌리기/)).toHaveCount(0); // Undo 없음
  });

  test('empty state (AC09)', async ({ page }) => {
    await open(page, 'finance-empty');
    const p = pg(page);
    await expect(p.getByRole('heading', { name: '예정 · 반복 결제', level: 1 })).toBeVisible();
    await expect(p.getByText('등록된 반복 결제가 없습니다.')).toBeVisible();
    await expect(p.getByText('월세 · 구독료처럼 반복되는 지출을 등록해 두면 예정일을 확인할 수 있습니다.')).toBeVisible();
    await expect(p.getByRole('button', { name: '+ 반복 결제' }).last()).toBeVisible();
    await expect(p.getByTestId('recurring-notice')).toBeVisible();
  });

  test('loading skeleton keeps header (AC10)', async ({ page }) => {
    await open(page, 'finance-recurring', '2026-09-29T09:00', '/calendar');
    await page.evaluate(() => window.__myerp.fault.set({ target: 'recurringRules.read', mode: 'delay', ms: 1500 }));
    await go(page, '/finance/recurring');
    await expect(page.getByTestId('recurring-skeleton')).toBeVisible();
    await expect(pg(page).getByRole('heading', { name: '예정 · 반복 결제', level: 1 })).toBeVisible();
    await expect(page.getByTestId('recurring-skeleton')).toHaveCount(0, { timeout: 5000 });
    await expect(row(page, 'rr-lunch')).toBeVisible();
  });

  test('mobile rows (AC11)', async ({ page }, i) => {
    test.skip(info(i) !== 'mobile', 'mobile only');
    await open(page);
    const lunch = row(page, 'rr-lunch');
    await expect(lunch).toContainText('⚠ 지난 결제 · 미기록');
    await expect(lunch).toContainText('09.28 (월) · 매주 · 식비');
    await expect(page.getByRole('table')).toHaveCount(0);
    const w = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(w).toBeLessThanOrEqual(0);
    await lunch.getByRole('button', { name: /지출로 기록/ }).click();
    const f = page.getByRole('dialog', { name: '거래 입력' });
    const box = (await f.boundingBox())!;
    expect(box.y).toBeGreaterThan(40);
    expect(box.y + box.height).toBeGreaterThan(page.viewportSize()!.height - 4);
  });

  test('persist across reload (AC13)', async ({ page }) => {
    await open(page);
    await row(page, 'rr-lunch').getByRole('button', { name: /지출로 기록/ }).click();
    await page.getByRole('dialog', { name: '거래 입력' }).getByRole('button', { name: '저장' }).click();
    await expect(row(page, 'rr-lunch')).toContainText('10.05 (월)');
    await page.reload();
    await page.waitForFunction(() => '__myerp' in window);
    await page.evaluate(() => window.__myerp.setNow('2026-09-29T09:00'));
    await go(page, '/finance');
    await go(page, '/finance/recurring');
    await expect(row(page, 'rr-lunch')).toContainText('10.05 (월)');
    await expect(row(page, 'rr-lunch').getByTestId('overdue-label')).toHaveCount(0);
  });

  test('a11y (axe) page and sheet', async ({ page }) => {
    await open(page);
    const r1 = await new AxeBuilder({ page }).include('[data-testid="recurring-page"]').analyze();
    expect(r1.violations.map((v) => v.id)).toEqual([]);
    await row(page, 'rr-rent').getByText('월세').first().click();
    const r2 = await new AxeBuilder({ page }).include('[data-testid="recurring-form"]').analyze();
    expect(r2.violations.map((v) => v.id)).toEqual([]);
  });
});
