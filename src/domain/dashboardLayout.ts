import {
  DEFAULT_DESKTOP_ITEMS,
  GRID_COLS,
  MOBILE_DEFAULT_SIZE,
  footprintOf,
  isWidgetId,
  supportsSize,
  type DesktopSize,
  type MobileSize,
  type WidgetId,
} from './widgetRegistry';

// Layout State (TD §9.2). 렌더링 · 검증 · Default 만 다룬다(편집 Engine 은 DEV-1-2).
export const LAYOUT_SCHEMA_VERSION = 1;

export interface DesktopItem {
  id: WidgetId;
  size: DesktopSize;
  x: number;
  y: number;
}
export interface MobileItem {
  id: WidgetId;
  size: MobileSize;
}
export interface StoredLayout {
  schemaVersion: 1;
  /** null = Default Layout */
  desktop: { items: DesktopItem[] } | null;
  /** null = 아직 생성 안 됨 */
  mobile: { items: MobileItem[] } | null;
}

export const EMPTY_STORED: StoredLayout = { schemaVersion: 1, desktop: null, mobile: null };

export function defaultDesktopItems(): DesktopItem[] {
  return DEFAULT_DESKTOP_ITEMS.map((i) => ({ ...i }));
}

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);

/** 버전 · ID · Size · 격자 · 겹침 · 중복 검증. 하나라도 어긋나면 null(= Default 로 복구). */
export function parseDesktop(raw: unknown): { items: DesktopItem[] } | null {
  const items = (raw as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) return null;
  const out: DesktopItem[] = [];
  const seen = new Set<string>();
  const cells = new Set<string>();
  for (const it of items) {
    const { id, size, x, y } = (it ?? {}) as Record<string, unknown>;
    if (!isWidgetId(id) || !supportsSize(id, size) || !isInt(x) || !isInt(y)) return null;
    if (seen.has(id)) return null;
    seen.add(id);
    const fp = footprintOf(id, size)!;
    if (x < 0 || y < 0 || x + fp.w > GRID_COLS) return null;
    for (let cx = x; cx < x + fp.w; cx++)
      for (let cy = y; cy < y + fp.h; cy++) {
        const k = `${cx},${cy}`;
        if (cells.has(k)) return null;
        cells.add(k);
      }
    out.push({ id, size, x, y });
  }
  return { items: out };
}

export function parseMobile(raw: unknown): { items: MobileItem[] } | null {
  const items = (raw as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) return null;
  const out: MobileItem[] = [];
  const seen = new Set<string>();
  for (const it of items) {
    const { id, size } = (it ?? {}) as Record<string, unknown>;
    if (!isWidgetId(id) || (size !== 'compact' && size !== 'standard') || seen.has(id)) return null;
    seen.add(id);
    out.push({ id, size });
  }
  return { items: out };
}

/** localStorage 원문 -> StoredLayout. 버전 불일치 · 손상 = 둘 다 Default/미생성 */
export function parseStoredLayout(raw: string | null): StoredLayout {
  if (!raw) return EMPTY_STORED;
  try {
    const v = JSON.parse(raw) as Partial<StoredLayout> | null;
    if (!v || v.schemaVersion !== LAYOUT_SCHEMA_VERSION) return EMPTY_STORED;
    return { schemaVersion: 1, desktop: parseDesktop(v.desktop), mobile: parseMobile(v.mobile) };
  } catch {
    return EMPTY_STORED;
  }
}

/** 렌더용 Desktop Layout (null 이면 Default) */
export function resolveDesktop(stored: StoredLayout): DesktopItem[] {
  return stored.desktop ? stored.desktop.items : defaultDesktopItems();
}

/** 모바일 Layout 최초 생성: Desktop 순서(행 -> 열)를 복사하고 크기는 TD-A05 (TD-A24) */
export function mobileFromDesktop(items: DesktopItem[]): MobileItem[] {
  return [...items]
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map((i) => ({ id: i.id, size: MOBILE_DEFAULT_SIZE[i.id] }));
}
