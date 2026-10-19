import {
  DEFAULT_DESKTOP_ITEMS,
  GRID_COLS,
  MOBILE_DEFAULT_SIZE,
  footprintOf,
  isWidgetId,
  supportsSize,
  WIDGETS,
  type DesktopSize,
  type MobileSize,
  type WidgetId,
} from './widgetRegistry';

// Layout State (TD §9.2) + Layout Engine (TD §9.3). 모든 함수는 순수 함수이며 입력 Layout 을 변경하지 않는다.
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

// ───────────────────────── Layout Engine (TD §9.3) ─────────────────────────
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
const rectOf = (i: DesktopItem): Rect => ({ x: i.x, y: i.y, ...footprintOf(i.id, i.size)! });
const hit = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const byPos = (a: DesktopItem, b: DesktopItem) => a.y - b.y || a.x - b.x;
const clone = (items: readonly DesktopItem[]): DesktopItem[] => items.map((i) => ({ ...i }));

/** (x,y) 에서 시작해 행 -> 열 순으로 훑어 처음 들어가는 슬롯. limit 이 있으면 그 위치(미포함) 전까지만. */
function findSlot(others: readonly DesktopItem[], w: number, h: number, fromY: number, before?: { x: number; y: number }, onlyX?: number): { x: number; y: number } | null {
  const rects = others.map(rectOf);
  const maxY = before ? before.y : Math.max(fromY, ...rects.map((r) => r.y + r.h)) + 1;
  for (let y = fromY; y <= maxY; y++)
    for (let x = onlyX ?? 0; x + w <= GRID_COLS && (onlyX === undefined || x === onlyX); x++) {
      if (before && (y > before.y || (y === before.y && x >= before.x))) return null;
      if (!rects.some((r) => hit({ x, y, w, h }, r))) return { x, y };
    }
  return null;
}

/**
 * 위쪽 행 -> 왼쪽 칸 순으로, 현재 크기 그대로 들어가는 앞선 슬롯으로 당긴다. 변화가 없을 때까지 반복.
 * pinnedId = 방금 Drop/Resize 한 위젯: 놓은 열(x)은 유지하고 위로만 당긴다(놓은 자리를 차지한다, TD-D 해석).
 */
export function compact(layout: readonly DesktopItem[], pinnedId?: WidgetId): DesktopItem[] {
  const items = clone(layout);
  let moved = true;
  while (moved) {
    moved = false;
    items.sort(byPos);
    for (const it of items) {
      const fp = footprintOf(it.id, it.size)!;
      const slot = findSlot(
        items.filter((o) => o !== it),
        fp.w,
        fp.h,
        0,
        { x: it.x, y: it.y },
        it.id === pinnedId ? it.x : undefined,
      );
      if (slot) {
        it.x = slot.x;
        it.y = slot.y;
        moved = true;
      }
    }
  }
  return items.sort(byPos);
}

/** target 을 이미 items 에 넣어 둔 상태에서, target 과 겹치는 위젯을 밀어낸다(연쇄). 크기는 바꾸지 않는다. */
function settle(items: DesktopItem[], target: DesktopItem): DesktopItem[] {
  const queue: DesktopItem[] = [target];
  let guard = 0;
  while (queue.length && guard++ < 1000) {
    const placed = queue.shift()!;
    const pr = rectOf(placed);
    const over = items.filter((o) => o !== placed && hit(rectOf(o), pr)).sort(byPos);
    for (const o of over) {
      const fp = footprintOf(o.id, o.size)!;
      const rx = pr.x + pr.w;
      const right = { x: rx, y: o.y, w: fp.w, h: fp.h };
      if (rx + fp.w <= GRID_COLS && !items.some((q) => q !== o && hit(right, rectOf(q)))) {
        o.x = rx;
      } else {
        const slot = findSlot(items.filter((q) => q !== o), fp.w, fp.h, pr.y + pr.h)!;
        o.x = slot.x;
        o.y = slot.y;
      }
      if (items.some((q) => q !== o && hit(rectOf(o), rectOf(q)))) queue.push(o);
    }
  }
  return items;
}

const clampX = (x: number, w: number) => Math.max(0, Math.min(GRID_COLS - w, x));

/** 대상 위젯을 (x,y) 에 두고(없으면 추가) 겹친 위젯을 밀어낸 뒤 Compact. 지원하지 않는 Size 면 변경 없이 복사본을 돌려준다. */
export function placeAt(layout: readonly DesktopItem[], id: WidgetId, size: DesktopSize, x: number, y: number): DesktopItem[] {
  const fp = footprintOf(id, size);
  if (!fp) return clone(layout);
  const items = clone(layout.filter((i) => i.id !== id));
  const target: DesktopItem = { id, size, x: clampX(Math.round(x), fp.w), y: Math.max(0, Math.round(y)) };
  items.push(target);
  return compact(settle(items, target), id);
}

/** 지원 Size 일 때만 크기를 바꾸고 주변을 같은 규칙으로 재배치. 다른 위젯 크기는 불변. */
export function resize(layout: readonly DesktopItem[], id: WidgetId, newSize: DesktopSize): DesktopItem[] {
  const cur = layout.find((i) => i.id === id);
  if (!cur || !footprintOf(id, newSize)) return clone(layout);
  return placeAt(layout, id, newSize, cur.x, cur.y);
}

export function removeWidget(layout: readonly DesktopItem[], id: WidgetId): DesktopItem[] {
  return compact(layout.filter((i) => i.id !== id));
}

/** Click Add: 위쪽 행 -> 왼쪽 칸의 첫 유효 슬롯. 없으면 마지막 행 아래(x=0). */
export function firstFit(layout: readonly DesktopItem[], size: { w: number; h: number }): { x: number; y: number } {
  const slot = findSlot(layout, size.w, size.h, 0);
  if (slot) return slot;
  return { x: 0, y: Math.max(0, ...layout.map((i) => rectOf(i).y + rectOf(i).h)) };
}

/** Click Add 결과: 이미 있는 위젯이면 변경 없음. highlightId = 잠시 강조할 위젯 */
export function addWidget(layout: readonly DesktopItem[], id: WidgetId, size: DesktopSize): { layout: DesktopItem[]; highlightId: WidgetId | null } {
  const fp = footprintOf(id, size);
  if (!fp || layout.some((i) => i.id === id)) return { layout: clone(layout), highlightId: null };
  const { x, y } = firstFit(layout, fp);
  return { layout: [...clone(layout), { id, size, x, y }].sort(byPos), highlightId: id };
}

export interface DropPreview {
  layout: DesktopItem[];
  /** 끌고 있는 위젯이 최종 놓일 자리(점선 Placeholder) */
  placeholder: Rect;
}

/** Pointer 이동 중 호출: 원본을 바꾸지 않고 Drop 결과와 Placeholder 를 계산 */
export function previewDrop(layout: readonly DesktopItem[], id: WidgetId, size: DesktopSize, x: number, y: number): DropPreview {
  const next = placeAt(layout, id, size, x, y);
  const me = next.find((i) => i.id === id);
  return { layout: next, placeholder: me ? rectOf(me) : { x: 0, y: 0, w: 0, h: 0 } };
}

export function previewResize(layout: readonly DesktopItem[], id: WidgetId, newSize: DesktopSize): DropPreview {
  const next = resize(layout, id, newSize);
  const me = next.find((i) => i.id === id);
  return { layout: next, placeholder: me ? rectOf(me) : { x: 0, y: 0, w: 0, h: 0 } };
}

/** 원하는 칸 수(w×h)에 가장 가까운 지원 Size. 동률이면 작은 쪽. */
export function snapSize(id: WidgetId, w: number, h: number): DesktopSize {
  const entries = Object.entries(WIDGETS[id].sizes) as [DesktopSize, { w: number; h: number }][];
  let best = entries[0];
  let bestD = Infinity;
  for (const e of entries) {
    const d = Math.abs(e[1].w - w) + Math.abs(e[1].h - h);
    if (d < bestD || (d === bestD && e[1].w * e[1].h < best[1].w * best[1].h)) {
      best = e;
      bestD = d;
    }
  }
  return best[0];
}

/** 접근성 보조 이동(위/아래/왼쪽/오른쪽). 위치가 실제로 바뀌는 가장 가까운 칸까지 시도하고, 없으면 변경 없음. */
export function moveBy(layout: readonly DesktopItem[], id: WidgetId, dx: number, dy: number): DesktopItem[] {
  const cur = layout.find((i) => i.id === id);
  if (!cur) return clone(layout);
  for (let k = 1; k <= 12; k++) {
    const next = placeAt(layout, id, cur.size, cur.x + dx * k, cur.y + dy * k);
    const me = next.find((i) => i.id === id)!;
    if (me.x !== cur.x || me.y !== cur.y) return next;
  }
  return clone(layout);
}

/** 겹침 · 격자 밖 · 지원 외 Size · 중복이 없는 유효 Layout 인가 */
export function isValidDesktop(layout: readonly DesktopItem[]): boolean {
  return parseDesktop({ items: layout }) !== null;
}

// ───────────────────────── Mobile (세로 목록) ─────────────────────────
export type MobileMove = 'up' | 'down' | 'top' | 'bottom';

export function moveMobile(list: readonly MobileItem[], id: WidgetId, move: MobileMove): MobileItem[] {
  const from = list.findIndex((i) => i.id === id);
  if (from < 0) return list.map((i) => ({ ...i }));
  const to = move === 'up' ? from - 1 : move === 'down' ? from + 1 : move === 'top' ? 0 : list.length - 1;
  return reorderMobile(list, from, to);
}

export function reorderMobile(list: readonly MobileItem[], from: number, to: number): MobileItem[] {
  const out = list.map((i) => ({ ...i }));
  if (from < 0 || from >= out.length || to < 0 || to >= out.length) return out;
  const [it] = out.splice(from, 1);
  out.splice(to, 0, it);
  return out;
}

export function resizeMobile(list: readonly MobileItem[], id: WidgetId, size: MobileSize): MobileItem[] {
  return list.map((i) => (i.id === id ? { ...i, size } : { ...i }));
}

export function removeMobile(list: readonly MobileItem[], id: WidgetId): MobileItem[] {
  return list.filter((i) => i.id !== id).map((i) => ({ ...i }));
}
