import { expect, test, type Page } from '@playwright/test';

// @5-1 설정 › 연동 · 해제 확인 · Sidebar 연동 박스 (3 Viewport)
type MailState = { connection?: string };
const GMAIL_DESC = {
  disconnected: 'Gmail을 연결하면 최근 메일과 안 읽은 메일을 메일(3-1)에서 확인할 수 있습니다.',
  syncing: '메일을 불러오는 중입니다.',
  error: '인증이 만료되었거나 오류가 발생했습니다. 다시 인증해 주세요.',
} as const;

async function open(page: Page, url = '/settings/integrations', mail: MailState | null = { connection: 'connected' }) {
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
const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) <= 767;
const isDesktop = (page: Page) => (page.viewportSize()?.width ?? 0) >= 1024;
const card = (page: Page) => page.getByTestId('gmail-card');

test.describe('@5-1 integrations', () => {
  test('frame, tabs, cards (AC01)', async ({ page }) => {
    await open(page);
    await expect(page.getByRole('heading', { name: '설정', level: 1 })).toBeVisible();
    await expect(page.getByText('연동 상태와 공통 환경, 데이터 백업을 관리합니다.')).toBeVisible();
    const tabs = page.getByRole('navigation', { name: '설정 탭' }).getByRole('link');
    await expect(tabs).toHaveText(['연동', '일반', '데이터 관리']);
    await expect(tabs.first()).toHaveAttribute('aria-current', 'page');
    await expect(card(page)).toBeVisible();
    await expect(page.getByTestId('gcal-card')).toBeVisible();
    await page.goto('/settings');
    await expect(page).toHaveURL(/\/settings\/integrations$/);
  });

  test('gmail state cards (AC02 AC09)', async ({ page }) => {
    await open(page, '/settings/integrations', null);
    // 기본(NullProvider) = 미연동
    await expect(page.getByTestId('gmail-status')).toHaveText('○ Gmail · 미연동');
    await expect(page.getByTestId('gmail-desc')).toHaveText(GMAIL_DESC.disconnected);
    await expect(card(page).getByRole('button')).toHaveText(['연결']);
    await setMail(page, { connection: 'connected' });
    await expect(page.getByTestId('gmail-status')).toHaveText('● Gmail · 연결됨');
    await expect(page.getByTestId('gmail-account')).toHaveText('sample@gmail.com');
    await expect(card(page).getByRole('link', { name: '메일 보기 →' })).toHaveAttribute('href', '/mail');
    await expect(card(page).getByRole('button', { name: '연결 해제' })).toBeEnabled();
    await expect(card(page).getByRole('button', { name: '연결' , exact: true })).toHaveCount(0);
    await setMail(page, { connection: 'syncing' });
    await expect(page.getByTestId('gmail-status')).toHaveText('↻ Gmail · 동기화 중');
    await expect(page.getByTestId('gmail-desc')).toHaveText(GMAIL_DESC.syncing);
    await expect(card(page).getByRole('button', { name: '연결 해제' })).toBeDisabled();
    await expect(card(page).getByRole('link', { name: '메일 보기 →' })).toHaveCount(0);
    await setMail(page, { connection: 'error' });
    await expect(page.getByTestId('gmail-status')).toHaveText('⚠ Gmail · 연동 오류');
    await expect(page.getByTestId('gmail-desc')).toHaveText(GMAIL_DESC.error);
    await expect(card(page).getByRole('button')).toHaveText(['재인증']);
    await setMail(page, { connection: 'disconnected' });
    await expect(card(page).getByRole('button')).toHaveText(['연결']);
  });

  test('google calendar phase 2 card (AC03)', async ({ page }) => {
    await open(page);
    const g = page.getByTestId('gcal-card');
    await expect(g).toContainText('◇ Phase 2 예정');
    await expect(g).toContainText('Google Calendar 연동은 이후 단계에서 제공됩니다. 현재 캘린더는 MY.ERP 일정만 표시합니다.');
    await expect(g.getByRole('button')).toHaveCount(0);
    await expect(g.getByRole('link')).toHaveCount(0);
  });

  test('disconnect confirm cancel / confirm (AC04 AC05)', async ({ page }) => {
    await open(page);
    await card(page).getByRole('button', { name: '연결 해제' }).click();
    const dlg = page.getByRole('dialog', { name: 'Gmail 연결을 해제할까요?' });
    await expect(dlg).toBeVisible();
    await expect(dlg).toContainText('해제하면 MY.ERP에서 메일을 더 이상 불러오지 않습니다.');
    await expect(dlg).toContainText('Gmail의 원본 메일은 삭제되지 않습니다. 다시 연결하면 최근 메일과 안 읽은 메일을 확인할 수 있습니다.');
    const box = await dlg.boundingBox();
    const vp = page.viewportSize()!;
    if (isMobile(page)) expect(box!.y + box!.height).toBeGreaterThan(vp.height - 2); // 하단 Sheet
    else expect(Math.abs(box!.x + box!.width / 2 - vp.width / 2)).toBeLessThan(2); // 중앙 Modal
    await dlg.getByRole('button', { name: '취소' }).click();
    await expect(dlg).toHaveCount(0);
    await expect(page.getByTestId('gmail-status')).toHaveText('● Gmail · 연결됨');
    await card(page).getByRole('button', { name: '연결 해제' }).click();
    await page.getByRole('dialog').getByRole('button', { name: '연결 해제' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByTestId('gmail-status')).toHaveText('○ Gmail · 미연동');
    await page.evaluate(() => {
      history.pushState({}, '', '/mail');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByTestId('gmail-chip')).toHaveText(/Gmail · 미연동/);
  });

  test('connect / reauthenticate call provider; Null is no-op (AC06)', async ({ page }) => {
    await open(page, '/settings/integrations', null);
    await card(page).getByRole('button', { name: '연결' }).click();
    await expect(page.getByTestId('gmail-status')).toHaveText('○ Gmail · 미연동');
    await expect(page.getByTestId('gmail-desc')).toHaveText(GMAIL_DESC.disconnected);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    // Mock: 연결 → 모든 표면 실시간 갱신
    await setMail(page, { connection: 'disconnected' });
    await card(page).getByRole('button', { name: '연결' }).click();
    await expect(page.getByTestId('gmail-status')).toHaveText('● Gmail · 연결됨');
    await setMail(page, { connection: 'error' });
    await card(page).getByRole('button', { name: '재인증' }).click();
    await expect(page.getByTestId('gmail-status')).toHaveText('● Gmail · 연결됨');
  });

  test('sidebar integration box follows state (AC07)', async ({ page }) => {
    test.skip(!isDesktop(page), 'Sidebar 연동 박스는 Desktop 전용');
    await open(page, '/settings/integrations', null);
    const box = page.getByTestId('integration-box');
    await expect(box).toContainText('연동 예정');
    await setMail(page, { connection: 'connected' });
    await expect(page.getByTestId('integration-box-gmail')).toHaveText('● Gmail · 연결됨');
    await expect(page.getByTestId('integration-box-calendar')).toHaveText('Google 캘린더 · Phase 2 예정');
    await setMail(page, { connection: 'syncing' });
    await expect(page.getByTestId('integration-box-gmail')).toHaveText('↻ Gmail · 동기화 중');
    await setMail(page, { connection: 'error' });
    await expect(page.getByTestId('integration-box-gmail')).toHaveText('⚠ Gmail · 연동 오류');
    await expect(box.getByRole('button')).toHaveCount(0);
    await page.goto('/');
    await page.waitForFunction(() => '__myerp' in window);
    await page.getByTestId('integration-box').click();
    await expect(page).toHaveURL(/\/settings\/integrations$/);
  });

  test('responsive layout (AC08)', async ({ page }) => {
    await open(page);
    const tabs = page.getByRole('navigation', { name: '설정 탭' });
    const cardBox = (await card(page).boundingBox())!;
    const tabBox = (await tabs.boundingBox())!;
    if (isMobile(page)) {
      const vp = page.viewportSize()!;
      expect(tabBox.width).toBeGreaterThan(vp.width * 0.8); // 상단 전체 폭
      expect(tabBox.y).toBeLessThan(cardBox.y);
      const gcal = (await page.getByTestId('gcal-card').boundingBox())!;
      expect(gcal.y).toBeGreaterThan(cardBox.y + cardBox.height - 1); // 세로 배치
      for (const name of ['메일 보기 →', '연결 해제']) {
        const b = (await card(page).getByText(name, { exact: true }).boundingBox())!;
        expect(b.width).toBeGreaterThan(cardBox.width * 0.85);
      }
      // 더보기 › 연동 상태 진입
      await page.goto('/');
      await page.waitForFunction(() => '__myerp' in window);
      await page.getByRole('button', { name: '더보기' }).click();
      await page.getByRole('link', { name: '연동 상태' }).click();
      await expect(page).toHaveURL(/\/settings\/integrations$/);
    } else {
      expect(tabBox.x + tabBox.width).toBeLessThan(cardBox.x + 1); // 좌측 탭
    }
  });

  test('no overflow on 360 wide', async ({ page }) => {
    test.skip(!isMobile(page), 'Mobile only');
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page);
    const over = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(over).toBe(false);
  });
});
