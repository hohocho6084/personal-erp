import { describe, expect, it } from 'vitest';
import { categoryName, categoryOptions, DEFAULT_CATEGORIES, methodFieldLabel, methodOptions } from '../../src/domain/categories';

describe('categories', () => {
  it('기본 13개 + 내 카테고리 가나다순 (AC08)', () => {
    expect(DEFAULT_CATEGORIES).toHaveLength(13);
    expect(new Set(DEFAULT_CATEGORIES.map((c) => c.id)).size).toBe(13);
    const opts = categoryOptions([
      { id: 'b', name: '카페', createdAt: '' },
      { id: 'a', name: '데이트', createdAt: '' },
    ]);
    expect(opts.slice(13).map((c) => c.name)).toEqual(['데이트', '카페']);
    expect(categoryName(opts, 'cat_food')).toBe('식비');
    expect(categoryName(opts, 'a')).toBe('데이트');
    expect(categoryName(opts, 'gone')).toBe('기타');
  });

  it('유형별 방식 Option Domain / Label', () => {
    expect(methodOptions('income')).toEqual(['transfer', 'cash', 'etc']);
    expect(methodOptions('expense')).toHaveLength(5);
    expect(methodFieldLabel('all')).toBe('결제/입금 방식');
    expect(methodFieldLabel('expense')).toBe('결제수단');
    expect(methodFieldLabel('income')).toBe('입금 방식');
  });
});
