import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// @6-1 메모 · 할 일 목록 · 6-2 시트 (3 Viewport). 기준 시각 2026-09-16 (수), 주 시작 월요일.
type Fx = 'memo-basic' | 'memo-notes-only' | null;
type Memo = { id: string; body: string; description?: string; isTask: boolean; done: boolean; doneAt?: string; dueDate?: string };

async function open(page: Page, fx: Fx = 'memo-basic', url = '/memo', now = '2026-09-16T09:00') {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(
    async ([n, f]) => {
      await window.__myerp.reset();
      window.__myerp.setNow(n as string);
      if (f) await window.__myerp.seedFixture(f as never);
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
async function reload(page: Page) {
  await page.reload();
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(() => window.__myerp.setNow('2026-09-16T09:00')); // 시계는 새로고침 시 초기화된다
  await go(page, new URL(page.url()).pathname + new URL(page.url()).search + (new URL(page.url()).search ? '&' : '?') + 'r=1');
}
const info = (i: { project: { name: string } }) => i.project.name;
const memos = (page: Page) => page.evaluate(() => window.__myerp.dump('memos')) as Promise<Memo[]>;
const order = (page: Page) => page.locator('[data-testid="memo-list"] [data-memo-id]').evaluateAll((els) => els.map((e) => e.getAttribute('data-memo-id')));
const card = (page: Page, id: string) => page.locator(`[data-memo-id="${id}"]`);
const sheet = (page: Page, name: '메모 작성' | '메모 상세' | '메모 수정') => page.getByRole('dialog', { name });
const quick = (page: Page) => page.getByLabel('메모 한 줄 입력');
const period = (page: Page, l: string) => page.getByRole('group', { name: '기간' }).getByRole('button', { name: l });
const status = (page: Page, l: string) => page.getByRole('group', { name: '상태' }).getByRole('button', { name: l, exact: true });

test.describe('@6-1 memo', () => {
  test('layout, sort, card lines, done area (AC01 AC04 AC05)', async ({ page }, i) => {
    await open(page);
    await expect(page.getByRole('heading', { name: '메모 · 할 일', level: 1 })).toBeVisible();
    await expect(page.getByText('기록과 할 일을 한 목록에서 관리하세요.')).toBeVisible();
    await expect(page.getByRole('button', { name: '+ 길게 쓰기' })).toBeVisible();
    await expect(quick(page)).toHaveAttribute('placeholder', '메모를 입력하고 Enter');
    for (const l of ['전체', '오늘', '이번 주']) await expect(period(page, l)).toBeVisible();
    for (const l of ['전체', '미완료', '완료']) await expect(status(page, l)).toBeVisible();
    await expect(page.getByRole('button', { name: /유형|memo|task/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: '필터 초기화' })).toBeVisible(); // 기본 상태에서도 노출(AC01)
    // 미완료 할 일(최신 작성순) → 순수 메모(최신 작성순)
    expect(await order(page)).toEqual(['mm-library', 'mm-fee', 'mm-dentist', 'mm-report', 'mm-onboarding', 'mm-grocery', 'mm-old']);
    // Checkbox 는 할 일에만
    await expect(card(page, 'mm-dentist').getByRole('checkbox')).toHaveCount(1);
    await expect(card(page, 'mm-grocery').getByRole('checkbox')).toHaveCount(0);
    // 카드 줄: 기한 · 설명, 정보 없는 줄은 숨김
    await expect(card(page, 'mm-dentist')).toContainText('기한 오늘');
    await expect(card(page, 'mm-fee')).toContainText('이번 달부터 자동이체 아님');
    await expect(card(page, 'mm-fee')).toContainText('기한 9/30 (수)');
    await expect(card(page, 'mm-grocery')).toContainText('우유, 계란, 두부');
    await expect(card(page, 'mm-library')).not.toContainText('기한');
    expect(await card(page, 'mm-onboarding').locator('button span').count()).toBe(1);
    // 완료 영역: 기본 접힘
    const toggle = page.getByRole('button', { name: '▸ 완료 2개 보기' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(card(page, 'mm-done1')).toHaveCount(0);
    await toggle.click();
    await expect(page.getByRole('button', { name: '▾ 완료 2개 접기' })).toBeVisible();
    await expect(card(page, 'mm-done1')).toContainText('완료 9/15');
    await expect(card(page, 'mm-done1').getByRole('checkbox')).toBeChecked();
    expect(info(i)).toBeTruthy();
  });

  test('quick input saves a plain memo (AC02)', async ({ page }) => {
    await open(page);
    await quick(page).press('Enter'); // 빈 값
    await quick(page).fill('   ');
    await quick(page).press('Enter');
    expect((await memos(page)).length).toBe(9);
    await quick(page).fill('새 메모 한 줄');
    await quick(page).press('Enter');
    await expect(quick(page)).toHaveValue('');
    await expect(page.getByTestId('saved-mark')).toHaveText('저장됨 ✓');
    await expect(page.getByTestId('toast')).toHaveCount(0);
    const saved = (await memos(page)).find((x) => x.body === '새 메모 한 줄')!;
    expect(saved).toMatchObject({ isTask: false, done: false });
    await expect(page.getByTestId('saved-mark')).toHaveText('', { timeout: 3000 });
    await expect(page.locator('[data-testid="memo-list"] [data-memo-id]').first()).toContainText('도서관 책 반납'); // 미완료 할 일이 먼저
    await expect(page.locator(`[data-memo-id="${saved.id}"]`)).toBeVisible();
  });

  test('IME composing Enter does not save (AC18)', async ({ page }) => {
    await open(page, null);
    const input = quick(page);
    await input.fill('한글');
    await input.evaluate((el) => {
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true }));
    });
    expect((await memos(page)).length).toBe(0);
    await input.press('Enter');
    await expect.poll(async () => (await memos(page)).length).toBe(1);
  });

  test('today filter by basis date (AC03)', async ({ page }) => {
    await open(page);
    await period(page, '오늘').click();
    await expect(page).toHaveURL(/period=today/);
    // 기한=오늘 할 일 + 오늘 작성한 기한 없는 할 일 + 오늘 작성한 순수 메모
    expect(await order(page)).toEqual(['mm-library', 'mm-dentist', 'mm-onboarding']);
    await expect(page.getByRole('button', { name: /완료 \d개/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: '필터 초기화' })).toBeVisible();
  });

  test('week filter follows weekStart and status AND (AC03)', async ({ page }) => {
    await open(page);
    await period(page, '이번 주').click();
    // 9/14~9/20: dentist(9/16) · library(작성 9/16) · report(기한 9/18) · grocery(9/15) · onboarding(9/16) · done1(기한 9/15)
    await expect.poll(async () => (await order(page)).sort()).toEqual(['mm-dentist', 'mm-grocery', 'mm-library', 'mm-onboarding', 'mm-report']);
    await status(page, '미완료').click();
    await expect.poll(async () => (await order(page)).sort()).toEqual(['mm-dentist', 'mm-library', 'mm-report']);
    await expect(page).toHaveURL(/period=week/);
    await expect(page).toHaveURL(/status=open/);
    await reload(page);
    await expect.poll(async () => (await order(page)).sort()).toEqual(['mm-dentist', 'mm-library', 'mm-report']);
    await expect(period(page, '이번 주')).toHaveAttribute('aria-pressed', 'true');
    await expect(status(page, '미완료')).toHaveAttribute('aria-pressed', 'true');
    // 주 시작일 일요일: 9/13~9/19 (같은 결과)
    await page.evaluate(() => window.__myerp.settings.setWeekStart('sun'));
    await expect(card(page, 'mm-dentist')).toBeVisible();
    // 완료 Filter: 순수 메모 제외, 완료 영역만
    await go(page, '/memo?status=done');
    await expect(page.getByRole('button', { name: '▸ 완료 2개 보기' })).toBeVisible();
    await expect.poll(() => order(page)).toEqual([]);
  });

  test('empty states in judgement order (AC07)', async ({ page }) => {
    await open(page, null);
    await expect(page.getByText('아직 작성한 메모가 없습니다.')).toBeVisible();
    await expect(page.getByRole('button', { name: '+ 길게 쓰기' })).toHaveCount(2); // 헤더 + Empty
    await expect(quick(page)).toBeVisible();
    await open(page, 'memo-notes-only', '/memo?period=today');
    await expect(card(page, 'mn-1')).toBeVisible();
    await open(page, 'memo-notes-only', '/memo?period=week&status=open');
    await expect(page.getByText('조건에 맞는 메모나 할 일이 없습니다.')).toBeVisible();
    await page.getByRole('main').getByRole('button', { name: '필터 초기화' }).last().click();
    await expect(page).toHaveURL(/\/memo$/);
    await expect(card(page, 'mn-1')).toBeVisible();
    await open(page, 'memo-notes-only', '/memo?period=today', '2026-09-27T09:00');
    await expect(page.getByText('오늘의 메모나 할 일이 없습니다.')).toBeVisible();
    await go(page, '/memo?period=week');
    await expect(page.getByText('이번 주 메모나 할 일이 없습니다.')).toBeVisible();
  });

  test('ctx=due-today chip equals selector (AC08)', async ({ page }) => {
    await open(page, 'memo-basic', '/memo?ctx=due-today');
    const chip = page.getByTestId('ctx-chip');
    await expect(chip).toContainText('오늘 기한 할 일 · 1');
    expect(await order(page)).toEqual(['mm-dentist']);
    const n = await page.evaluate(() => window.__myerp.dump('memos').then((r) => (r as Memo[]).filter((m) => m.isTask && !m.done && m.dueDate === window.__myerp.nowStr()).length));
    expect(n).toBe(1);
    await chip.getByRole('button', { name: '해제' }).click();
    await expect(chip).toHaveCount(0);
    expect((await order(page)).length).toBe(7);
    await expect(page).toHaveURL(/\/memo$/);
  });

  test('checkbox completes/restores, selector recalculates (AC06)', async ({ page }) => {
    await open(page, 'memo-basic', '/memo?ctx=due-today');
    await card(page, 'mm-dentist').getByRole('checkbox').click();
    await expect(page.getByTestId('ctx-chip')).toContainText('· 0');
    await expect(page.getByText('조건에 맞는 메모나 할 일이 없습니다.')).toBeVisible();
    let m = (await memos(page)).find((x) => x.id === 'mm-dentist')!;
    expect(m.done).toBe(true);
    expect(m.doneAt?.slice(0, 10)).toBe('2026-09-16');
    await go(page, '/memo');
    await expect(card(page, 'mm-dentist')).toHaveCount(0);
    await page.getByRole('button', { name: '▸ 완료 3개 보기' }).click();
    await card(page, 'mm-dentist').getByRole('checkbox').click();
    m = (await memos(page)).find((x) => x.id === 'mm-dentist')!;
    expect(m.done).toBe(false);
    expect(m.doneAt).toBeUndefined();
    await expect(page.locator('[data-testid="memo-list"] [data-memo-id]').nth(2)).toHaveAttribute('data-memo-id', 'mm-dentist');
    // 본문 클릭 = Detail (체크 아님)
    await card(page, 'mm-dentist').getByTestId('memo-body').click();
    await expect(sheet(page, '메모 상세')).toBeVisible();
    expect((await memos(page)).find((x) => x.id === 'mm-dentist')!.done).toBe(false);
  });

  test('midnight rollover recomputes today (AC18)', async ({ page }) => {
    await open(page, 'memo-basic', '/memo?ctx=due-today', '2026-09-16T23:59');
    await expect(page.getByTestId('ctx-chip')).toContainText('· 1');
    await page.evaluate(() => window.__myerp.setNow('2026-09-17T00:00'));
    await go(page, '/memo?ctx=due-today&r=1');
    await expect(page.getByTestId('ctx-chip')).toContainText('· 0');
  });

  test('New sheet: fields, validation, save, return (AC09 AC10 AC11)', async ({ page }) => {
    await open(page);
    await quick(page).fill('긴 메모 본문');
    await page.getByRole('button', { name: '+ 길게 쓰기' }).click();
    const s = sheet(page, '메모 작성');
    await expect(s).toBeVisible();
    await expect(s.getByLabel(/본문/)).toHaveValue('긴 메모 본문'); // Prefill
    await expect(s.getByRole('radio', { name: 'OFF' })).toHaveAttribute('aria-checked', 'true');
    await expect(s.getByLabel('기한 (선택)')).toHaveCount(0);
    await expect(s.getByText('연결된 항목 없음')).toBeVisible();
    const labels = await s.locator('label, span.text-sm.font-semibold').allTextContents();
    expect(labels.map((t) => t.replace(/[\s*]/g, ''))).toEqual(['본문', '설명', '할일로표시', '연결된항목']);
    await s.getByLabel(/본문/).fill('  ');
    await s.getByRole('button', { name: '저장' }).click();
    await expect(s.getByText('내용을 입력해주세요.')).toBeVisible();
    await s.getByLabel(/본문/).fill('할 일 본문');
    await s.getByRole('radio', { name: 'ON' }).click();
    await s.getByLabel('기한 (선택)').fill('20260930');
    await expect(s.getByLabel('기한 (선택)')).toHaveValue('2026.09.30');
    await s.getByLabel('설명').fill('설명 내용');
    await s.getByRole('button', { name: '저장' }).click();
    await expect(s).toHaveCount(0);
    await expect(page.getByTestId('toast')).toHaveCount(0);
    await expect(quick(page)).toHaveValue(''); // 한 줄 입력 소비
    const saved = (await memos(page)).find((x) => x.body === '할 일 본문')!;
    expect(saved).toMatchObject({ isTask: true, done: false, dueDate: '2026-09-30', description: '설명 내용' });
    await expect(card(page, saved.id)).toContainText('기한 9/30 (수)');
    await expect(page).toHaveURL(/\/memo$/);
  });

  test('save failure keeps sheet and values, retry works (AC10)', async ({ page }) => {
    await open(page, null);
    await page.getByRole('button', { name: '+ 길게 쓰기' }).first().click();
    const s = sheet(page, '메모 작성');
    await s.getByLabel(/본문/).fill('실패 테스트');
    await page.evaluate(() => window.__myerp.fault.set({ target: 'memos.write', mode: 'fail' }));
    await s.getByRole('button', { name: '저장' }).click();
    await expect(s.getByRole('alert')).toContainText('메모를 저장하지 못했습니다. 다시 시도해주세요.');
    await expect(s.getByLabel(/본문/)).toHaveValue('실패 테스트');
    expect((await memos(page)).length).toBe(0);
    await page.evaluate(() => window.__myerp.fault.clear());
    await s.getByRole('button', { name: '다시 시도' }).click();
    await expect(s).toHaveCount(0);
    expect((await memos(page)).length).toBe(1);
  });

  test('saving state blocks double submit (AC10)', async ({ page }) => {
    await open(page, null);
    await page.getByRole('button', { name: '+ 길게 쓰기' }).first().click();
    const s = sheet(page, '메모 작성');
    await s.getByLabel(/본문/).fill('중복 방지');
    await page.evaluate(() => window.__myerp.fault.set({ target: 'memos.write', mode: 'delay', ms: 600 }));
    await s.getByRole('button', { name: '저장' }).click();
    await expect(s.getByRole('button', { name: '저장 중...' })).toBeDisabled();
    await expect(s).toHaveCount(0);
    expect((await memos(page)).length).toBe(1);
  });

  test('Detail view, edit, toggle off clears task state (AC12 AC13 AC11)', async ({ page }) => {
    await open(page);
    await card(page, 'mm-fee').getByTestId('memo-body').click();
    const d = sheet(page, '메모 상세');
    await expect(d).toContainText('관리비 납부');
    await expect(d).toContainText('이번 달부터 자동이체 아님');
    await expect(d).toContainText('ON · 미완료');
    await expect(d).toContainText('2026.09.30');
    await expect(d).toContainText('연결된 항목 없음');
    await expect(d.getByRole('button', { name: '수정' })).toBeVisible();
    await expect(d.getByRole('button', { name: '삭제' })).toBeVisible();
    await d.getByRole('button', { name: '수정' }).click();
    const e = sheet(page, '메모 수정');
    await expect(e.getByLabel(/본문/)).toHaveValue('관리비 납부');
    await e.getByRole('radio', { name: 'OFF' }).click();
    await e.getByRole('button', { name: '저장' }).click();
    await expect(sheet(page, '메모 상세')).toContainText('OFF · 순수 메모');
    await expect(sheet(page, '메모 상세')).not.toContainText('기한');
    await expect(page.getByTestId('toast')).toHaveCount(0);
    expect((await memos(page)).find((x) => x.id === 'mm-fee')).toMatchObject({ isTask: false, done: false, dueDate: undefined });
    // 다시 ON 이면 미완료 · 기한 없음으로 시작
    await sheet(page, '메모 상세').getByRole('button', { name: '수정' }).click();
    await sheet(page, '메모 수정').getByRole('radio', { name: 'ON' }).click();
    await expect(sheet(page, '메모 수정').getByLabel('기한 (선택)')).toHaveValue('');
    // 순수 메모 Detail: 설명 없음
    await sheet(page, '메모 수정').getByRole('button', { name: '취소' }).click(); // 변경 있음 → 확인
    await page.getByRole('button', { name: '저장하지 않고 나가기' }).click();
    await expect(sheet(page, '메모 상세')).toBeVisible();
    await sheet(page, '메모 상세').getByRole('button', { name: '닫기' }).click();
    await card(page, 'mm-onboarding').getByTestId('memo-body').click();
    await expect(sheet(page, '메모 상세')).toContainText('설명 없음');
  });

  test('Unsaved confirmation on cancel, X, ESC, backdrop (AC14)', async ({ page }, i) => {
    await open(page);
    await page.getByRole('button', { name: '+ 길게 쓰기' }).click();
    let s = sheet(page, '메모 작성');
    // 변경 없음 → 즉시 닫힘
    await page.keyboard.press('Escape');
    await expect(s).toHaveCount(0);
    await page.getByRole('button', { name: '+ 길게 쓰기' }).click();
    s = sheet(page, '메모 작성');
    await s.getByLabel(/본문/).fill('임시');
    for (const how of ['cancel', 'x', 'esc', 'backdrop'] as const) {
      if (how === 'backdrop' && info(i) === 'mobile') continue; // Mobile Sheet 는 전체 높이라 Backdrop 영역이 없다
      if (how === 'cancel') await s.getByRole('button', { name: '취소' }).click();
      else if (how === 'x') await s.getByRole('button', { name: '닫기' }).click();
      else if (how === 'esc') await page.keyboard.press('Escape');
      else {
        await page.mouse.click(5, 5);
      }
      const c = page.getByRole('alertdialog', { name: '변경사항이 저장되지 않았습니다.' });
      await expect(c).toBeVisible();
      await expect(c).toContainText('수정한 내용을 저장하지 않고 나갈까요?');
      await c.getByRole('button', { name: '계속 수정' }).click();
      await expect(s).toBeVisible();
      await expect(s.getByLabel(/본문/)).toHaveValue('임시');
    }
    await s.getByRole('button', { name: '취소' }).click();
    await page.getByRole('button', { name: '저장하지 않고 나가기' }).click();
    await expect(s).toHaveCount(0);
    expect((await memos(page)).length).toBe(9);
  });

  test('browser Back with unsaved New asks S11 (AC14)', async ({ page }, i) => {
    test.skip(info(i) === 'mobile', 'Mobile 하단 Nav 에 메모 링크가 없어 Link 이동 Fixture 구성 불가(더보기 Sheet 경유)');
    await page.goto('/'); // Router 가 만든 History 항목만 쓴다
    await page.waitForFunction(() => '__myerp' in window);
    // Router 가 만든 History 항목이어야 Back 을 가로챌 수 있다(Link 클릭으로 이동)
    await page.evaluate(() => document.querySelector<HTMLAnchorElement>('a[href="/calendar"]')!.click());
    await expect(page).toHaveURL(/\/calendar/);
    await page.evaluate(() => document.querySelector<HTMLAnchorElement>('a[href="/memo"]')!.click());
    await expect(page).toHaveURL(/\/memo$/);
    await page.getByRole('button', { name: '+ 길게 쓰기' }).first().click();
    const s = sheet(page, '메모 작성');
    await s.getByLabel(/본문/).fill('뒤로가기 테스트');
    await page.goBack();
    const c = page.getByRole('alertdialog', { name: '변경사항이 저장되지 않았습니다.' });
    await expect(c).toBeVisible();
    await c.getByRole('button', { name: '계속 수정' }).click();
    await expect(s.getByLabel(/본문/)).toHaveValue('뒤로가기 테스트');
    await expect(page).toHaveURL(/\/memo$/);
    await page.goBack();
    await page.getByRole('alertdialog').getByRole('button', { name: '저장하지 않고 나가기' }).click();
    await expect(page).toHaveURL(/\/calendar/);
    await expect(s).toHaveCount(0);
  });

  test('delete confirm + 5s undo restores (AC15)', async ({ page }) => {
    await open(page);
    await card(page, 'mm-grocery').getByTestId('memo-body').click();
    await sheet(page, '메모 상세').getByRole('button', { name: '삭제' }).click();
    const c = page.getByRole('alertdialog', { name: '이 메모를 삭제할까요?' });
    await expect(c).toContainText('연결된 일정과 거래는 삭제되지 않습니다.');
    await c.getByRole('button', { name: '취소' }).click();
    await expect(sheet(page, '메모 상세')).toBeVisible();
    await sheet(page, '메모 상세').getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog', { name: '이 메모를 삭제할까요?' }).getByRole('button', { name: '삭제' }).click();
    await expect(sheet(page, '메모 상세')).toHaveCount(0);
    await expect(card(page, 'mm-grocery')).toHaveCount(0);
    await expect(page.getByText('메모가 삭제되었습니다.')).toBeVisible();
    await page.getByRole('button', { name: '되돌리기' }).click();
    await expect(card(page, 'mm-grocery')).toBeVisible();
    expect((await memos(page)).find((x) => x.id === 'mm-grocery')?.description).toBe('우유, 계란, 두부');
    // 만료되면 확정
    await card(page, 'mm-old').getByTestId('memo-body').click();
    await sheet(page, '메모 상세').getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog', { name: '이 메모를 삭제할까요?' }).getByRole('button', { name: '삭제' }).click();
    await expect(page.getByText('메모가 삭제되었습니다.')).toHaveCount(0, { timeout: 7000 });
    expect((await memos(page)).find((x) => x.id === 'mm-old')).toBeUndefined();
  });

  test('persists across reload (AC17)', async ({ page }) => {
    await open(page);
    await card(page, 'mm-library').getByRole('checkbox').click();
    await quick(page).fill('유지 확인');
    await quick(page).press('Enter');
    await reload(page);
    await expect(page.getByText('유지 확인')).toBeVisible();
    await expect(page.getByRole('button', { name: '▸ 완료 3개 보기' })).toBeVisible();
  });

  test('read failure shows inline error and retry (AC01 state)', async ({ page }) => {
    await open(page, 'memo-basic', '/settings/general');
    await page.evaluate(() => window.__myerp.fault.set({ target: 'memos.read', mode: 'fail' }));
    await go(page, '/memo');
    await expect(page.getByRole('alert')).toContainText('메모를 불러오지 못했습니다.');
    await expect(quick(page)).toBeVisible();
    await page.evaluate(() => window.__myerp.fault.clear());
    await page.getByRole('button', { name: '다시 시도' }).click();
    await expect(card(page, 'mm-dentist')).toBeVisible();
  });

  test('long body ellipsis, no horizontal scroll (AC16 AC18)', async ({ page }) => {
    await open(page, null);
    const long = '아주 긴 본문 '.repeat(40);
    await page.evaluate(async (b) => {
      await window.__myerp.seed({ memos: [{ id: 'long', body: b, isTask: true, done: false, createdAt: '2026-09-16T08:00:00.000', updatedAt: '2026-09-16T08:00:00.000' }] });
    }, long);
    const body = card(page, 'long').getByTestId('memo-body');
    await expect(body).toBeVisible();
    expect(await body.evaluate((el) => getComputedStyle(el).textOverflow)).toBe('ellipsis');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await body.click();
    await expect(sheet(page, '메모 상세').getByTestId('detail-body')).toContainText('아주 긴 본문');
  });

  test('responsive: filters visible, sheet type, touch targets (AC16)', async ({ page }, i) => {
    await open(page);
    await expect(period(page, '이번 주')).toBeVisible();
    await expect(status(page, '완료')).toBeVisible();
    await expect(page.getByRole('button', { name: '▸ 완료 2개 보기' })).toHaveAttribute('aria-expanded', 'false');
    await page.getByRole('button', { name: '+ 길게 쓰기' }).click();
    const s = sheet(page, '메모 작성');
    const box = (await s.boundingBox())!;
    if (info(i) === 'mobile') {
      expect(Math.round(box.width)).toBe(390);
      expect(Math.round(box.height)).toBe(844);
      for (const n of ['취소', '저장']) expect((await s.getByRole('button', { name: n }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    } else {
      expect(box.width).toBeLessThan(700);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('scope: no time/repeat/alert/priority/tag UI (AC19)', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: '+ 길게 쓰기' }).click();
    await sheet(page, '메모 작성').getByRole('radio', { name: 'ON' }).click();
    const text = (await page.locator('body').innerText()) + (await page.locator('input,textarea').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).placeholder).join(' ')));
    for (const w of ['시간', '반복', '알림', '우선순위', '태그', '휴지통', 'Archive', '첨부', '공유']) expect(text).not.toContain(w);
  });

  test('a11y: axe + focus return (AC16)', async ({ page }) => {
    await open(page);
    const r = await new AxeBuilder({ page }).analyze();
    expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
    const btn = page.getByRole('button', { name: '+ 길게 쓰기' });
    await btn.click();
    const r2 = await new AxeBuilder({ page }).analyze();
    expect(r2.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(btn).toBeFocused();
  });
});
