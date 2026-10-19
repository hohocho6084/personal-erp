import { describe, expect, it } from 'vitest';
import { defaultDesktopItems, firstFit, isValidDesktop, type DesktopItem } from '../../src/domain/dashboardLayout';
import { WIDGET_IDS } from '../../src/domain/widgetRegistry';
import {
  addAtCell,
  addFirstFit,
  addMobileBottom,
  drawerSections,
  footprintLabel,
  initialPreviewSize,
  isExcludedFromDefault,
  sizesLabel,
} from '../../src/domain/widgetDrawer';

describe('Widget Drawer · 목록', () => {
  it('카테고리 순서 = 일정 · 메일 · 가계부 · 생산성, 7개 위젯 모두 노출', () => {
    const s = drawerSections('');
    expect(s.map((x) => x.group)).toEqual(['일정', '메일', '가계부', '생산성']);
    expect(s.flatMap((x) => x.ids)).toEqual(['timeline', 'monthCalendar', 'recentMail', 'categorySpending', 'upcomingPayments', 'budgetStatus', 'memo']);
    expect(s.flatMap((x) => x.ids).sort()).toEqual([...WIDGET_IDS].sort());
  });
  it('이름 부분 일치 검색 · 결과 없음', () => {
    expect(drawerSections('캘린더').flatMap((x) => x.ids)).toEqual(['monthCalendar']);
    expect(drawerSections(' 지출 ').flatMap((x) => x.ids)).toEqual(['categorySpending']);
    expect(drawerSections('zzz')).toEqual([]);
  });
  it('지원 Size 문구 · Footprint 표기 · 기본 배치 제외', () => {
    expect(sizesLabel('timeline')).toBe('Medium · Large · Wide');
    expect(footprintLabel('monthCalendar', 'L')).toBe('4칸 × 3행');
    expect(isExcludedFromDefault('monthCalendar')).toBe(true);
    expect(isExcludedFromDefault('budgetStatus')).toBe(true);
    expect(isExcludedFromDefault('memo')).toBe(false);
    expect(initialPreviewSize('budgetStatus')).toBe('M');
    expect(initialPreviewSize('recentMail')).toBe('M');
  });
});

describe('Widget Drawer · 추가', () => {
  it('Drag Add: 놓은 칸에 생성 · 겹침 없음', () => {
    const r = addAtCell(defaultDesktopItems(), 'monthCalendar', 'L', 0, 0);
    expect(r.find((i) => i.id === 'monthCalendar')).toMatchObject({ x: 0, y: 0, size: 'L' });
    expect(isValidDesktop(r)).toBe(true);
    expect(r).toHaveLength(6);
  });
  it('Drag Add: 이미 있는 위젯은 변경 없음', () => {
    expect(addAtCell(defaultDesktopItems(), 'memo', 'M', 0, 0)).toEqual(defaultDesktopItems());
  });
  it('Click Add: 첫 유효 슬롯 / 가득 차면 마지막 행 아래', () => {
    const r = addFirstFit(defaultDesktopItems(), 'budgetStatus', 'S');
    expect(isValidDesktop(r.layout)).toBe(true);
    expect(r.highlightId).toBe('budgetStatus');
    const full: DesktopItem[] = [
      { id: 'timeline', size: 'W', x: 0, y: 0 },
      { id: 'monthCalendar', size: 'L', x: 0, y: 3 },
      { id: 'memo', size: 'W', x: 0, y: 6 },
    ];
    expect(firstFit(full, { w: 1, h: 2 })).toEqual({ x: 0, y: 8 });
    const r2 = addFirstFit(full, 'recentMail', 'S');
    expect(r2.layout.find((i) => i.id === 'recentMail')).toMatchObject({ x: 0, y: 8 });
    expect(isValidDesktop(r2.layout)).toBe(true);
  });
  it('Click Add: 4칸 경계(월간 캘린더 L)도 유효', () => {
    const r = addFirstFit(defaultDesktopItems(), 'monthCalendar', 'L');
    expect(r.layout.find((i) => i.id === 'monthCalendar')!.x).toBe(0);
    expect(isValidDesktop(r.layout)).toBe(true);
  });
  it('Mobile: 맨 아래 Standard · 중복 불가', () => {
    const r = addMobileBottom([{ id: 'memo', size: 'compact' }], 'budgetStatus');
    expect(r).toEqual([{ id: 'memo', size: 'compact' }, { id: 'budgetStatus', size: 'standard' }]);
    expect(addMobileBottom(r, 'memo')).toEqual(r);
  });
});
