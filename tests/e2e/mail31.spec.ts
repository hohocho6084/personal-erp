import { expect, test, type Page } from '@playwright/test';

// @3-1 메일 받은편지함 · 상세 (3 Viewport). 기준 시각 2026-09-30 (수) 12:00. Fixture mail-basic (__myerp.mail).
type MailState = { connection?: string; fixture?: string; listError?: boolean; bodyError?: boolean; delayMs?: number };

async function open(page: Page, url = '/mail', mail: MailState | null = { connection: 'connected' }) {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(async (m) => {
    await window.__myerp.reset();
    window.__myerp.setNow('2026-09-30T12:00');
    if (m) (window.__myerp.mail.setState as (p: unknown) => void)(m);
  }, mail);
  await page.evaluate((x) => {
    history.pushState({}, '', x);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, url);
}
const setMail = (page: Page, m: MailState) => page.evaluate((x) => (window.__myerp.mail.setState as (p: unknown) => void)(x), m);
const fb = (page: Page, name: string) => page.getByRole('group', { name: '메일 필터' }).getByRole('button', { name, exact: true });
const rows = (page: Page) => page.getByTestId('mail-row');
const ids = async (page: Page) => {
  await rows(page).first().waitFor();
  return rows(page).evaluateAll((els) => els.map((e) => e.getAttribute('data-mail-id')));
};
const dialog = (page: Page) => page.getByRole('dialog', { name: '메일 상세' });
const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) <= 767;

test.describe('@3-1 mail inbox', () => {
  test('page frame, count, scope note, no mail search (AC01)', async ({ page }) => {
    await open(page);
    await expect(page.getByRole('heading', { name: '메일', level: 1 })).toBeVisible();
    await expect(page.getByText('안 읽은 메일과 최근 7일 동안 읽은 메일이 표시됩니다.')).toBeVisible();
    await expect(page.getByTestId('gmail-chip')).toHaveText(/Gmail · 연결됨/);
    await expect(fb(page, '전체')).toHaveAttribute('aria-pressed', 'true');
    await expect(fb(page, '안 읽음')).toBeVisible();
    await expect(fb(page, '읽음')).toBeVisible();
    // 보이는 메일: 안읽음 5(card/office/kepco/before/xss) + 읽음 7일 이내 4(study/read3/read7/after)
    await expect(page.getByTestId('mail-count')).toHaveText('9건 · 안 읽음 5');
    await expect(page.getByTestId('mail-scope-note')).toHaveText('7일이 지난 읽은 메일은 이 목록에서만 제외됩니다. Gmail 원본은 삭제되지 않습니다.');
    await expect(page.getByTestId('mail-page').getByRole('searchbox')).toHaveCount(0);
  });

  test('visibility, order, filters (AC02)', async ({ page }) => {
    await open(page);
    expect(await ids(page)).toEqual(['m-card', 'm-study', 'm-after', 'm-before', 'm-xss', 'm-office', 'm-read3', 'm-read7', 'm-kepco']);
    await fb(page, '안 읽음').click();
    expect(await ids(page)).toEqual(['m-card', 'm-before', 'm-xss', 'm-office', 'm-kepco']);
    await fb(page, '읽음').click();
    expect(await ids(page)).toEqual(['m-study', 'm-after', 'm-read3', 'm-read7']);
    await expect(page.getByTestId('mail-count')).toHaveText('4건');
  });

  test('row anatomy and time format (AC03 AC15)', async ({ page }) => {
    await open(page);
    const card = page.locator('[data-mail-id="m-card"]');
    await expect(card).toHaveAttribute('data-read', 'false');
    await expect(card.getByLabel('안 읽음')).toHaveText('●');
    await expect(card.getByTestId('mail-time')).toHaveText('오늘 09:12');
    await expect(card.getByTestId('mail-attach')).toContainText('📎');
    const read = page.locator('[data-mail-id="m-study"]');
    await expect(read.getByLabel('읽음')).toHaveText('○');
    const office = page.locator('[data-mail-id="m-office"]');
    await expect(office.getByTestId('mail-time')).toHaveText('09.27');
    await expect(office.getByTestId('mail-attach')).toHaveCount(isMobile(page) ? 0 : 1);
    if (!isMobile(page)) await expect(office.getByTestId('mail-attach')).toHaveText('');
    await expect(page.locator('[data-mail-id="m-before"]').getByTestId('mail-time')).toHaveText('09.29');
    await expect(page.locator('[data-mail-id="m-after"]').getByTestId('mail-time')).toHaveText('오늘 00:00');
    // 긴 제목은 말줄임(1줄) — Desktop
    if (!isMobile(page)) {
      const o = await office.getByTestId('mail-subject').evaluate((e) => getComputedStyle(e).textOverflow);
      expect(o).toBe('ellipsis');
    }
  });

  test('detail Modal/Sheet, read state unchanged, open link (AC04 AC05)', async ({ page }) => {
    await open(page, '/mail?filter=unread');
    const trigger = page.locator('[data-mail-id="m-card"]');
    await trigger.click();
    const d = dialog(page);
    await expect(d).toBeVisible();
    await expect(d.getByTestId('mail-detail-subject')).toHaveText('[국민카드] 9월 이용대금 명세서가 발송되었습니다');
    await expect(d.getByTestId('mail-detail-state')).toHaveText('● 안 읽음');
    await expect(d.getByTestId('mail-detail-sender')).toHaveText('국민카드 <noreply@example.com>');
    await expect(d.getByTestId('mail-detail-time')).toHaveText('2026.09.30 (수) 09:12');
    await expect(d.getByTestId('mail-detail-attach')).toHaveText('📎 첨부파일 있음 · Gmail에서 확인');
    await expect(d.getByTestId('mail-detail-body')).toContainText('40. 이번 달 이용 내역');
    for (const n of ['답장', '전달', '삭제', '보관', '별표', '읽음으로 표시']) await expect(d.getByRole('button', { name: n })).toHaveCount(0);
    const link = d.getByRole('link', { name: /Gmail에서 열기/ });
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(link).toHaveAttribute('href', /m-card/);
    // Modal vs Sheet
    const box = await d.boundingBox();
    if (isMobile(page)) expect(box!.width).toBeGreaterThanOrEqual(389);
    else expect(box!.width).toBeLessThan(700);
    // 배경 유지
    await expect(page.getByTestId('mail-row').first()).toBeAttached();
    await d.getByRole('button', { name: '닫기', exact: true }).first().click();
    await expect(d).toHaveCount(0);
    await expect(page).toHaveURL(/filter=unread/);
    await expect(page.locator('[data-mail-id="m-card"]')).toHaveAttribute('data-read', 'false');
    // ESC / Backdrop
    await trigger.click();
    await page.keyboard.press('Escape');
    await expect(d).toHaveCount(0);
    if (!isMobile(page)) {
      // Full-height Sheet(Mobile)에는 Backdrop 영역이 없다
      await trigger.click();
      await page.getByTestId('backdrop').click({ position: { x: 5, y: 5 } });
      await expect(d).toHaveCount(0);
    }
    // 읽은 메일 상세는 ○ 읽음, 첨부 없으면 줄 숨김
    await fb(page, '전체').click();
    await page.locator('[data-mail-id="m-read3"]').click();
    await expect(d.getByTestId('mail-detail-state')).toHaveText('○ 읽음');
    await expect(d.getByTestId('mail-detail-attach')).toHaveCount(0);
  });

  test('empty states (AC06 AC07)', async ({ page }) => {
    await open(page, '/mail', null); // 기본 = NullProvider
    await expect(page.getByTestId('gmail-chip')).toHaveText(/Gmail · 미연동/);
    await expect(page.getByText('Gmail이 연결되어 있지 않습니다')).toBeVisible();
    await expect(page.getByText('Gmail을 연결하면 최근 메일과 안 읽은 메일을 확인할 수 있습니다.')).toBeVisible();
    await expect(fb(page, '전체')).toBeVisible();
    await expect(rows(page)).toHaveCount(0);
    await page.getByRole('link', { name: 'Gmail 연결' }).click();
    await expect(page).toHaveURL(/\/settings\/integrations/);

    await open(page, '/mail', { connection: 'connected', fixture: 'mail-empty' });
    await expect(page.getByText('표시할 메일이 없습니다.')).toBeVisible();
    await fb(page, '안 읽음').click();
    await expect(page.getByText('안 읽은 메일이 없습니다.')).toBeVisible();
    await fb(page, '읽음').click();
    await expect(page.getByText('최근 7일 동안 읽은 메일이 없습니다.')).toBeVisible();
    await setMail(page, { fixture: 'mail-read-only' });
    await fb(page, '안 읽음').click();
    await expect(page.getByText('안 읽은 메일이 없습니다.')).toBeVisible();
  });

  test('loading skeleton and error retry (AC08 AC09)', async ({ page }) => {
    await open(page, '/mail', { connection: 'connected', delayMs: 1200 });
    await expect(page.getByTestId('mail-loading')).toBeVisible();
    await expect(page.getByRole('heading', { name: '메일', level: 1 })).toBeVisible();
    await expect(fb(page, '전체')).toBeVisible();
    await expect(rows(page).first()).toBeVisible({ timeout: 5000 });

    await setMail(page, { delayMs: 0, listError: true });
    await expect(page.getByText('⚠ 메일을 불러오지 못했습니다.')).toBeVisible();
    await expect(page.getByRole('heading', { name: '메일', level: 1 })).toBeVisible();
    await setMail(page, { listError: false });
    await expect(rows(page).first()).toBeVisible();

    // 본문 Loading / Error
    await setMail(page, { delayMs: 1200 });
    await page.locator('[data-mail-id="m-card"]').click();
    await expect(dialog(page).getByTestId('mail-body-loading')).toBeVisible();
    await expect(dialog(page).getByTestId('mail-detail-subject')).toBeVisible();
    await expect(dialog(page).getByTestId('mail-detail-body')).toBeVisible({ timeout: 5000 });
    await dialog(page).getByRole('button', { name: '닫기', exact: true }).first().click();
    await setMail(page, { delayMs: 0, bodyError: true });
    await page.locator('[data-mail-id="m-card"]').click();
    await expect(dialog(page).getByText('⚠ 메일 본문을 불러오지 못했습니다.')).toBeVisible();
    await expect(dialog(page).getByRole('link', { name: /Gmail에서 열기/ })).toBeVisible();
    await setMail(page, { bodyError: false });
    await dialog(page).getByRole('button', { name: '다시 시도' }).click();
    await expect(dialog(page).getByTestId('mail-detail-body')).toBeVisible();
  });

  test('gmail status chip 4 states + navigation (AC10)', async ({ page }) => {
    await open(page);
    const chip = page.getByTestId('gmail-chip');
    for (const [c, t] of [
      ['disconnected', '○ Gmail · 미연동'],
      ['connected', '● Gmail · 연결됨'],
      ['syncing', '↻ Gmail · 동기화 중'],
      ['error', '⚠ Gmail · 연동 오류'],
    ]) {
      await setMail(page, { connection: c });
      await expect(chip).toContainText(t);
    }
    await setMail(page, { connection: 'syncing' });
    await expect(page.getByTestId('mail-loading')).toBeVisible();
    await setMail(page, { connection: 'error' });
    await expect(page.getByText('⚠ 메일을 불러오지 못했습니다.')).toBeVisible();
    await chip.click();
    await expect(page).toHaveURL(/\/settings\/integrations/);
  });

  test('XSS: body rendered as plain text (AC12)', async ({ page }) => {
    await open(page, '/mail?filter=unread');
    await page.locator('[data-mail-id="m-xss"]').click();
    const body = dialog(page).getByTestId('mail-detail-body');
    await expect(body).toContainText('<script>window.__xss=1</script><b>굵게</b>');
    await expect(dialog(page).locator('script, b, img')).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
  });

  test('mobile row layout (AC13)', async ({ page }) => {
    test.skip(!isMobile(page), 'Mobile only');
    await open(page);
    const row = page.locator('[data-mail-id="m-office"]');
    await expect(row.getByTestId('mail-sender')).toBeVisible();
    const lines = await row.getByTestId('mail-subject').evaluate((e) => getComputedStyle(e).webkitLineClamp);
    expect(lines).toBe('2');
    await expect(row.getByTestId('mail-attach')).toHaveCount(0);
    await expect(page.locator('[data-mail-id="m-card"]').getByTestId('mail-attach')).toHaveCount(1);
    const g = page.getByRole('group', { name: '메일 필터' });
    expect((await g.boundingBox())!.width).toBeGreaterThan(330);
    expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });

  test('filter query persists and falls back (AC14)', async ({ page }) => {
    await open(page, '/mail?filter=unread');
    await expect(fb(page, '안 읽음')).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await page.waitForFunction(() => '__myerp' in window);
    await page.evaluate(() => window.__myerp.setNow('2026-09-30T12:00'));
    await expect(fb(page, '안 읽음')).toHaveAttribute('aria-pressed', 'true');
    expect((await ids(page)).length).toBeGreaterThan(0);
    await open(page, '/mail?filter=read');
    await expect(fb(page, '읽음')).toHaveAttribute('aria-pressed', 'true');
    await open(page, '/mail?filter=bogus');
    await expect(fb(page, '전체')).toHaveAttribute('aria-pressed', 'true');
    await fb(page, '읽음').click();
    await expect(page).toHaveURL(/filter=read/);
  });
});
