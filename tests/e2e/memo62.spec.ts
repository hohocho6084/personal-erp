import { expect, test, type Page } from '@playwright/test';

// @6-2 메모 ↔ 일정/거래 연결 (3 Viewport). 기준 시각 2026-09-16 (수). Fixture memo-links.
type Memo = { id: string; body: string; linkedEventId?: string; linkedTransactionId?: string };

async function go(page: Page, u: string) {
  await page.evaluate((x) => {
    history.pushState({}, '', x);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, u);
}
async function open(page: Page, url = '/memo') {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(async () => {
    await window.__myerp.reset();
    window.__myerp.setNow('2026-09-16T09:00');
    await window.__myerp.seedFixture('memo-links' as never);
  });
  await go(page, url);
}
const memos = (page: Page) => page.evaluate(() => window.__myerp.dump('memos')) as Promise<Memo[]>;
const memoOf = async (page: Page, id: string) => (await memos(page)).find((m) => m.id === id)!;
const card = (page: Page, id: string) => page.locator(`[data-memo-id="${id}"]`);
const sheet = (page: Page, name: '메모 작성' | '메모 상세' | '메모 수정') => page.getByRole('dialog', { name });
const picker = (page: Page) => page.getByRole('dialog', { name: '연결 대상 선택' });
const eventForm = (page: Page) => page.getByRole('dialog', { name: '일정 추가' });
const txForm = (page: Page) => page.getByRole('dialog', { name: '거래 입력' });
const discard = (page: Page) => page.getByRole('alertdialog', { name: '변경사항이 저장되지 않았습니다.' });

async function openEdit(page: Page, id: string) {
  await card(page, id).getByTestId('memo-body').click();
  await sheet(page, '메모 상세').getByRole('button', { name: '수정' }).click();
  await expect(sheet(page, '메모 수정')).toBeVisible();
}

test.describe('@6-2 memo links', () => {
  test('card second line, shortcuts, disabled rules (AC03 AC10 AC12)', async ({ page }) => {
    await open(page);
    await expect(card(page, 'ml-both').getByTestId('memo-second')).toHaveText(['일정 연결 · 9/18 (금) 치과 진료', '거래 연결 · 치과 진료비 −₩38,000']);
    await expect(card(page, 'ml-both').getByRole('button', { name: '일정으로' })).toBeDisabled();
    await expect(card(page, 'ml-both').getByRole('button', { name: '지출로' })).toBeDisabled();
    await expect(card(page, 'ml-both').getByRole('button', { name: '지출 열기' })).toBeVisible();
    await expect(card(page, 'ml-tx').getByTestId('memo-second')).toHaveText('거래 연결 · 스타벅스 −₩5,500');
    await expect(card(page, 'ml-tx').getByRole('button', { name: '일정으로' })).toBeEnabled();
    await expect(card(page, 'ml-tx').getByRole('button', { name: '지출로' })).toBeDisabled();
    await expect(card(page, 'ml-plain').getByTestId('memo-second')).toHaveText('우유, 계란, 두부'); // 설명 우선
    await expect(card(page, 'ml-free').getByTestId('memo-second')).toHaveCount(0);
    await expect(card(page, 'ml-gone').getByTestId('memo-second')).toHaveText(['일정 연결 · 삭제된 일정', '거래 연결 · 삭제된 거래']);
    await expect(card(page, 'ml-gone').getByRole('button', { name: '지출 열기' })).toHaveCount(0);
  });

  test('[지출 열기] opens 4-1-1 selected (AC12)', async ({ page }) => {
    await open(page);
    await card(page, 'ml-tx').getByRole('button', { name: '지출 열기' }).click();
    await expect(page).toHaveURL(/\/finance\?tx=tx-starbucks/);
    await expect(page.getByTestId('transaction-detail')).toBeVisible();
    // 역방향: 연결된 메모 줄 (AC11)
    await expect(page.getByTestId('linked-memos')).toContainText('연결된 메모');
    await expect(page.getByTestId('linked-memo-title')).toHaveText('“스타벅스 영수증 정리”');
  });

  test('[일정으로] from card: prefill, empty date, cancel = no link, save = link (AC01)', async ({ page }) => {
    await open(page);
    await card(page, 'ml-free').getByRole('button', { name: '일정으로' }).click();
    const f = eventForm(page);
    await expect(f.getByLabel(/^제목/)).toHaveValue('새로 연결할 메모');
    await expect(f.getByLabel(/^날짜/)).toHaveValue('');
    await expect(f.getByTestId('event-form-notice')).toHaveText('메모에서 만든 일정입니다 — 저장 후 메모(6-2)로 돌아갑니다');
    await f.getByRole('button', { name: '취소' }).click();
    expect((await memoOf(page, 'ml-free')).linkedEventId).toBeUndefined();
    expect(((await page.evaluate(() => window.__myerp.dump('events'))) as unknown[]).length).toBe(2);
    await card(page, 'ml-free').getByRole('button', { name: '일정으로' }).click();
    await f.getByRole('button', { name: '저장' }).click(); // 날짜 없음
    await expect(f.getByText('날짜를 입력해 주세요')).toBeVisible();
    expect((await memoOf(page, 'ml-free')).linkedEventId).toBeUndefined();
    await f.getByLabel(/^날짜/).fill('2026-09-20');
    await f.getByRole('button', { name: '저장' }).click();
    await expect(card(page, 'ml-free').getByTestId('memo-second')).toHaveText('일정 연결 · 9/20 (일) 새로 연결할 메모');
    await expect(card(page, 'ml-free').getByRole('button', { name: '일정으로' })).toBeDisabled();
  });

  test('[지출로] from card: expense + memo prefill, save = link (AC02)', async ({ page }) => {
    await open(page);
    await card(page, 'ml-free').getByRole('button', { name: '지출로' }).click();
    const f = txForm(page);
    await expect(f.getByTestId('transaction-form')).toBeVisible();
    await expect(f.getByLabel(/^메모/)).toHaveValue('새로 연결할 메모');
    await f.getByRole('button', { name: '취소' }).click();
    await expect(f).toHaveCount(0);
    expect((await memoOf(page, 'ml-free')).linkedTransactionId).toBeUndefined();
    await card(page, 'ml-free').getByRole('button', { name: '지출로' }).click();
    await f.getByLabel(/^거래명/).fill('커피');
    await f.getByLabel(/^금액/).fill('4500');
    await f.getByLabel(/^카테고리/).selectOption('cat_food');
    await f.getByLabel(/^결제수단/).selectOption('credit');
    await f.getByRole('button', { name: '저장' }).click();
    await expect(card(page, 'ml-free').getByTestId('memo-second')).toHaveText('거래 연결 · 커피 −₩4,500');
    await expect(card(page, 'ml-free').getByRole('button', { name: '지출 열기' })).toBeVisible();
  });

  test('New memo: create buttons disabled until saved (AC03)', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: '+ 길게 쓰기' }).click();
    const s = sheet(page, '메모 작성');
    await expect(s.getByRole('button', { name: '일정으로 만들기' })).toBeDisabled();
    await expect(s.getByRole('button', { name: '지출로 만들기' })).toBeDisabled();
    await expect(s.getByRole('button', { name: '기존 항목 연결' })).toBeEnabled();
  });

  test('Detail rows, open 2-4 and come back (AC08)', async ({ page }) => {
    await open(page);
    await card(page, 'ml-both').getByTestId('memo-body').click();
    const s = sheet(page, '메모 상세');
    await expect(s.getByTestId('link-row-event')).toContainText('9/18 (금) 치과 진료');
    await expect(s.getByTestId('link-row-tx')).toContainText('치과 진료비');
    await expect(s.getByTestId('link-row-tx')).toContainText('−₩38,000');
    await expect(s.getByRole('button', { name: /연결 해제|일정으로 만들기|기존 항목 연결/ })).toHaveCount(0);
    await s.getByRole('button', { name: /^일정 .* 열기$/ }).click();
    const d = page.getByRole('dialog', { name: '일정 상세' });
    await expect(d).toBeVisible();
    await expect(d.getByTestId('linked-memo-title')).toHaveText('“치과 다시 예약하기”'); // AC11
    await page.keyboard.press('Escape');
    await expect(sheet(page, '메모 상세')).toBeVisible();
    // 거래 열기 → 4-1-1 → 닫으면 6-2 Detail
    await sheet(page, '메모 상세').getByRole('button', { name: /^거래 .* 열기$/ }).click();
    await expect(page).toHaveURL(/\/finance\?tx=tx-dental/);
    await expect(page.getByTestId('transaction-detail')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet(page, '메모 상세')).toBeVisible();
  });

  test('open from 2-4 reverse line: 6-2 shown, close returns to 2-4 (AC11)', async ({ page }) => {
    await open(page, '/calendar/day/2026-09-18');
    await page.locator('[data-event-card]', { hasText: '치과 진료' }).click();
    const d = page.getByRole('dialog', { name: '일정 상세' });
    await d.getByRole('button', { name: /연결된 메모/ }).click();
    await expect(sheet(page, '메모 상세')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet(page, '메모 상세')).toHaveCount(0);
    await expect(d).toBeVisible();
  });

  test('deleted originals stay as disabled rows; unlink only in Edit (AC10, AC09)', async ({ page }) => {
    await open(page);
    await card(page, 'ml-gone').getByTestId('memo-body').click();
    const s = sheet(page, '메모 상세');
    await expect(s.getByTestId('link-row-event')).toContainText('삭제된 일정');
    await expect(s.getByTestId('link-row-tx')).toContainText('삭제된 거래');
    await expect(s.getByRole('button', { name: /열기$/ })).toHaveCount(0);
    await s.getByRole('button', { name: '수정' }).click();
    const e = sheet(page, '메모 수정');
    await expect(e.getByRole('button', { name: '일정 연결 해제' })).toBeVisible();
    await e.getByRole('button', { name: '일정 연결 해제' }).click();
    await expect(e.getByTestId('link-row-event')).toHaveCount(0);
    expect((await memoOf(page, 'ml-gone')).linkedEventId).toBe('ev-gone'); // 저장 전에는 확정되지 않음
    await e.getByRole('button', { name: '저장' }).click();
    expect((await memoOf(page, 'ml-gone')).linkedEventId).toBeUndefined();
    expect((await memoOf(page, 'ml-gone')).linkedTransactionId).toBe('tx-gone');
  });

  test('unlink keeps originals (AC09)', async ({ page }) => {
    await open(page);
    await openEdit(page, 'ml-both');
    const e = sheet(page, '메모 수정');
    await e.getByRole('button', { name: '거래 연결 해제' }).click();
    await e.getByRole('button', { name: '저장' }).click();
    const m = await memoOf(page, 'ml-both');
    expect(m.linkedTransactionId).toBeUndefined();
    expect(m.linkedEventId).toBe('ev-dentist');
    expect(((await page.evaluate(() => window.__myerp.dump('transactions'))) as unknown[]).length).toBe(3);
  });

  test('picker: tabs, search, select -> Dirty -> save (AC05 AC06 AC07)', async ({ page }, i) => {
    await open(page);
    await openEdit(page, 'ml-free');
    const e = sheet(page, '메모 수정');
    await e.getByRole('button', { name: '기존 항목 연결' }).click();
    const p = picker(page);
    await expect(p).toBeVisible();
    await expect(sheet(page, '메모 수정')).toBeHidden(); // 6-2 숨김
    await expect(p.getByRole('tab', { name: '일정' })).toHaveAttribute('aria-selected', 'true');
    await expect(p.getByTestId('link-status')).toContainText('현재 연결: 없음 · 일정은 1개까지 연결할 수 있습니다.');
    await expect(p.getByTestId('link-result').first()).toContainText('2026.09.18 (금) 10:00');
    await p.getByLabel('일정 제목 검색').fill('생일 파티');
    await expect(p.getByTestId('link-empty')).toHaveText('검색 결과가 없습니다.');
    await expect(p.getByLabel('일정 제목 검색')).toHaveValue('생일 파티');
    await p.getByRole('tab', { name: '거래' }).click();
    await expect(p.getByTestId('link-result')).toHaveCount(3); // 다른 Tab 검색어 영향 없음
    await p.getByLabel('거래명 검색').fill('스타벅스');
    await expect(p.getByTestId('link-result')).toHaveCount(2);
    await expect(p.getByTestId('link-result').first()).toContainText('−₩5,500 · 2026.09.16');
    if (i.project.name === 'mobile') expect((await p.boundingBox())!.y).toBeGreaterThan(100); // Bottom Sheet
    await p.getByTestId('link-result').first().click();
    await expect(picker(page)).toHaveCount(0);
    await expect(e.getByTestId('link-row-tx')).toContainText('스타벅스');
    expect((await memoOf(page, 'ml-free')).linkedTransactionId).toBeUndefined(); // Dirty, 저장 전
    await e.getByRole('button', { name: '저장' }).click();
    expect((await memoOf(page, 'ml-free')).linkedTransactionId).toBe('tx-starbucks');
  });

  test('picker limit state and cancel returns to 6-2 (AC06 AC07)', async ({ page }) => {
    await open(page);
    await openEdit(page, 'ml-both');
    const e = sheet(page, '메모 수정');
    await e.getByRole('button', { name: '기존 항목 연결' }).click();
    const p = picker(page);
    await expect(p.getByTestId('link-status')).toContainText('현재 연결: 9/18 (금) 치과 진료');
    await expect(p.getByTestId('link-status')).toContainText('일정은 1개만 연결할 수 있습니다. 기존 연결을 해제한 후 선택해주세요.');
    for (const r of await p.getByTestId('link-result').all()) await expect(r).toBeDisabled();
    await expect(p.getByTestId('link-result').filter({ hasText: '연결됨' })).toHaveCount(1);
    await p.getByRole('tab', { name: '거래' }).click();
    await expect(p.getByTestId('link-status')).toContainText('현재 연결: 치과 진료비 −₩38,000');
    await page.keyboard.press('Escape');
    await expect(picker(page)).toHaveCount(0);
    await expect(e).toBeVisible();
  });

  test('create from Edit: dirty confirm first, prefill = last saved, return to 6-2 (AC01 AC04)', async ({ page }) => {
    await open(page);
    await openEdit(page, 'ml-free');
    const e = sheet(page, '메모 수정');
    await e.getByLabel(/^본문/).fill('수정 중인 본문');
    await e.getByRole('button', { name: '일정으로 만들기' }).click();
    await expect(discard(page)).toBeVisible();
    await discard(page).getByRole('button', { name: '계속 수정' }).click();
    await expect(e.getByLabel(/^본문/)).toHaveValue('수정 중인 본문');
    await e.getByRole('button', { name: '일정으로 만들기' }).click();
    await discard(page).getByRole('button', { name: '저장하지 않고 나가기' }).click();
    const f = eventForm(page);
    await expect(f.getByLabel(/^제목/)).toHaveValue('새로 연결할 메모'); // 마지막 저장값
    await f.getByLabel(/^날짜/).fill('2026-09-21');
    await f.getByRole('button', { name: '저장' }).click();
    const d = sheet(page, '메모 상세');
    await expect(d).toBeVisible();
    await expect(d.getByTestId('link-row-event')).toContainText('9/21 (월) 새로 연결할 메모');
    expect((await memoOf(page, 'ml-free')).body).toBe('새로 연결할 메모');
    // 취소 → 6-2 복귀, 연결 없음
    await d.getByRole('button', { name: '수정' }).click();
    await sheet(page, '메모 수정').getByRole('button', { name: '지출로 만들기' }).click();
    await txForm(page).getByRole('button', { name: '취소' }).click();
    await expect(sheet(page, '메모 상세')).toBeVisible();
    expect((await memoOf(page, 'ml-free')).linkedTransactionId).toBeUndefined();
  });

  test('delete original keeps link as "삭제된" and undo restores; memo delete + undo (AC10 AC13)', async ({ page }) => {
    await open(page, '/finance?tx=tx-dental');
    await page.getByTestId('transaction-detail').getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    expect((await memoOf(page, 'ml-both')).linkedTransactionId).toBe('tx-dental');
    await go(page, '/memo');
    await expect(card(page, 'ml-both').getByTestId('memo-second').nth(1)).toHaveText('거래 연결 · 삭제된 거래');
    // 메모 삭제 → Undo
    await card(page, 'ml-both').getByTestId('memo-body').click();
    await sheet(page, '메모 상세').getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await expect(card(page, 'ml-both')).toHaveCount(0);
    expect(((await page.evaluate(() => window.__myerp.dump('events'))) as unknown[]).length).toBe(2);
    await page.getByRole('button', { name: '되돌리기' }).click();
    await expect(card(page, 'ml-both')).toBeVisible();
    expect(await memoOf(page, 'ml-both')).toMatchObject({ linkedEventId: 'ev-dentist', linkedTransactionId: 'tx-dental' });
  });

  test('deleting a memo shows disabled "삭제된 메모" on 2-4 during undo, undo restores (AC11 BUG-6-2-01)', async ({ page }) => {
    await open(page, '/calendar/day/2026-09-18');
    await page.locator('[data-event-card]', { hasText: '치과 진료' }).click();
    const d = page.getByRole('dialog', { name: '일정 상세' });
    await d.getByRole('button', { name: /연결된 메모/ }).click();
    await sheet(page, '메모 상세').getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await expect(d.getByTestId('linked-memo-deleted')).toHaveText(/삭제된 메모/);
    await expect(d.getByRole('button', { name: /연결된 메모/ })).toHaveCount(0);
    await page.getByRole('button', { name: '되돌리기' }).click();
    await expect(d.getByTestId('linked-memo-title')).toHaveText('“치과 다시 예약하기”');
    await expect(d.getByTestId('linked-memo-deleted')).toHaveCount(0);
  });
});
