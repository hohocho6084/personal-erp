import { afterEach, describe, expect, it } from 'vitest';
import { db } from '../../src/platform/storage/db';
import { fault } from '../../src/platform/storage/faultInjection';
import { KEYS } from '../../src/platform/storage/localStore';
import { backupFileName, buildBackup, restoreBackup, validateBackupText } from '../../src/domain/backup';
import { testHooks } from '../../src/platform/testHooks';

afterEach(() => testHooks.reset());

const base = () => ({
  app: 'myerp',
  schemaVersion: 1,
  exportedAt: '2026-09-30T03:00:00.000Z',
  data: { events: [], transactions: [], categories: [], budgets: [], recurringRules: [], memos: [] },
  settings: { weekStart: 'sun' },
  dashboardLayout: null,
});
const tx = (id: string, categoryId = 'cat_food') => ({
  id, type: 'expense', title: '점심 🍚', amount: 9500, categoryId, date: '2026-09-16', method: 'cash', createdAt: 'a', updatedAt: 'b',
});
const ok = (o: unknown) => validateBackupText(JSON.stringify(o)).ok;

describe('backup 검증 (5-3)', () => {
  it('유효한 빈 백업 · 한글/이모지 (AC10)', () => {
    expect(ok(base())).toBe(true);
    const b = base();
    b.data.transactions = [tx('t1')] as never;
    expect(ok(b)).toBe(true);
  });

  it('손상 · 다른 앱 · 필수 누락 · 타입 오류 · 높은 schemaVersion (AC06)', () => {
    expect(validateBackupText('{not json').ok).toBe(false);
    expect(validateBackupText('[]').ok).toBe(false);
    expect(ok({ ...base(), app: 'other' })).toBe(false);
    expect(ok({ ...base(), schemaVersion: 2 })).toBe(false);
    const noSettings: Record<string, unknown> = { ...base() };
    delete noSettings.settings;
    expect(ok(noSettings)).toBe(false);
    const b = base();
    b.data.transactions = [{ ...tx('t1'), amount: '9500' }] as never;
    expect(ok(b)).toBe(false);
  });

  it('참조 무결성 · 중복 ID (AC06 AC10)', () => {
    const missing = base();
    missing.data.transactions = [tx('t1', 'cat_nope')] as never;
    expect(ok(missing)).toBe(false);
    const mine = base();
    mine.data.categories = [{ id: 'c1', name: '데이트', createdAt: '' }] as never;
    mine.data.transactions = [tx('t1', 'c1')] as never;
    expect(ok(mine)).toBe(true);
    const dup = base();
    dup.data.transactions = [tx('t1'), tx('t1')] as never;
    expect(ok(dup)).toBe(false);
    const dupName = base();
    dupName.data.categories = [{ id: 'c1', name: '식비', createdAt: '' }] as never;
    expect(ok(dupName)).toBe(false);
  });

  it('파일명 = myerp-backup-YYYY-MM-DD.json', () => {
    expect(backupFileName(new Date(2026, 8, 30))).toBe('myerp-backup-2026-09-30.json');
  });
});

describe('backup Round-trip · 원자성 (AC02 AC05 AC07 AC08)', () => {
  it('내보내기 -> 변경 -> 복원 = 내보낸 시점 · 영수증 제외 · 설정/Layout 적용', async () => {
    await testHooks.seedFixture('finance-basic');
    await db.receipts.put({ id: 'fx-receipt-1', blob: new Blob(['x']), mime: 'image/png', name: 'r.png', size: 1, createdAt: '' });
    localStorage.setItem(KEYS.settings, JSON.stringify({ weekStart: 'sun' }));
    const snap = await buildBackup();
    expect(JSON.stringify(snap)).not.toContain('receiptId');
    expect(JSON.stringify(snap)).not.toContain('blob');
    const before = (await db.transactions.toArray()).map((t) => ({ ...t, receiptId: undefined })).sort((a, b) => a.id.localeCompare(b.id));

    const parsed = validateBackupText(JSON.stringify(snap));
    expect(parsed.ok).toBe(true);
    await db.transactions.clear();
    await db.budgets.put({ effectiveMonth: '2030-01', amount: 1 });
    localStorage.setItem(KEYS.settings, JSON.stringify({ weekStart: 'mon' }));
    if (parsed.ok) await restoreBackup(parsed.backup);

    const after = (await db.transactions.toArray()).sort((a, b) => a.id.localeCompare(b.id));
    expect(after.map((t) => ({ ...t, receiptId: undefined }))).toEqual(before);
    expect(after.every((t) => t.receiptId === undefined)).toBe(true);
    expect(await db.receipts.count()).toBe(0);
    expect(await db.budgets.get('2030-01')).toBeUndefined();
    expect(JSON.parse(localStorage.getItem(KEYS.settings)!).weekStart).toBe('sun');
  });

  it('쓰기 실패 -> Rollback, 기존 데이터 불변 (AC07)', async () => {
    await testHooks.seedFixture('finance-basic');
    const before = await db.transactions.count();
    const b = base();
    b.data.transactions = [tx('only')] as never;
    const parsed = validateBackupText(JSON.stringify(b));
    fault.set({ target: 'transactions.write', mode: 'fail' });
    if (!parsed.ok) throw new Error('invalid');
    await expect(restoreBackup(parsed.backup)).rejects.toThrow();
    expect(await db.transactions.count()).toBe(before);
    expect(await db.transactions.get('only')).toBeUndefined();
    expect(localStorage.getItem(KEYS.settings)).toBeNull();
  });

  it('잘못된 Layout 은 Default 로 복구하고 복원은 진행 (AC07)', async () => {
    const b = { ...base(), dashboardLayout: { schemaVersion: 1, desktop: { items: [{ id: 'nope', size: 'x', x: 0, y: 0 }] }, mobile: null } };
    const parsed = validateBackupText(JSON.stringify(b));
    if (!parsed.ok) throw new Error('invalid');
    await restoreBackup(parsed.backup);
    expect(localStorage.getItem(KEYS.dashboardLayout)).toBeNull();
  });

  it('빈 데이터 백업 복원 -> 전부 비움 (AC10)', async () => {
    await testHooks.seedFixture('finance-basic');
    const parsed = validateBackupText(JSON.stringify(base()));
    if (!parsed.ok) throw new Error('invalid');
    await restoreBackup(parsed.backup);
    expect(await db.transactions.count()).toBe(0);
  });
});
