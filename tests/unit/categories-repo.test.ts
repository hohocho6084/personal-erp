import { afterEach, describe, expect, it } from 'vitest';
import { db } from '../../src/platform/storage/db';
import { fault } from '../../src/platform/storage/faultInjection';
import { categoriesRepo, validateCategoryName } from '../../src/platform/storage/repositories/categories';
import { testHooks } from '../../src/platform/testHooks';

afterEach(() => testHooks.reset());

const mine = [{ id: 'm1', name: '데이트', createdAt: '' }];

describe('categories 관리 (4-1-3)', () => {
  it('이름 검증: Trim 후 빈 값 · 기본/내 카테고리 중복 · 자기 자신 제외 (AC02 AC03)', () => {
    expect(validateCategoryName('   ', mine)).toBe('empty');
    expect(validateCategoryName(' 식비 ', mine)).toBe('duplicate');
    expect(validateCategoryName('데이트', mine)).toBe('duplicate');
    expect(validateCategoryName('데이트', mine, 'm1')).toBeNull();
    expect(validateCategoryName('여행', mine)).toBeNull();
  });

  it('추가 · 이름 변경(거래는 id 참조라 그대로) · 삭제 (AC02 AC04 AC05)', async () => {
    const c = await categoriesRepo.add('  여행  ');
    expect(c.name).toBe('여행');
    await expect(categoriesRepo.add('여행')).rejects.toThrow('duplicate');
    await categoriesRepo.rename(c.id, '출장');
    expect((await db.categories.get(c.id))?.name).toBe('출장');
    expect(await categoriesRepo.remove(c.id)).toBe('ok');
    expect(await db.categories.count()).toBe(0);
  });

  it('사용 중(거래/반복 결제)이면 삭제하지 않고 재분류도 없다 (AC06)', async () => {
    await testHooks.seed({
      categories: mine,
      transactions: [{ id: 't', type: 'expense', title: 'x', amount: 1, categoryId: 'm1', date: '2026-09-01', method: 'cash', createdAt: '', updatedAt: '' }],
    });
    expect(await categoriesRepo.usageCount('m1')).toBe(1);
    expect(await categoriesRepo.remove('m1')).toBe('in-use');
    expect((await db.transactions.get('t'))?.categoryId).toBe('m1');
    expect(await db.categories.count()).toBe(1);
  });

  it('쓰기 장애 주입 시 실패한다', async () => {
    fault.set({ target: 'categories.write', mode: 'fail' });
    await expect(categoriesRepo.add('a')).rejects.toThrow('Injected');
  });
});
