import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// @2-3 Calendar 일정 추가/수정/반복/상세/삭제 (3 Viewport). 기준 시각 2026-09-16 09:30
type Fx = 'calendar-basic' | 'calendar-recurring' | 'calendar-dense';

async function open(page: Page, url: string, fixtures: Fx[] = [], now = '2026-09-16T09:30') {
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
const isMobile = (info: { project: { name: string } }) => info.project.name === 'mobile';
const form = (page: Page) => page.getByRole('dialog', { name: /일정 (추가|수정)/ });
const detail = (page: Page) => page.getByRole('dialog', { name: '일정 상세' });
const dump = (page: Page) => page.evaluate(() => window.__myerp.dump('events')) as Promise<Record<string, unknown>[]>;

test.describe('@2-3 add form', () => {
  test('open, fields, save, toast, no time = all-day, persist (AC01 AC03 AC06 AC20)', async ({ page }, info) => {
    await open(page, '/calendar');
    await page.getByRole('button', { name: '+ 일정' }).click();
    const f = form(page);
    await expect(f).toBeVisible();
    await expect(f.getByRole('heading', { name: '일정 추가' })).toBeVisible();
    for (const l of [/^제목/, /^날짜/, '종일', /^시작/, /^종료/, /^메모/]) await expect(f.getByLabel(l).first()).toBeVisible();
    await expect(f.getByRole('button', { name: /반복/ })).toContainText('반복 안 함');
    await expect(f.getByLabel(/^제목/)).toBeFocused(); // AC23
    await expect(f.getByLabel(/^날짜/)).toHaveValue('2026-09-16'); // 오늘이 속한 월
    if (isMobile(info)) {
      const box = await f.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(840);
      for (const n of ['저장', '취소']) expect((await f.getByRole('button', { name: n }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    await f.getByLabel(/^제목/).fill('새 일정');
    await f.getByRole('button', { name: '저장' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByText('일정을 추가했습니다')).toBeVisible();
    const rows = await dump(page);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ title: '새 일정', date: '2026-09-16', allDay: true });
    await expect(page.getByText('9월 일정 1건')).toBeVisible();
    // AC20 새로고침 유지 (시계 초기화 → 실제 달로 이동)
    await page.reload();
    await page.waitForFunction(() => '__myerp' in window);
    expect((await dump(page)).length).toBe(1);
  });

  test('all-day toggle disables time; end suggestion is not auto-committed (AC03 AC04)', async ({ page }) => {
    await open(page, '/calendar');
    await page.getByRole('button', { name: '+ 일정' }).click();
    const f = form(page);
    await f.getByLabel('종일').check();
    await expect(f.getByLabel(/^시작/)).toBeDisabled();
    await expect(f.getByLabel(/^종료/)).toBeDisabled();
    await f.getByLabel('종일').uncheck();
    await f.getByLabel(/^시작/).fill('14:00');
    const sug = f.getByTestId('end-suggestion');
    await expect(sug).toHaveText('15:00');
    expect(await sug.evaluate((el) => getComputedStyle(el).borderTopStyle)).toBe('dashed');
    await expect(f.getByLabel(/^종료/)).toHaveValue('');
    await f.getByLabel(/^제목/).fill('종료 없음');
    await f.getByRole('button', { name: '저장' }).click();
    const rows = await dump(page);
    expect(rows[0]).toMatchObject({ allDay: false, startTime: '14:00' });
    expect(rows[0].endTime).toBeUndefined();
  });

  test('validation: title, end before start, date (AC02 AC21 + aria-describedby AC23)', async ({ page }) => {
    await open(page, '/calendar');
    await page.getByRole('button', { name: '+ 일정' }).click();
    const f = form(page);
    await f.getByLabel(/^메모/).fill('유지되는 메모');
    await f.getByRole('button', { name: '저장' }).click();
    await expect(f.getByText('제목을 입력해 주세요')).toBeVisible();
    await expect(f).toBeVisible();
    await expect(f.getByLabel(/^메모/)).toHaveValue('유지되는 메모');
    await expect(f.getByLabel(/^제목/)).toHaveAttribute('aria-describedby', /.+/);
    await f.getByLabel(/^제목/).fill('시간 오류');
    await f.getByLabel(/^시작/).fill('15:00');
    await f.getByLabel(/^종료/).fill('14:00');
    await f.getByRole('button', { name: '저장' }).click();
    await expect(f.getByText('종료 시간은 시작 시간 이후여야 합니다.')).toBeVisible();
    expect(await dump(page)).toHaveLength(0);
    await f.getByLabel(/^종료/).fill('16:00');
    await f.getByRole('button', { name: '저장' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('save failure keeps form + retry succeeds (AC07)', async ({ page }) => {
    await open(page, '/calendar');
    await page.getByRole('button', { name: '+ 일정' }).click();
    const f = form(page);
    await f.getByLabel(/^제목/).fill('실패 후 재시도');
    await page.evaluate(() => window.__myerp.fault.set({ target: 'events.write', mode: 'fail' }));
    await f.getByRole('button', { name: '저장' }).click();
    await expect(f.getByRole('alert')).toContainText('일정을 저장하지 못했습니다 · 입력한 내용은 그대로 있습니다');
    await expect(f.getByLabel(/^제목/)).toHaveValue('실패 후 재시도');
    expect(await dump(page)).toHaveLength(0);
    await page.evaluate(() => window.__myerp.fault.clear());
    await f.getByRole('button', { name: '다시 시도' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await dump(page)).toHaveLength(1);
  });

  test('close paths discard and return (AC08 AC17)', async ({ page }) => {
    await open(page, '/calendar/day/2026-09-05', ['calendar-basic']);
    for (const how of ['x', 'cancel', 'esc'] as const) {
      await page.getByRole('button', { name: '+ 일정' }).click();
      const f = form(page);
      await f.getByLabel(/^제목/).fill('버려질 입력');
      if (how === 'x') await f.getByRole('button', { name: '닫기' }).click();
      else if (how === 'cancel') await f.getByRole('button', { name: '취소' }).click();
      else await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page).toHaveURL(/\/calendar\/day\/2026-09-05$/);
    }
    expect(await dump(page)).toHaveLength(11);
    // focus 복귀 (AC23)
    await expect(page.getByRole('button', { name: '+ 일정' })).toBeFocused();
  });

  test('focus trap (AC23)', async ({ page }) => {
    await open(page, '/calendar');
    await page.getByRole('button', { name: '+ 일정' }).click();
    const f = form(page);
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab');
      expect(await f.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    }
  });
});

test.describe('@2-3 prefill (AC05)', () => {
  test('month: selected date > today (in today month) > 1st of other month w/ date focus', async ({ page }) => {
    await open(page, '/calendar?month=2026-09&sel=2026-09-22');
    await page.getByRole('button', { name: '+ 일정' }).click();
    await expect(form(page).getByLabel(/^날짜/)).toHaveValue('2026-09-22');
    await page.keyboard.press('Escape');
    await open(page, '/calendar?month=2026-11');
    await page.getByRole('button', { name: '+ 일정' }).click();
    await expect(form(page).getByLabel(/^날짜/)).toHaveValue('2026-11-01');
    await expect(form(page).getByLabel(/^날짜/)).toBeFocused();
  });

  test('cell plus, day [+ 일정], day empty slot with time (desktop hover only for plus)', async ({ page }, info) => {
    await open(page, '/calendar', ['calendar-basic']);
    if (!isMobile(info)) {
      const cell = page.locator('[data-date="2026-09-22"]');
      await cell.hover();
      await cell.getByRole('button', { name: /일정 추가/ }).click();
      await expect(form(page).getByLabel(/^날짜/)).toHaveValue('2026-09-22');
      await page.keyboard.press('Escape');
    }
    await open(page, '/calendar/day/2026-09-01', ['calendar-basic']);
    await page.getByRole('button', { name: '+ 일정', exact: true }).click();
    await expect(form(page).getByLabel(/^날짜/)).toHaveValue('2026-09-01');
    await expect(form(page).getByLabel(/^시작/)).toHaveValue('');
    await page.keyboard.press('Escape');
    // 빈 시간대 클릭 -> 시작 시각
    await page.locator('[data-gap]').first().click({ position: { x: 20, y: 5 } });
    await expect(form(page).getByLabel(/^시작/)).toHaveValue(/^\d\d:(00|30)$/);
    await expect(form(page).getByLabel(/^날짜/)).toHaveValue('2026-09-01');
  });

  test('empty CTAs open Add (AC18)', async ({ page }) => {
    await open(page, '/calendar');
    await page.getByRole('button', { name: '+ 첫 일정 추가' }).click();
    await expect(form(page).getByLabel(/^날짜/)).toHaveValue('2026-09-16');
    await page.keyboard.press('Escape');
    await open(page, '/calendar/day/2026-09-20');
    await page.getByRole('button', { name: '+ 일정 추가' }).click();
    await expect(form(page).getByLabel(/^날짜/)).toHaveValue('2026-09-20');
  });
});

test.describe('@2-3 repeat', () => {
  test('options, weekday only for weekly, apply summary, cancel, ESC (AC09 AC10)', async ({ page }, info) => {
    await open(page, '/calendar');
    await page.getByRole('button', { name: '+ 일정' }).click();
    const f = form(page);
    await f.getByLabel(/^제목/).fill('반복 일정');
    await f.getByRole('button', { name: /^반복/ }).click();
    const rep = page.getByRole('dialog', { name: '반복 설정' });
    await expect(rep).toBeVisible();
    if (isMobile(info)) expect(await page.locator('[data-overlay="sheet"]').count()).toBe(1);
    else expect(await page.locator('[data-overlay="sheet"]').count()).toBe(0);
    await expect(rep.getByRole('radio')).toHaveCount(5);
    await expect(rep.getByRole('button', { name: '월' })).toHaveCount(0);
    await expect(rep.getByLabel('횟수')).toHaveCount(0);
    await rep.getByRole('radio', { name: '매주' }).check();
    await expect(rep.getByRole('radio')).toHaveCount(5 + 2); // 반복 종료: 없음 / 날짜 지정 (횟수 없음)
    await expect(rep.getByRole('button', { name: '수', exact: true })).toHaveAttribute('aria-pressed', 'true'); // 2026-09-16 = 수
    await rep.getByRole('button', { name: '월' }).click();
    await rep.getByRole('button', { name: '수', exact: true }).click();
    await rep.getByRole('button', { name: '목' }).click();
    await rep.getByRole('radio', { name: /날짜 지정/ }).check();
    await rep.getByLabel('반복 종료일').fill('2026-12-31');
    await rep.getByRole('button', { name: '적용' }).click();
    await expect(f.getByRole('button', { name: /^반복/ })).toContainText('매주 월·목, 12/31까지');
    // 취소는 변경 없음
    await f.getByRole('button', { name: /^반복/ }).click();
    await page.getByRole('dialog', { name: '반복 설정' }).getByRole('radio', { name: '매일' }).check();
    await page.getByRole('dialog', { name: '반복 설정' }).getByRole('button', { name: '취소' }).click();
    await expect(f.getByRole('button', { name: /^반복/ })).toContainText('매주 월·목, 12/31까지');
    // ESC 는 반복 설정만 닫고 Form 유지
    await f.getByRole('button', { name: /^반복/ }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: '반복 설정' })).toHaveCount(0);
    await expect(form(page)).toBeVisible();
    await f.getByRole('button', { name: '저장' }).click();
    const rows = await dump(page);
    expect(rows[0].repeat).toEqual({ freq: 'weekly', weekdays: [1, 4], until: '2026-12-31' });
    // 월 뷰에 회차 표시 (9/17 목, 9/21 월)
    for (const d of ['2026-09-17', '2026-09-21']) {
      await expect(page.locator(`[data-date="${d}"]`)).toContainText(isMobile(info) ? '' : '반복 일정');
      await expect(page.getByRole('gridcell', { name: new RegExp(`${Number(d.slice(8))}일.*일정 1건`) }).first()).toBeVisible();
    }
  });
});

async function openDetailFromMonth(page: Page, info: { project: { name: string } }, date: string, title: string) {
  if (isMobile(info)) {
    await page.goto('/');
    return;
  }
  await page.locator(`[data-date="${date}"]`).getByRole('button', { name: new RegExp(title) }).first().click();
}

test.describe('@2-3 detail / edit / delete', () => {
  test('detail from month preview, fields, ✕ returns (AC11 AC17)', async ({ page }, info) => {
    test.skip(isMobile(info), 'Mobile 월 뷰는 Dot (상세는 일 뷰에서 확인)');
    await open(page, '/calendar?month=2026-09', ['calendar-basic']);
    await openDetailFromMonth(page, info, '2026-09-01', '병원 예약');
    const d = detail(page);
    await expect(d).toBeVisible();
    await expect(d.getByRole('heading', { name: '병원 예약' })).toBeVisible();
    await expect(d).toContainText('2026년 9월 1일 (화)');
    await expect(d).toContainText('11:00 – 12:00');
    await expect(d.getByText('반복')).toHaveCount(0);
    await expect(d.getByText('메모')).toHaveCount(0);
    await expect(d.getByRole('button', { name: '수정' })).toBeVisible();
    await expect(d.getByRole('button', { name: '삭제' })).toBeVisible();
    await expect(d).not.toContainText(/Google|Source/);
    await d.getByRole('button', { name: '닫기' }).click();
    await expect(page).toHaveURL(/\/calendar\?month=2026-09/);
    await expect(page.locator('[data-date="2026-09-01"]').getByRole('button', { name: /병원 예약/ })).toBeFocused();
  });

  test('day view card / all-day chip open detail; edit returns to detail (AC11 AC12 AC17)', async ({ page }) => {
    await open(page, '/calendar/day/2026-09-05', ['calendar-basic']);
    await page.getByRole('button', { name: /회사 창립기념일/ }).click();
    await expect(detail(page)).toContainText('종일');
    await detail(page).getByRole('button', { name: '닫기' }).click();
    await page.locator('[data-event-card]', { hasText: '치과 진료' }).click();
    const d = detail(page);
    await d.getByRole('button', { name: '수정' }).click();
    const f = form(page);
    await expect(f.getByRole('heading', { name: '일정 수정' })).toBeVisible();
    await expect(f.getByLabel(/^제목/)).toHaveValue('치과 진료');
    await expect(f.getByLabel(/^시작/)).toHaveValue('15:00');
    await f.getByLabel(/^제목/).fill('치과 진료(변경)');
    await f.getByLabel(/^메모/).fill('스케일링');
    await f.getByRole('button', { name: '저장' }).click();
    await expect(form(page)).toHaveCount(0);
    await expect(detail(page)).toContainText('치과 진료(변경)');
    await expect(detail(page)).toContainText('스케일링');
    await detail(page).getByRole('button', { name: '닫기' }).click();
    await expect(page).toHaveURL(/\/calendar\/day\/2026-09-05$/); // Day View 유지
    expect((await dump(page)).find((r) => r.title === '치과 진료(변경)')).toBeTruthy();
  });

  test('single delete: confirm, cancel returns, delete + undo within 5s (AC13 AC15 AC20)', async ({ page }) => {
    await open(page, '/calendar/day/2026-09-05', ['calendar-basic']);
    await page.locator('[data-event-card]', { hasText: '운동' }).click();
    await detail(page).getByRole('button', { name: '삭제' }).click();
    const c = page.getByRole('alertdialog');
    await expect(c).toContainText('이 일정을 삭제할까요?');
    await expect(c).toContainText('운동');
    await expect(c).toContainText('19:00 – 20:00');
    await expect(c.getByRole('radio')).toHaveCount(0);
    await c.getByRole('button', { name: '취소' }).click();
    await expect(detail(page)).toBeVisible();
    await detail(page).getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByText('일정을 삭제했습니다.')).toBeVisible();
    await expect(page.locator('[data-event-card]', { hasText: '운동' })).toHaveCount(0);
    expect((await dump(page)).length).toBe(10);
    await page.getByRole('button', { name: '되돌리기' }).click();
    await expect(page.locator('[data-event-card]', { hasText: '운동' })).toHaveCount(1);
    expect((await dump(page)).length).toBe(11);
  });

  test('undo expires after 5s (AC15)', async ({ page }) => {
    await open(page, '/calendar/day/2026-09-05', ['calendar-basic']);
    await page.locator('[data-event-card]', { hasText: '운동' }).click();
    await detail(page).getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await expect(page.getByRole('button', { name: '되돌리기' })).toBeVisible();
    await expect(page.getByRole('button', { name: '되돌리기' })).toHaveCount(0, { timeout: 7000 });
    expect((await dump(page)).length).toBe(10);
  });

  test('repeat delete scopes: this only / this and following / first occurrence (AC14 AC22)', async ({ page }) => {
    await open(page, '/calendar/day/2026-09-10', ['calendar-recurring']);
    await page.locator('[data-event-card]', { hasText: '매주 월목 운동' }).click();
    await expect(detail(page)).toContainText('매주 월·목, 12/31까지');
    await detail(page).getByRole('button', { name: '삭제' }).click();
    const c = page.getByRole('alertdialog');
    await expect(c.getByRole('radio', { name: '이 일정만' })).toBeChecked();
    await expect(c.getByRole('radio', { name: '이 일정 및 이후 일정' })).toBeVisible();
    await expect(c.getByText('모든 반복')).toHaveCount(0);
    await c.getByRole('button', { name: '삭제' }).click();
    await expect(page.locator('[data-event-card]', { hasText: '매주 월목 운동' })).toHaveCount(0);
    await page.getByRole('button', { name: '되돌리기' }).click();
    await expect(page.locator('[data-event-card]', { hasText: '매주 월목 운동' })).toHaveCount(1);
    // 이후 모두: 9/17 이후 제거, 이전은 유지
    await page.evaluate(() => {
      history.pushState({}, '', '/calendar/day/2026-09-17');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await page.locator('[data-event-card]', { hasText: '매주 월목 운동' }).click();
    await detail(page).getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('radio', { name: '이 일정 및 이후 일정' }).check();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    const rec = (await dump(page)).find((r) => r.title === '매주 월목 운동') as { repeat: { until: string } };
    expect(rec.repeat.until).toBe('2026-09-16');
  });

  test('first occurrence "and following" deletes whole series (AC22)', async ({ page }) => {
    // 시작일(9/1)은 화요일이라 실제 첫 회차 = 9/3(목)
    await open(page, '/calendar/day/2026-09-03', ['calendar-recurring']);
    await page.locator('[data-event-card]', { hasText: '매주 월목 운동' }).click();
    await detail(page).getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('radio', { name: '이 일정 및 이후 일정' }).check();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    expect((await dump(page)).find((r) => r.title === '매주 월목 운동')).toBeUndefined();
  });

  test('delete failure keeps event, toast retry (AC16)', async ({ page }) => {
    await open(page, '/calendar/day/2026-09-05', ['calendar-basic']);
    await page.locator('[data-event-card]', { hasText: '운동' }).click();
    await page.evaluate(() => window.__myerp.fault.set({ target: 'events.write', mode: 'fail' }));
    await detail(page).getByRole('button', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await expect(page.getByText('일정을 삭제하지 못했습니다.')).toBeVisible();
    expect((await dump(page)).length).toBe(11);
    await page.evaluate(() => window.__myerp.fault.clear());
    await page.getByRole('button', { name: '재시도' }).click();
    await expect(page.getByText('일정을 삭제했습니다.')).toBeVisible();
    expect((await dump(page)).length).toBe(10);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('monthly-31 edit keeps occurrences; 200-char title (AC21 AC22)', async ({ page }) => {
    await open(page, '/calendar/day/2026-02-28', ['calendar-recurring'], '2026-02-10T09:00');
    await page.locator('[data-event-card]', { hasText: '월말 정산' }).click();
    await detail(page).getByRole('button', { name: '수정' }).click();
    await form(page).getByLabel(/^메모/).fill('메모 추가');
    await form(page).getByRole('button', { name: '저장' }).click();
    await detail(page).getByRole('button', { name: '닫기' }).click();
    await expect(page.locator('[data-event-card]', { hasText: '월말 정산' })).toHaveCount(1); // 2월 말일(28)
    const long = '가'.repeat(200);
    await page.getByRole('button', { name: '+ 일정' }).click();
    await form(page).getByLabel(/^제목/).fill(long);
    await form(page).getByRole('button', { name: '저장' }).click();
    await page.getByRole('button', { name: new RegExp('가{20}') }).first().click();
    await expect(detail(page).getByRole('heading', { name: long })).toBeVisible();
    const box = await detail(page).getByRole('heading', { name: long }).boundingBox();
    expect(box!.height).toBeGreaterThan(30); // 줄바꿈
  });
});

test.describe('@2-3 scope / a11y / responsive', () => {
  test('no Google/category/payment UI (AC24)', async ({ page }) => {
    await open(page, '/calendar', ['calendar-basic']);
    await page.getByRole('button', { name: '+ 일정' }).click();
    // 사이드바 '연동 예정' 박스(Shell)는 범위 밖: 캘린더 본문과 Form 에서만 확인
    const text = (await page.getByRole('dialog').innerText()) + (await page.getByRole('region', { name: '월 뷰' }).innerText());
    for (const w of ['Google', '카테고리', '예정 결제', '필터']) expect(text).not.toContain(w);
  });

  test('axe on form and detail (AC23)', async ({ page }) => {
    await open(page, '/calendar/day/2026-09-05', ['calendar-basic']);
    await page.getByRole('button', { name: '+ 일정' }).click();
    let r = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
    expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
    await page.keyboard.press('Escape');
    await page.locator('[data-event-card]', { hasText: '치과 진료' }).click();
    r = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
    expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);
  });

  test('mobile: detail is a Sheet, buttons >= 44px (AC19)', async ({ page }, info) => {
    test.skip(!isMobile(info), 'Mobile only');
    await open(page, '/calendar/day/2026-09-05', ['calendar-basic']);
    await page.locator('[data-event-card]', { hasText: '치과 진료' }).click();
    expect(await page.locator('[data-overlay="modal"]').count()).toBe(1);
    const dlg = detail(page);
    const box = await dlg.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(388);
    expect(box!.y + box!.height).toBeGreaterThanOrEqual(840 - 1); // 하단 고정
    for (const n of ['수정', '삭제']) expect((await dlg.getByRole('button', { name: n }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });
});
