import { DEFAULT_CATEGORIES } from '../../../domain/categories';
import { newId } from '../../ids';
import { applyFault } from '../faultInjection';
import { db, type CategoryRecord } from '../db';

export type CategoryNameError = 'empty' | 'duplicate';

/** 이름 검증(M7/M8): 공백 Trim 후 빈 값 · 기본 + 내 카테고리(자기 자신 제외)와 같은 이름. */
export function validateCategoryName(name: string, mine: CategoryRecord[], selfId?: string): CategoryNameError | null {
  const n = name.trim();
  if (!n) return 'empty';
  if (DEFAULT_CATEGORIES.some((c) => c.name === n) || mine.some((c) => c.id !== selfId && c.name === n)) return 'duplicate';
  return null;
}

/** 이 카테고리를 쓰는 거래 · 반복 결제 수. 삭제 가능 여부(M9/M10)의 기준. */
async function usage(id: string): Promise<number> {
  const [t, r] = await Promise.all([
    db.transactions.where('categoryId').equals(id).count(),
    db.recurringRules.filter((x) => x.categoryId === id).count(),
  ]);
  return t + r;
}

export const categoriesRepo = {
  usageCount: usage,

  async add(name: string): Promise<CategoryRecord> {
    await applyFault('categories.write');
    return db.transaction('rw', db.categories, async () => {
      const err = validateCategoryName(name, await db.categories.toArray());
      if (err) throw new Error(err);
      const row = { id: newId(), name: name.trim(), createdAt: new Date().toISOString() };
      await db.categories.add(row);
      return row;
    });
  },

  /** 거래는 categoryId 로 참조하므로 이름만 바꾸면 과거 거래의 표시 이름도 함께 바뀐다. */
  async rename(id: string, name: string): Promise<void> {
    await applyFault('categories.write');
    await db.transaction('rw', db.categories, async () => {
      const err = validateCategoryName(name, await db.categories.toArray(), id);
      if (err) throw new Error(err);
      await db.categories.update(id, { name: name.trim() });
    });
  },

  /** 사용 중이면 지우지 않고 'in-use'. 자동 재분류는 하지 않는다. */
  async remove(id: string): Promise<'ok' | 'in-use'> {
    await applyFault('categories.write');
    return db.transaction('rw', db.categories, db.transactions, db.recurringRules, async () => {
      if ((await usage(id)) > 0) return 'in-use';
      await db.categories.delete(id);
      return 'ok';
    });
  },
};
