import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// @5-3 설정 › 데이터 관리 (JSON 내보내기 · 가져오기) (3 Viewport). 기준 시각 2026-09-30 12:00
async function open(page: Page, fixtures: string[] = ['finance-basic']) {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(
    async (fx) => {
      await window.__myerp.reset();
      window.__myerp.setNow('2026-09-30T12:00');
      for (const f of fx) await window.__myerp.seedFixture(f as never);
    },
    fixtures,
  );
  await page.goto('/settings/data');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(() => window.__myerp.setNow('2026-09-30T12:00'));
}
const isMobile = (i: { project: { name: string } }) => i.project.name === 'mobile';
const txCount = (page: Page) => page.evaluate(() => window.__myerp.dump('transactions').then((r) => r.length));
const fileInput = (page: Page) => page.getByTestId('import-file');

async function exportFile(page: Page): Promise<string> {
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: '데이터 내보내기' }).click();
  const d = await dl;
  expect(d.suggestedFilename()).toBe('myerp-backup-2026-09-30.json');
  const p = await d.path();
  return (await import('node:fs')).readFileSync(p, 'utf8');
}
const pick = async (page: Page, content: string, name = 'b.json') => {
  await page.getByRole('button', { name: '데이터 가져오기' }).click();
  await fileInput(page).setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(content) });
  await page.getByRole('button', { name: '검증' }).click();
};

test.describe('@5-3 data backup', () => {
  test('page content (AC01 AC09)', async ({ page }, info) => {
    await open(page);
    await expect(page.getByRole('heading', { name: '데이터 내보내기' })).toBeVisible();
    await expect(page.getByTestId('export-filename')).toHaveText('myerp-backup-YYYY-MM-DD.json');
    const scope = page.getByTestId('backup-scope');
    await expect(scope).toContainText('일정 · 거래 · 카테고리(내 카테고리) · 예산 · 반복 결제 · 메모 · 할 일 · 설정(주 시작일) · Dashboard 위젯 Layout');
    await expect(scope).toContainText('Gmail 원본 메일 · Google Calendar 외부 일정 · 외부 서비스가 원본인 데이터 · 영수증 이미지');
    await expect(page.getByTestId('data-scope-note')).toContainText('JSON 전체 백업 / 복원만 제공합니다. 자동 · 예약 · Cloud 백업은 없습니다.');
    if (isMobile(info)) {
      await expect(page.getByTestId('data-scope-note')).toContainText('Gmail 원본 메일 · 외부 일정 · 영수증 이미지는 포함되지 않습니다.');
      const a = await page.getByTestId('export-card').boundingBox();
      const b = await page.getByTestId('import-card').boundingBox();
      expect(b!.y).toBeGreaterThan(a!.y + a!.height - 1);
    } else {
      await expect(page.getByText('백업한 JSON 파일로 복원합니다.')).toBeVisible();
      await expect(page.getByText('현재 MY.ERP 데이터는 모두 파일 내용으로 대체됩니다.')).toBeVisible();
    }
  });

  test('export: file content, no network, no receipts (AC02 AC10)', async ({ page }) => {
    await open(page);
    const reqs: string[] = [];
    page.on('request', (r) => { if (!r.url().startsWith('http://localhost:5173') && !r.url().startsWith('blob:') && !r.url().startsWith('data:')) reqs.push(r.url()); });
    const text = await exportFile(page);
    const j = JSON.parse(text);
    expect(j.app).toBe('myerp');
    expect(j.schemaVersion).toBe(1);
    expect(typeof j.exportedAt).toBe('string');
    expect(j.data.transactions.length).toBeGreaterThan(5);
    expect(text).not.toContain('receiptId');
    expect(text).not.toContain('blob');
    expect(Object.keys(j.data).sort()).toEqual(['budgets', 'categories', 'events', 'memos', 'recurringRules', 'transactions']);
    await expect(page.getByTestId('export-state')).toHaveAttribute('data-state', 'done');
    await expect(page.getByTestId('export-state')).toContainText('myerp-backup-2026-09-30.json');
    expect(reqs).toEqual([]);
  });

  test('import flow A -> B -> C -> D -> E -> F, replace + receipts gone (AC03 AC04 AC05)', async ({ page }) => {
    await open(page);
    const text = await exportFile(page);
    const n = await txCount(page);
    await page.evaluate(async () => {
      await window.__myerp.reset();
      window.__myerp.setNow('2026-09-30T12:00');
      await window.__myerp.seedFixture('calendar-basic' as never);
    });
    expect(await txCount(page)).toBe(0);
    await page.getByRole('button', { name: '데이터 가져오기' }).click();
    const st = page.getByTestId('import-state');
    await expect(st).toHaveAttribute('data-state', 'pick');
    await expect(st).toContainText('JSON 파일만 선택 가능');
    await expect(page.getByRole('button', { name: '검증' })).toBeDisabled();
    await fileInput(page).setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(text) });
    await expect(page.getByTestId('import-filename')).toHaveText('b.json');
    await page.getByRole('button', { name: '검증' }).click();
    await expect(st).toHaveAttribute('data-state', 'valid');
    await expect(st).toContainText('복원할 수 있는 파일입니다.');
    await expect(page.getByTestId('import-summary')).toContainText('백업 일시 2026.09.30');
    await expect(page.getByTestId('import-summary')).toContainText('거래');
    await page.getByRole('button', { name: '복원', exact: true }).click();
    const dlg = page.getByRole('dialog', { name: '현재 데이터를 대체할까요?' });
    await expect(dlg).toContainText('현재 MY.ERP 데이터가 모두 파일 내용으로 바뀝니다. 되돌릴 수 없습니다.');
    await expect(dlg.getByRole('button', { name: '취소' })).toBeVisible();
    await expect(dlg.getByRole('button', { name: '대체하고 복원' })).toBeVisible();
    await expect(dlg.getByRole('button', { name: /병합/ })).toHaveCount(0);
    await dlg.getByRole('button', { name: '취소' }).click();
    await expect(st).toHaveAttribute('data-state', 'valid');
    await page.getByRole('button', { name: '복원', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: '대체하고 복원' }).click();
    await expect(st).toHaveAttribute('data-state', 'done');
    await expect(st).toContainText('복원이 완료되었습니다.');
    await expect(st).toContainText('영수증 이미지는 백업에 포함되지 않습니다.');
    expect(await txCount(page)).toBe(n);
    expect(await page.evaluate(() => window.__myerp.dump('events').then((r) => r.length))).toBe(0); // 병합 아님
    expect(await page.evaluate(() => window.__myerp.dump('receipts').then((r) => r.length))).toBe(0);
    await page.evaluate(() => {
      window.__myerp.setNow('2026-09-16T09:30');
      history.pushState({}, '', '/finance');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await page.getByRole('button', { name: /^스타벅스,/ }).click();
    await expect(page.getByRole('dialog', { name: '거래 상세' })).toContainText('첨부된 영수증 없음');
    await expect(page.locator('img')).toHaveCount(0);
  });

  test('settings + layout restored, undo cleared (AC05 AC07)', async ({ page }) => {
    await open(page);
    await page.evaluate(() => {
      window.__myerp.settings.setWeekStart('sun');
    });
    const text = await exportFile(page);
    const j = JSON.parse(text);
    expect(j.settings.weekStart).toBe('sun');
    j.dashboardLayout = { schemaVersion: 1, desktop: { items: [{ id: 'nope', size: 'x', x: 0, y: 0 }] }, mobile: null };
    await page.evaluate(() => window.__myerp.settings.setWeekStart('mon'));
    await page.evaluate(() => window.__myerp.toast.undo('삭제했습니다'));
    await pick(page, JSON.stringify(j));
    await page.getByRole('button', { name: '복원', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: '대체하고 복원' }).click();
    await expect(page.getByTestId('import-state')).toHaveAttribute('data-state', 'done');
    expect(await page.evaluate(() => window.__myerp.settings.get())).toBe('sun');
    expect(await page.evaluate(() => localStorage.getItem('myerp.dashboard.layout.v1'))).toBeNull(); // 잘못된 Layout = Default
    await expect(page.getByText('삭제했습니다')).toHaveCount(0);
  });

  test('invalid files -> State G, data untouched (AC06 AC10)', async ({ page }) => {
    await open(page);
    const n = await txCount(page);
    const good = JSON.parse(await exportFile(page));
    const cases: Record<string, string> = {
      corrupt: '{ nope',
      other: JSON.stringify({ hello: 'world' }),
      missing: JSON.stringify({ ...good, settings: undefined }),
      type: JSON.stringify({ ...good, data: { ...good.data, transactions: [{ ...good.data.transactions[0], amount: 'x' }] } }),
      newer: JSON.stringify({ ...good, schemaVersion: 99 }),
      ref: JSON.stringify({ ...good, data: { ...good.data, transactions: [{ ...good.data.transactions[0], categoryId: 'cat_ghost' }] } }),
      dup: JSON.stringify({ ...good, data: { ...good.data, transactions: [good.data.transactions[0], good.data.transactions[0]] } }),
    };
    for (const [k, c] of Object.entries(cases)) {
      await pick(page, c, `${k}.json`);
      const st = page.getByTestId('import-state');
      await expect(st).toHaveAttribute('data-state', 'invalid');
      await expect(st.getByRole('alert')).toContainText('복원할 수 없는 파일입니다.');
      await expect(st).toContainText('MY.ERP에서 내보낸 JSON 파일을 선택해 주세요.');
      await expect(page.getByRole('button', { name: '복원', exact: true })).toHaveCount(0);
      expect(await txCount(page)).toBe(n);
      await page.getByRole('button', { name: '다른 파일 선택' }).click();
      await expect(st).toHaveAttribute('data-state', 'pick');
      await page.getByRole('button', { name: '취소' }).click();
    }
  });

  test('write failure rolls back (AC07)', async ({ page }) => {
    await open(page);
    const good = JSON.parse(await exportFile(page));
    good.data.transactions = good.data.transactions.slice(0, 1);
    const n = await txCount(page);
    await pick(page, JSON.stringify(good));
    await expect(page.getByTestId('import-state')).toHaveAttribute('data-state', 'valid');
    await page.evaluate(() => window.__myerp.fault.set({ target: 'transactions.write', mode: 'fail' }));
    await page.getByRole('button', { name: '복원', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: '대체하고 복원' }).click();
    await expect(page.getByTestId('import-state')).toHaveAttribute('data-state', 'failed');
    await expect(page.getByTestId('import-state').getByRole('alert')).toContainText('기존 데이터는 그대로입니다');
    expect(await txCount(page)).toBe(n);
  });

  test('empty data backup round-trip, emoji (AC10)', async ({ page }) => {
    await open(page, []);
    await page.evaluate(() => window.__myerp.seed({ memos: [{ id: 'm1', body: '한글 메모 🎉', isTask: false, done: false, createdAt: 'a', updatedAt: 'b' }] }));
    const text = await exportFile(page);
    await page.evaluate(async () => { await window.__myerp.reset(); window.__myerp.setNow('2026-09-30T12:00'); });
    await pick(page, text);
    await page.getByRole('button', { name: '복원', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: '대체하고 복원' }).click();
    await expect(page.getByTestId('import-state')).toHaveAttribute('data-state', 'done');
    expect((await page.evaluate(() => window.__myerp.dump('memos')))[0]).toMatchObject({ body: '한글 메모 🎉' });
    // 빈 백업
    await page.evaluate(async () => { await window.__myerp.reset(); window.__myerp.setNow('2026-09-30T12:00'); });
    const empty = await exportFile(page);
    await pick(page, empty);
    await expect(page.getByTestId('import-state')).toHaveAttribute('data-state', 'valid');
  });

  test('a11y: status/alert, buttons disabled while busy (AC11)', async ({ page }) => {
    await open(page);
    const good = await exportFile(page);
    await page.getByRole('button', { name: '데이터 가져오기' }).click();
    await fileInput(page).setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(good) });
    await page.getByRole('button', { name: '검증' }).click();
    await expect(page.getByTestId('import-state').getByRole('status')).toContainText('복원할 수 있는 파일입니다.');
    await page.evaluate(() => window.__myerp.fault.set({ target: 'restore.write', mode: 'delay', ms: 800 }));
    await page.getByRole('button', { name: '복원', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: '대체하고 복원' }).click();
    await expect(page.getByTestId('import-state').getByRole('status')).toContainText('데이터를 복원하는 중입니다…');
    await expect(page.getByRole('button', { name: '데이터 내보내기' })).toBeDisabled();
    await expect(page.getByRole('button', { name: '데이터 가져오기' })).toBeDisabled();
    await expect(page.getByTestId('import-state')).toHaveAttribute('data-state', 'done');
    const r = await new AxeBuilder({ page }).analyze();
    expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  });

  test('mobile confirm is a bottom sheet (AC04 AC09)', async ({ page }, info) => {
    test.skip(!isMobile(info), 'mobile only');
    await open(page);
    const text = await exportFile(page);
    await pick(page, text);
    await page.getByRole('button', { name: '복원', exact: true }).click();
    const dlg = page.getByRole('dialog', { name: '현재 데이터를 대체할까요?' });
    const box = await dlg.boundingBox();
    expect(box!.y + box!.height).toBeGreaterThan(844 - 4);
    expect(box!.y).toBeGreaterThan(200);
  });
});
