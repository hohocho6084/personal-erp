import { addWidget, placeAt, type DesktopItem, type MobileItem } from './dashboardLayout';
import {
  DEFAULT_DESKTOP_ITEMS,
  SIZE_NAME,
  WIDGET_IDS,
  WIDGETS,
  footprintOf,
  type DesktopSize,
  type WidgetGroup,
  type WidgetId,
} from './widgetRegistry';

// 위젯 추가 Drawer 순수 로직 (DEV-1-3 · 1-3-1 · 1-3-2). Registry 가 유일한 근거다.

/** 카테고리 순서 = 사이드바 모듈 순 (일정 · 메일 · 가계부 · 생산성) */
export const DRAWER_GROUPS: readonly WidgetGroup[] = ['일정', '메일', '가계부', '생산성'];

export interface DrawerSection {
  group: WidgetGroup;
  ids: WidgetId[];
}

/** 이름 부분 일치(대소문자·앞뒤 공백 무시). 일치하는 위젯이 없는 카테고리는 빠진다. */
export function drawerSections(query: string): DrawerSection[] {
  const q = query.trim().toLowerCase();
  return DRAWER_GROUPS.map((group) => ({
    group,
    ids: WIDGET_IDS.filter((id) => WIDGETS[id].group === group && (q === '' || WIDGETS[id].name.toLowerCase().includes(q))),
  })).filter((s) => s.ids.length > 0);
}

export const desktopSizesOf = (id: WidgetId): DesktopSize[] => Object.keys(WIDGETS[id].sizes) as DesktopSize[];

/** 예: "Medium · Large · Wide" */
export const sizesLabel = (id: WidgetId): string => desktopSizesOf(id).map((s) => SIZE_NAME[s]).join(' · ');

export const footprintLabel = (id: WidgetId, size: DesktopSize): string => {
  const fp = footprintOf(id, size)!;
  return `${fp.w}칸 × ${fp.h}행`;
};

/** Default 배치에 없는 위젯 = "기본 배치 제외" 표기 대상 (월간 캘린더 · 예산 현황) */
export const isExcludedFromDefault = (id: WidgetId): boolean => !DEFAULT_DESKTOP_ITEMS.some((i) => i.id === id);

/** Preview 첫 탭: Medium 이 있으면 Medium, 없으면 첫 지원 Size */
export function initialPreviewSize(id: WidgetId): DesktopSize {
  const sizes = desktopSizesOf(id);
  return sizes.includes('M') ? 'M' : sizes[0];
}

/** Drag Add: 놓은 칸에 즉시 생성(점유 시 Reflow). 이미 있거나 지원하지 않는 Size 면 변경 없음 */
export function addAtCell(layout: readonly DesktopItem[], id: WidgetId, size: DesktopSize, x: number, y: number): DesktopItem[] {
  if (layout.some((i) => i.id === id) || !footprintOf(id, size)) return layout.map((i) => ({ ...i }));
  return placeAt(layout, id, size, x, y);
}

/** Click Add (Desktop): 첫 유효 슬롯, 없으면 마지막 행 아래 */
export const addFirstFit = addWidget;

/** Mobile Click Add: 맨 아래에 Standard (TD-A24). 이미 있으면 변경 없음 */
export function addMobileBottom(list: readonly MobileItem[], id: WidgetId): MobileItem[] {
  if (list.some((i) => i.id === id)) return list.map((i) => ({ ...i }));
  return [...list.map((i) => ({ ...i })), { id, size: 'standard' }];
}
