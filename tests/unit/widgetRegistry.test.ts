import { describe, expect, it } from 'vitest';
import { DEFAULT_DESKTOP_ITEMS, WIDGETS, WIDGET_IDS, footprintOf, supportsSize } from '../../src/domain/widgetRegistry';

describe('widgetRegistry (POL2 C §2 Footprint 표)', () => {
  it('Footprint 표', () => {
    const fp = (id: Parameters<typeof footprintOf>[0], s: Parameters<typeof footprintOf>[1]) => {
      const f = footprintOf(id, s);
      return f && `${f.w}x${f.h}`;
    };
    expect(fp('timeline', 'M')).toBe('2x2');
    expect(fp('timeline', 'L')).toBe('3x3');
    expect(fp('timeline', 'W')).toBe('4x3');
    expect(fp('monthCalendar', 'L')).toBe('4x3');
    expect(fp('recentMail', 'S')).toBe('1x2');
    expect(fp('memo', 'W')).toBe('4x2');
    expect(fp('budgetStatus', 'M')).toBe('2x2');
  });

  it('모든 Size 최소 2행 · 폭 1~4', () => {
    for (const id of WIDGET_IDS)
      for (const f of Object.values(WIDGETS[id].sizes)) {
        expect(f!.h).toBeGreaterThanOrEqual(2);
        expect(f!.w).toBeGreaterThanOrEqual(1);
        expect(f!.w).toBeLessThanOrEqual(4);
      }
  });

  it('미지원 Size 는 거부한다 (월간 캘린더 S/W, 타임라인 S)', () => {
    expect(supportsSize('monthCalendar', 'S')).toBe(false);
    expect(supportsSize('monthCalendar', 'W')).toBe(false);
    expect(supportsSize('timeline', 'S')).toBe(false);
    expect(supportsSize('memo', 'M')).toBe(true);
  });

  it('Default 에 월간 캘린더 · 예산 현황은 없다', () => {
    const ids = DEFAULT_DESKTOP_ITEMS.map((i) => i.id);
    expect(ids).not.toContain('monthCalendar');
    expect(ids).not.toContain('budgetStatus');
    expect(ids).toHaveLength(5);
  });
});
