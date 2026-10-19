// Widget Registry (TD §9.1 · POL2 C §2). Drawer · Size Preview · ⋯ 메뉴 · Resize · 렌더링이 모두 이 한 곳을 읽는다.
export type WidgetId =
  | 'timeline'
  | 'monthCalendar'
  | 'recentMail'
  | 'categorySpending'
  | 'upcomingPayments'
  | 'budgetStatus'
  | 'memo';

export type DesktopSize = 'S' | 'M' | 'L' | 'W';
export type MobileSize = 'compact' | 'standard';
export type WidgetGroup = '일정' | '메일' | '가계부' | '생산성';

export interface Footprint {
  w: number;
  h: number;
}

export interface WidgetConfig {
  id: WidgetId;
  name: string;
  group: WidgetGroup;
  /** Desktop 지원 Size -> Footprint(열×행). 모든 Size 최소 2행 */
  sizes: Partial<Record<DesktopSize, Footprint>>;
}

export const GRID_COLS = 4;

export const WIDGETS: Record<WidgetId, WidgetConfig> = {
  timeline: { id: 'timeline', name: '오늘 타임라인', group: '일정', sizes: { M: { w: 2, h: 2 }, L: { w: 3, h: 3 }, W: { w: 4, h: 3 } } },
  monthCalendar: { id: 'monthCalendar', name: '월간 캘린더', group: '일정', sizes: { M: { w: 2, h: 2 }, L: { w: 4, h: 3 } } },
  recentMail: { id: 'recentMail', name: '최근 메일', group: '메일', sizes: { S: { w: 1, h: 2 }, M: { w: 2, h: 2 }, L: { w: 3, h: 2 } } },
  categorySpending: { id: 'categorySpending', name: '카테고리별 지출', group: '가계부', sizes: { S: { w: 1, h: 2 }, M: { w: 2, h: 2 }, L: { w: 3, h: 2 } } },
  upcomingPayments: { id: 'upcomingPayments', name: '다가오는 결제', group: '가계부', sizes: { S: { w: 1, h: 2 }, M: { w: 2, h: 2 }, L: { w: 3, h: 2 } } },
  budgetStatus: { id: 'budgetStatus', name: '예산 현황', group: '가계부', sizes: { S: { w: 1, h: 2 }, M: { w: 2, h: 2 } } },
  memo: { id: 'memo', name: '메모', group: '생산성', sizes: { M: { w: 2, h: 2 }, W: { w: 4, h: 2 } } },
};

export const WIDGET_IDS = Object.keys(WIDGETS) as WidgetId[];

export const SIZE_NAME: Record<DesktopSize, string> = { S: 'Small', M: 'Medium', L: 'Large', W: 'Wide' };

export function isWidgetId(v: unknown): v is WidgetId {
  return typeof v === 'string' && v in WIDGETS;
}

export function footprintOf(id: WidgetId, size: DesktopSize): Footprint | null {
  return WIDGETS[id].sizes[size] ?? null;
}

export function supportsSize(id: WidgetId, size: unknown): size is DesktopSize {
  return typeof size === 'string' && !!WIDGETS[id].sizes[size as DesktopSize];
}

export interface DefaultItem {
  id: WidgetId;
  size: DesktopSize;
  x: number;
  y: number;
}

/** Default Layout (POL2 C §1). 월간 캘린더 · 예산 현황 · 오늘 할 일은 없다. */
export const DEFAULT_DESKTOP_ITEMS: readonly DefaultItem[] = [
  { id: 'timeline', size: 'M', x: 0, y: 0 },
  { id: 'recentMail', size: 'M', x: 2, y: 0 },
  { id: 'categorySpending', size: 'L', x: 0, y: 2 },
  { id: 'upcomingPayments', size: 'S', x: 3, y: 2 },
  { id: 'memo', size: 'W', x: 0, y: 4 },
];

/** 모바일 최초 생성 시 기본 크기 (TD-A05 · TD-A24) */
export const MOBILE_DEFAULT_SIZE: Record<WidgetId, MobileSize> = {
  timeline: 'standard',
  recentMail: 'standard',
  categorySpending: 'compact',
  upcomingPayments: 'compact',
  memo: 'standard',
  monthCalendar: 'standard',
  budgetStatus: 'standard',
};

/** DEV-1-1 시점에 실제 본문이 없는 위젯(WidgetPlaceholder). DEV-1-1-W에서 제거한다. */
export const PLACEHOLDER_WIDGETS: readonly WidgetId[] = ['categorySpending', 'upcomingPayments', 'budgetStatus', 'memo'];
