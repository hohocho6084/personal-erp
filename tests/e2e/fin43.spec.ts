import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// @4-3 거래 입력/수정 Form (3 Viewport). 기준 시각 2026-09-16 09:30
type Fx = 'finance-basic' | 'finance-empty' | 'finance-dense';

async function open(page: Page, url = '/finance', fixtures: Fx[] = ['finance-basic']) {
  await page.goto('/');
  await page.waitForFunction(() => '__myerp' in window);
  await page.evaluate(
    async ([n, fx]) => {
      await window.__myerp.reset();
      window.__myerp.setNow(n as string);
      for (const f of fx as string[]) await window.__myerp.seedFixture(f as never);
    },
    ['2026-09-16T09:30', fixtures] as const,
  );
  await page.evaluate((u) => {
    history.pushState({}, '', u);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, url);
}
const info = (i: { project: { name: string } }) => i.project.name;
const addBtn = (page: Page) => page.getByTestId('finance-list').getByRole('button', { name: /^\+ (거래 )?입력$/ });
const newForm = (page: Page) => page.getByRole('dialog', { name: '거래 입력' });
const editForm = (page: Page) => page.getByRole('dialog', { name: '거래 수정' });
const detail = (page: Page) => page.getByRole('dialog', { name: '거래 상세' });
const row = (page: Page, title: string) => page.getByRole('button', { name: new RegExp(`^${title},`) });
const dump = (page: Page, t: 'transactions' | 'receipts') => page.evaluate((x) => window.__myerp.dump(x), t) as Promise<Record<string, unknown>[]>;
const severe = (r: { violations: { impact?: string | null }[] }) => r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const png = (name: string) => ({ name, mimeType: 'image/png', buffer: PNG });
const warn = (page: Page) => page.getByRole('alertdialog', { name: '변경사항이 저장되지 않았습니다.' });

async function openNew(page: Page) {
  await addBtn(page).click();
  const f = newForm(page);
  await expect(f.getByTestId('transaction-form')).toBeVisible();
  return f;
}
async function fillValid(f: ReturnType<typeof newForm>, over: { title?: string; amount?: string } = {}) {
  await f.getByLabel(/^거래명/).fill(over.title ?? '점심 식사');
  await f.getByLabel(/^금액/).fill(over.amount ?? '12000');
  await f.getByLabel(/^카테고리/).selectOption('cat_food');
  await f.getByLabel(/^결제수단/).selectOption('credit');
}

test.describe('@4-3 new form', () => {
  test('title, field order, defaults, options (AC01 AC05 AC06)', async ({ page }) => {
    await open(page);
    const f = await openNew(page);
    await expect(f.getByRole('heading', { name: '거래 입력' })).toBeVisible();
    const radios = f.getByRole('radio');
    await expect(radios.nth(0)).toHaveText('지출');
    await expect(radios.nth(0)).toBeChecked();
    await expect(radios.nth(1)).toHaveText('수입');
    // 필드 순서
    const labels = await f.locator('form').locator('label, [role=radiogroup], button:has-text("첨부"), button:has-text("취소"), button:has-text("저장")').evaluateAll((els) =>
      els.map((e) => (e.getAttribute('role') === 'radiogroup' ? '유형' : (e.textContent ?? '').replace(/[\s*]/g, '').replace(/\(.*$/, ''))),
    );
    expect(labels).toEqual(['유형', '거래명', '금액', '카테고리', '날짜', '결제수단', '메모', '첨부', '취소', '저장']);
    await expect(f.getByLabel(/^날짜/)).toHaveValue('2026.09.16');
    await expect(f.getByLabel(/^날짜/)).not.toHaveValue(/:/);
    // 카테고리: 기본 13 + 내 카테고리(가나다순), 검색·관리·추가 CTA 없음
    const cat = f.getByLabel(/^카테고리/);
    const groups = await cat.locator('optgroup').evaluateAll((gs) => gs.map((g) => [g.getAttribute('label'), [...g.querySelectorAll('option')].map((o) => o.textContent)]));
    expect(groups).toEqual([
      ['기본 카테고리', ['식비', '교통', '쇼핑', '생활', '주거', '구독·고정비', '건강', '여가', '급여', '부수입', '용돈', '환급', '기타']],
      ['내 카테고리', ['데이트', '반려동물']],
    ]);
    await expect(f.getByRole('button', { name: /카테고리 (관리|추가)|새 카테고리/ })).toHaveCount(0);
    await expect(f.getByRole('searchbox')).toHaveCount(0);
    // 결제수단 5종
    const methods = await f.getByLabel(/^결제수단/).locator('option:not([disabled])').allTextContents();
    expect(methods).toEqual(['신용카드', '체크카드', '현금', '계좌이체', '기타']);
    // 달력 Picker, 오늘/과거/미래 선택 가능
    await f.getByRole('button', { name: '달력 열기' }).click();
    await f.getByRole('button', { name: '2026년 9월 30일' }).click();
    await expect(f.getByLabel(/^날짜/)).toHaveValue('2026.09.30');
    await f.getByLabel(/^날짜/).fill('20200105');
    await expect(f.getByLabel(/^날짜/)).toHaveValue('2020.01.05');
  });

  test('type switch keeps fields, resets method, relabels (AC02)', async ({ page }) => {
    await open(page);
    const f = await openNew(page);
    await f.getByLabel(/^거래명/).fill('중고거래');
    await f.getByLabel(/^금액/).fill('30000');
    await f.getByLabel(/^카테고리/).selectOption('cat_side');
    await f.getByLabel(/^메모/).fill('메모');
    await f.getByLabel(/^결제수단/).selectOption('credit');
    await f.getByRole('radio', { name: '수입' }).click();
    await expect(f.getByRole('radio', { name: '수입' })).toBeChecked();
    await expect(f.getByLabel(/^입금 방식/)).toHaveValue('');
    await expect(f.getByText('결제수단')).toHaveCount(0);
    expect(await f.getByLabel(/^입금 방식/).locator('option:not([disabled])').allTextContents()).toEqual(['계좌이체', '현금', '기타']);
    await expect(f.getByLabel(/^거래명/)).toHaveValue('중고거래');
    await expect(f.getByLabel(/^금액/)).toHaveValue('30,000');
    await expect(f.getByLabel(/^카테고리/)).toHaveValue('cat_side');
    await expect(f.getByLabel(/^메모/)).toHaveValue('메모');
    await expect(f.getByLabel(/^날짜/)).toHaveValue('2026.09.16');
    // 방향키
    await f.getByRole('radio', { name: '수입' }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(f.getByRole('radio', { name: '지출' })).toBeChecked();
  });

  test('amount sanitising and validation messages (AC03 AC04 AC17)', async ({ page }) => {
    await open(page);
    const f = await openNew(page);
    const amount = f.getByLabel(/^금액/);
    await amount.fill('');
    await amount.pressSequentially('-5,5a00±');
    await expect(amount).toHaveValue('5,500');
    await amount.fill('3200000');
    await expect(amount).toHaveValue('3,200,000');
    await amount.fill('1,234원');
    await expect(amount).toHaveValue('1,234');
    // 전부 누락
    await amount.fill('');
    await f.getByLabel(/^거래명/).fill('   ');
    await f.getByRole('button', { name: '저장' }).click();
    for (const [lbl, msg] of [
      [/^거래명/, '거래명을 입력해주세요.'],
      [/^금액/, '금액을 입력해주세요.'],
      [/^카테고리/, '카테고리를 선택해주세요.'],
      [/^결제수단/, '결제수단을 선택해주세요.'],
    ] as const) {
      const input = f.getByLabel(lbl);
      await expect(input).toHaveAttribute('aria-invalid', 'true');
      const id = await input.getAttribute('aria-describedby');
      await expect(page.locator(`[id="${id}"]`)).toHaveText(msg);
    }
    await expect(f.getByRole('alert')).toHaveCount(0); // 상단 Error Summary 없음
    expect(await dump(page, 'transactions')).toHaveLength(20);
    await amount.fill('0');
    await f.getByRole('button', { name: '저장' }).click();
    await expect(f.getByText('0보다 큰 금액을 입력해주세요.')).toBeVisible();
    await f.getByRole('radio', { name: '수입' }).click();
    await f.getByRole('button', { name: '저장' }).click();
    await expect(f.getByText('입금 방식을 선택해주세요.')).toBeVisible();
    expect(await dump(page, 'transactions')).toHaveLength(20);
  });

  test('save creates, updates list/KPI, no toast, persists (AC07 AC16 AC17)', async ({ page }) => {
    await open(page);
    const f = await openNew(page);
    await fillValid(f, { title: '  점심 식사  ', amount: '999999999' });
    await f.getByRole('button', { name: '저장' }).click();
    await expect(newForm(page)).toHaveCount(0);
    await expect(page.getByTestId('toast')).toHaveCount(0);
    await expect(row(page, '점심 식사')).toBeVisible();
    await expect(page.locator('[data-kpi="expense"]')).toContainText('₩1,001,239,999');
    await expect(page.getByTestId('result-count')).toHaveText(/^17건/);
    const saved = (await dump(page, 'transactions')).find((t) => t.title === '점심 식사');
    expect(saved).toMatchObject({ amount: 999999999, categoryId: 'cat_food', method: 'credit', date: '2026-09-16', type: 'expense' });
    await page.goto('/finance?period=custom&from=2026-09-01&to=2026-09-30'); // 새로고침(저장된 데이터 확인)
    await expect(row(page, '점심 식사')).toBeVisible();
    // 최소 금액 1
    const g = await openNew(page);
    await fillValid(g, { title: '껌', amount: '1' });
    await g.getByRole('button', { name: '저장' }).click();
    expect((await dump(page, 'transactions')).find((t) => t.title === '껌')).toMatchObject({ amount: 1 });
  });

  test('income save and category rename shows new name (AC16)', async ({ page }) => {
    await open(page);
    const f = await openNew(page);
    await f.getByRole('radio', { name: '수입' }).click();
    await f.getByLabel(/^거래명/).fill('프리랜스');
    await f.getByLabel(/^금액/).fill('500000');
    await f.getByLabel(/^카테고리/).selectOption('cat_my_date');
    await f.getByLabel(/^입금 방식/).selectOption('transfer');
    await f.getByRole('button', { name: '저장' }).click();
    await expect(row(page, '프리랜스')).toContainText('데이트');
    // 이름 변경은 ID 참조: Dexie 직접 갱신 후 liveQuery 반영
    await page.evaluate(() => {
      return new Promise<void>((res, rej) => {
        const r = indexedDB.open('myerp');
        r.onsuccess = () => {
          const d = r.result;
          const t = d.transaction('categories', 'readwrite');
          const s = t.objectStore('categories');
          const g = s.get('cat_my_date');
          g.onsuccess = () => s.put({ ...g.result, name: '연애' });
          t.oncomplete = () => (d.close(), res());
          t.onerror = () => rej(t.error);
        };
      });
    });
    await page.goto('/finance?period=custom&from=2026-09-01&to=2026-09-30');
    await expect(row(page, '프리랜스')).toContainText('연애');
  });

  test('save failure keeps form and values, retry works (AC07 AC08)', async ({ page }) => {
    await open(page);
    const f = await openNew(page);
    await fillValid(f);
    await page.evaluate(() => window.__myerp.fault.set({ target: 'transactions.write', mode: 'fail' }));
    await f.getByRole('button', { name: '저장' }).click();
    const alert = f.getByRole('alert');
    await expect(alert).toContainText('거래를 저장하지 못했습니다. 다시 시도해주세요.');
    await expect(f.getByLabel(/^거래명/)).toHaveValue('점심 식사');
    await expect(f.getByLabel(/^금액/)).toHaveValue('12,000');
    await expect(f.getByRole('button', { name: '저장' })).toBeEnabled();
    expect(await dump(page, 'transactions')).toHaveLength(20);
    await page.evaluate(() => window.__myerp.fault.clear());
    await alert.getByRole('button', { name: '다시 시도' }).click();
    await expect(newForm(page)).toHaveCount(0);
    await expect(row(page, '점심 식사')).toBeVisible();
  });

  test('saving state disables button (AC07)', async ({ page }) => {
    await open(page);
    const f = await openNew(page);
    await fillValid(f);
    await page.evaluate(() => window.__myerp.fault.set({ target: 'transactions.write', mode: 'delay', ms: 800 }));
    await f.getByRole('button', { name: '저장' }).click();
    await expect(f.getByRole('button', { name: '저장 중...' })).toBeDisabled();
    await expect(newForm(page)).toHaveCount(0);
    expect((await dump(page, 'transactions')).filter((t) => t.title === '점심 식사')).toHaveLength(1);
  });
});

test.describe('@4-3 edit in detail container', () => {
  test('Detail to Edit to Detail in the same container, selected row kept (AC09)', async ({ page }) => {
    await open(page);
    await row(page, '스타벅스').click();
    await expect(detail(page)).toBeVisible();
    await detail(page).getByRole('button', { name: '수정' }).click();
    const e = editForm(page);
    await expect(e.getByRole('heading', { name: '거래 수정' })).toBeVisible();
    await expect(detail(page)).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(1); // 닫았다 열지 않음: Container 1개
    await expect(row(page, '스타벅스')).toHaveAttribute('data-selected', 'true');
    await expect(e.getByLabel(/^거래명/)).toHaveValue('스타벅스');
    await expect(e.getByLabel(/^금액/)).toHaveValue('5,500');
    await expect(e.getByLabel(/^카테고리/)).toHaveValue('cat_food');
    await expect(e.getByLabel(/^결제수단/)).toHaveValue('credit');
    // 취소 → Detail
    await e.getByRole('button', { name: '취소' }).click();
    await expect(detail(page)).toBeVisible();
    await expect(detail(page)).toContainText('스타벅스');
    // 수정 → 저장 → Detail 에 반영, Toast 없음, 선택 유지
    await detail(page).getByRole('button', { name: '수정' }).click();
    await editForm(page).getByLabel(/^거래명/).fill('블루보틀');
    await editForm(page).getByLabel(/^금액/).fill('7000');
    await editForm(page).getByRole('button', { name: '저장' }).click();
    await expect(detail(page)).toBeVisible();
    await expect(detail(page)).toContainText('블루보틀');
    await expect(detail(page)).toContainText('−₩7,000');
    await expect(page.getByTestId('toast')).toHaveCount(0);
    await expect(row(page, '블루보틀')).toHaveAttribute('data-selected', 'true');
    await expect(row(page, '스타벅스')).toHaveCount(0);
    expect(await dump(page, 'transactions')).toHaveLength(20);
  });

  test('edit to income resets method, shows 입금 방식 (AC02 AC09)', async ({ page }) => {
    await open(page);
    await row(page, '스타벅스').click();
    await detail(page).getByRole('button', { name: '수정' }).click();
    const e = editForm(page);
    await e.getByRole('radio', { name: '수입' }).click();
    await expect(e.getByLabel(/^입금 방식/)).toHaveValue('');
    await e.getByLabel(/^입금 방식/).selectOption('cash');
    await e.getByRole('button', { name: '저장' }).click();
    await expect(detail(page)).toContainText('입금 방식');
    await expect(detail(page)).toContainText('+₩5,500');
  });
});

test.describe('@4-3 receipt', () => {
  test('attach, replace, remove, non-image rejected (AC10 AC11)', async ({ page }) => {
    await open(page);
    const f = await openNew(page);
    await fillValid(f);
    await f.getByTestId('receipt-input').setInputFiles({ name: 'memo.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
    await expect(f.getByRole('button', { name: '첨부' })).toBeVisible();
    await expect(f.getByText('이미지 파일만 첨부할 수 있습니다.')).toBeVisible();
    await f.getByTestId('receipt-input').setInputFiles(png('r1.png'));
    await expect(f.getByTestId('receipt-name')).toHaveText('r1.png');
    await expect(f.getByRole('img', { name: '영수증 썸네일' })).toBeVisible();
    await expect(f.getByRole('button', { name: '교체' })).toBeVisible();
    await expect(f.getByRole('button', { name: '제거' })).toBeVisible();
    await f.getByTestId('receipt-input').setInputFiles(png('r2.png')); // 교체: 제거 없이 대체
    await expect(f.getByTestId('receipt-name')).toHaveText('r2.png');
    await f.getByRole('button', { name: '저장' }).click();
    await expect(newForm(page)).toHaveCount(0);
    await row(page, '점심 식사').click();
    await expect(detail(page).getByRole('img', { name: '영수증 썸네일' })).toBeVisible();
    await detail(page).getByRole('button', { name: '영수증 보기' }).click();
    await expect(page.getByTestId('receipt-image')).toBeVisible();
    await page.getByRole('dialog', { name: '영수증 미리보기' }).getByRole('button', { name: '닫기' }).click();
    const receipts = await dump(page, 'receipts');
    expect(receipts.filter((r) => r.name === 'r2.png')).toHaveLength(1);
    expect(receipts.some((r) => r.name === 'r1.png')).toBe(false);
  });

  test('remove/replace are dirty; cancel restores; save confirms (AC11)', async ({ page }) => {
    await open(page);
    await row(page, '스타벅스').click();
    await detail(page).getByRole('button', { name: '수정' }).click();
    const e = editForm(page);
    await expect(e.getByRole('img', { name: '영수증 썸네일' })).toBeVisible();
    await expect(e.getByTestId('receipt-name')).toHaveText('receipt.svg');
    await e.getByRole('button', { name: '제거' }).click();
    await expect(e.getByRole('button', { name: '첨부' })).toBeVisible();
    await e.getByRole('button', { name: '취소' }).click();
    await expect(warn(page)).toBeVisible(); // 제거도 변경
    await warn(page).getByRole('button', { name: '저장하지 않고 나가기' }).click();
    await expect(detail(page).getByRole('img', { name: '영수증 썸네일' })).toBeVisible(); // 기존 상태 복귀
    expect(await dump(page, 'receipts')).toHaveLength(1);
    // 제거 후 저장
    await detail(page).getByRole('button', { name: '수정' }).click();
    await editForm(page).getByRole('button', { name: '제거' }).click();
    await editForm(page).getByRole('button', { name: '저장' }).click();
    await expect(detail(page)).toContainText('첨부된 영수증 없음');
    expect(await dump(page, 'receipts')).toHaveLength(0);
    // 교체(추가) 후 취소 → 변경 경고
    await detail(page).getByRole('button', { name: '수정' }).click();
    await editForm(page).getByTestId('receipt-input').setInputFiles(png('n.png'));
    await editForm(page).getByRole('button', { name: '취소' }).click();
    await expect(warn(page)).toBeVisible();
    await warn(page).getByRole('button', { name: '계속 수정' }).click();
    await expect(editForm(page).getByTestId('receipt-name')).toHaveText('n.png');
  });
});

test.describe('@4-3 unsaved changes', () => {
  test('no change closes silently with every trigger (AC12)', async ({ page }) => {
    await open(page);
    let f = await openNew(page);
    await f.getByRole('button', { name: '취소' }).click();
    await expect(newForm(page)).toHaveCount(0);
    await expect(warn(page)).toHaveCount(0);
    f = await openNew(page);
    await page.keyboard.press('Escape');
    await expect(newForm(page)).toHaveCount(0);
    f = await openNew(page);
    await f.getByRole('button', { name: '닫기' }).click();
    await expect(newForm(page)).toHaveCount(0);
    await expect(warn(page)).toHaveCount(0);
  });

  test('dirty: cancel / ESC / ✕ show warning; keep editing preserves values; leave discards (AC12)', async ({ page }) => {
    await open(page);
    const f = await openNew(page);
    await f.getByLabel(/^거래명/).fill('임시');
    for (const trigger of ['cancel', 'esc', 'x'] as const) {
      if (trigger === 'cancel') await f.getByRole('button', { name: '취소' }).click();
      else if (trigger === 'esc') await page.keyboard.press('Escape');
      else await f.getByRole('button', { name: '닫기' }).click();
      await expect(warn(page)).toBeVisible();
      await expect(warn(page)).toContainText('수정한 내용을 저장하지 않고 나갈까요?');
      await warn(page).getByRole('button', { name: '계속 수정' }).click();
      await expect(warn(page)).toHaveCount(0);
      await expect(f.getByLabel(/^거래명/)).toHaveValue('임시');
    }
    await f.getByRole('button', { name: '취소' }).click();
    await warn(page).getByRole('button', { name: '저장하지 않고 나가기' }).click();
    await expect(newForm(page)).toHaveCount(0);
    expect(await dump(page, 'transactions')).toHaveLength(20);
    const g = await openNew(page);
    await expect(g.getByLabel(/^거래명/)).toHaveValue(''); // 폐기됨
  });

  test('backdrop tap on mobile follows unsaved rule (AC15)', async ({ page }, i) => {
    test.skip(info(i) !== 'mobile', 'Backdrop 은 Mobile Sheet');
    await open(page);
    const f = await openNew(page);
    await f.getByLabel(/^거래명/).fill('임시');
    await page.getByTestId('backdrop').first().click({ position: { x: 5, y: 5 } });
    await expect(warn(page)).toBeVisible();
    await warn(page).getByRole('button', { name: '계속 수정' }).click();
    await expect(f.getByLabel(/^거래명/)).toHaveValue('임시');
  });

  test('other row, category manager, other page (AC12)', async ({ page }, i) => {
    test.skip(info(i) === 'mobile', 'Mobile 은 Form 이 전체 높이 Sheet 라 목록 Row 에 닿을 수 없음');
    await open(page);
    let f = await openNew(page);
    await f.getByLabel(/^거래명/).fill('임시');
    // 다른 거래 선택 (Non-modal Drawer: 목록 조작 가능)
    await row(page, '스타벅스').click();
    await expect(warn(page)).toBeVisible();
    await warn(page).getByRole('button', { name: '계속 수정' }).click();
    await expect(f.getByLabel(/^거래명/)).toHaveValue('임시');
    // 카테고리 관리 진입
    await page.getByRole('button', { name: '카테고리 관리' }).evaluate((el) => (el as HTMLElement).click()); // Drawer 가 가린 Header 버튼
    await expect(warn(page)).toBeVisible();
    await warn(page).getByRole('button', { name: '계속 수정' }).click();
    await expect(newForm(page)).toBeVisible();
    // 다른 Page 이동
    await page.getByRole('link', { name: '캘린더' }).first().click();
    await expect(warn(page)).toBeVisible();
    await warn(page).getByRole('button', { name: '계속 수정' }).click();
    await expect(page).toHaveURL(/\/finance/);
    await expect(f.getByLabel(/^거래명/)).toHaveValue('임시');
    await page.getByRole('link', { name: '캘린더' }).first().click();
    await warn(page).getByRole('button', { name: '저장하지 않고 나가기' }).click();
    await expect(page).toHaveURL(/\/calendar/);
    await expect(newForm(page)).toHaveCount(0);
    // 변경 없는 Form + 다른 거래 선택 = 경고 없이 이동
    await page.goBack();
    f = await openNew(page);
    await row(page, '스타벅스').click();
    await expect(warn(page)).toHaveCount(0);
    await expect(detail(page)).toBeVisible();
    await expect(newForm(page)).toHaveCount(0);
  });

  test('edit dirty: row switch, ESC, saved has no re-warn (AC12)', async ({ page }, i) => {
    await open(page);
    await row(page, '스타벅스').click();
    await detail(page).getByRole('button', { name: '수정' }).click();
    await editForm(page).getByLabel(/^메모/).fill('변경');
    await page.keyboard.press('Escape');
    await expect(warn(page)).toBeVisible();
    await warn(page).getByRole('button', { name: '저장하지 않고 나가기' }).click();
    await expect(detail(page)).toBeVisible(); // Edit = Detail 복귀
    await expect(detail(page)).toContainText('아침 커피');
    if (info(i) !== 'mobile') {
      await detail(page).getByRole('button', { name: '수정' }).click();
      await editForm(page).getByLabel(/^메모/).fill('변경');
      await row(page, '택시').click();
      await expect(warn(page)).toBeVisible();
      await warn(page).getByRole('button', { name: '저장하지 않고 나가기' }).click();
      await expect(detail(page)).toContainText('택시');
      await expect(row(page, '택시')).toHaveAttribute('data-selected', 'true');
    }
    // 저장 성공 후 같은 경고가 다시 나오지 않는다
    await detail(page).getByRole('button', { name: '수정' }).click();
    await editForm(page).getByLabel(/^메모/).fill('저장될 메모');
    await editForm(page).getByRole('button', { name: '저장' }).click();
    await expect(detail(page)).toContainText('저장될 메모');
    await page.keyboard.press('Escape');
    await expect(warn(page)).toHaveCount(0);
    await expect(detail(page)).toHaveCount(0);
  });
});

test.describe('@4-3 responsive and a11y', () => {
  test('container by viewport, focus, axe (AC15 AC18)', async ({ page }, i) => {
    await open(page);
    const f = await openNew(page);
    const mobile = info(i) === 'mobile';
    // 첫 필드(거래 유형)에 Focus
    await expect(f.getByRole('radio', { name: '지출' })).toBeFocused();
    if (mobile) {
      await expect(page.locator('[data-overlay]')).toHaveAttribute('data-overlay', 'drawer'); // Layer 가 Sheet 로 그림
      await expect(f).toHaveAttribute('aria-modal', 'true');
      const box = await f.boundingBox();
      expect(box!.height).toBeGreaterThan(600); // 거의 전체 높이 Bottom Sheet(상단에 Backdrop 띠)
      await expect(f.getByRole('button', { name: '취소' })).toBeVisible();
      await expect(f.getByRole('button', { name: '저장' })).toBeVisible();
      // Focus Trap
      for (let n = 0; n < 40; n++) await page.keyboard.press('Tab');
      expect(await f.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    } else {
      await expect(f).toHaveAttribute('aria-modal', 'false');
      const box = await f.boundingBox();
      expect(box!.width).toBeLessThanOrEqual(353);
      await expect(page.getByTestId('backdrop')).toHaveCount(0);
    }
    // 오류 문구 연결
    await f.getByRole('button', { name: '저장' }).click();
    const id = await f.getByLabel(/^거래명/).getAttribute('aria-describedby');
    expect(id).toBeTruthy();
    expect(severe(await new AxeBuilder({ page }).include('[role=dialog]').analyze())).toEqual([]);
    await page.keyboard.press('Escape'); // 변경 없음 → 닫힘
    await expect(newForm(page)).toHaveCount(0);
  });

  test('empty state CTA opens form (AC01)', async ({ page }) => {
    await open(page, '/finance?period=30d&q=zzzz', ['finance-empty']);
    await page.goto('/'); // 동일 fixture 재시드 후 기간 내 0건 상태
    await open(page, '/finance', ['finance-empty']);
    await page.getByRole('button', { name: /^\+ (거래 )?입력$/ }).last().click();
    await expect(newForm(page)).toBeVisible();
  });
});
