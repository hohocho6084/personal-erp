import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useRef, useState, type ButtonHTMLAttributes } from 'react';
import { previewDrop, previewResize, resolveDesktop, snapSize, type DesktopItem } from '../../../domain/dashboardLayout';
import { GRID_COLS, SIZE_NAME, WIDGETS, footprintOf, type DesktopSize, type WidgetId } from '../../../domain/widgetRegistry';
import { useDashboardLayout } from '../../../platform/storage/dashboardLayoutStore';
import { useDrawerStore } from '../drawer/drawerStore';
import { AddDropPlaceholder, useAddDragPreview } from '../drawer/useAddDragPreview';
import { WidgetBody } from '../WidgetBody';
import { EditChromeContext } from './EditChrome';
import { EditHeader } from './EditHeader';
import { dropDesktop, moveDesktop, removeDesktopWidget, resizeDesktop } from './layoutActions';
import type { MenuEntry } from './WidgetMenu';

interface Metrics {
  left: number;
  top: number;
  colW: number;
  rowH: number;
  gap: number;
}

export function measure(grid: HTMLElement): Metrics {
  const r = grid.getBoundingClientRect();
  const cs = getComputedStyle(grid);
  const gap = parseFloat(cs.columnGap) || 0;
  const rowH = parseFloat(cs.gridAutoRows) || 112;
  return { left: r.left, top: r.top, colW: (r.width - gap * (GRID_COLS - 1)) / GRID_COLS, rowH, gap };
}

const sizeText = (id: WidgetId, size: DesktopSize) => {
  const fp = footprintOf(id, size)!;
  return `${SIZE_NAME[size]} · ${fp.w}×${fp.h}`;
};

function menuEntries(item: DesktopItem): MenuEntry[] {
  const sizes = Object.keys(WIDGETS[item.id].sizes) as DesktopSize[];
  const out: MenuEntry[] = [];
  if (sizes.length > 1) {
    out.push({ key: 'sizes-h', note: '크기 변경' });
    for (const s of sizes)
      out.push({ key: `size-${s}`, label: sizeText(item.id, s), current: s === item.size, onSelect: () => resizeDesktop(item.id, s) });
    out.push({ key: 'sep1', separator: true });
  }
  out.push(
    { key: 'left', label: '왼쪽으로 이동', onSelect: () => moveDesktop(item.id, -1, 0), disabled: item.x === 0 },
    { key: 'right', label: '오른쪽으로 이동', onSelect: () => moveDesktop(item.id, 1, 0), disabled: item.x + footprintOf(item.id, item.size)!.w >= GRID_COLS },
    { key: 'up', label: '위로 이동', onSelect: () => moveDesktop(item.id, 0, -1), disabled: item.y === 0 },
    { key: 'down', label: '아래로 이동', onSelect: () => moveDesktop(item.id, 0, 1) },
    { key: 'sep2', separator: true },
    { key: 'remove', label: '대시보드에서 제거', onSelect: () => removeDesktopWidget(item.id) },
    { key: 'remove-note', note: '데이터는 지워지지 않고 목록에서 다시 추가할 수 있습니다' },
  );
  return out;
}

function EditItem({
  item,
  placeholder,
  highlight,
  onResizeStart,
}: {
  item: DesktopItem;
  highlight: boolean;
  placeholder: boolean;
  onResizeStart: (e: React.PointerEvent, id: WidgetId) => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef } = useDraggable({ id: item.id });
  const fp = footprintOf(item.id, item.size)!;
  const chrome = {
    header: (title: React.ReactNode) => (
      <EditHeader
        widgetName={WIDGETS[item.id].name}
        title={title}
        sizeText={sizeText(item.id, item.size)}
        bindHandle={setActivatorNodeRef}
        handleAttrs={{ ...attributes, ...listeners } as ButtonHTMLAttributes<HTMLButtonElement>}
        entries={menuEntries(item)}
      />
    ),
  };
  return (
    <div
      ref={setNodeRef}
      data-widget-slot={item.id}
      data-placeholder={placeholder ? 'true' : undefined}
      data-highlight={highlight ? 'true' : undefined}
      className={highlight ? 'relative rounded-card ring-2 ring-primary ring-offset-2 transition-shadow' : 'relative'}
      style={{ gridColumn: `${item.x + 1} / span ${fp.w}`, gridRow: `${item.y + 1} / span ${fp.h}`, minHeight: 0 }}
    >
      <div className={placeholder ? 'invisible h-full' : 'h-full'}>
        <EditChromeContext.Provider value={chrome}>
          <WidgetBody id={item.id} variant={item.size} />
        </EditChromeContext.Provider>
      </div>
      {placeholder && <div data-testid="drop-placeholder" className="absolute inset-0 rounded-card border-2 border-dashed border-ink/50 bg-surface-1/60" />}
      {!placeholder && (
        <button
          type="button"
          aria-label={`${WIDGETS[item.id].name} 위젯 크기 조절 핸들`}
          data-testid="resize-handle"
          tabIndex={-1}
          onPointerDown={(e) => onResizeStart(e, item.id)}
          style={{ touchAction: 'none' }}
          className="absolute bottom-0 right-0 inline-flex size-6 cursor-nwse-resize items-center justify-center text-ink/70 hover:text-ink"
        >
          ◢
        </button>
      )}
    </div>
  );
}

interface ResizeState {
  id: WidgetId;
  size: DesktopSize;
  raw: { w: number; h: number };
}

/** 1-2-1~1-2-3: 편집 중 Desktop Grid. 드래그는 ≡ 핸들에서만, 리사이즈는 ◢ 에서만. */
export function DesktopEditGrid() {
  const stored = useDashboardLayout((s) => s.stored);
  const layout = resolveDesktop(stored);
  const gridRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{ id: WidgetId; x: number; y: number } | null>(null);
  const [resizing, setResizing] = useState<ResizeState | null>(null);
  const lastCell = useRef<{ x: number; y: number } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      // 방향키 1회 = 1칸
      coordinateGetter: (event, { currentCoordinates }) => {
        if (!gridRef.current) return undefined;
        const m = measure(gridRef.current);
        const dx = m.colW + m.gap;
        const dy = m.rowH + m.gap;
        const { x, y } = currentCoordinates;
        switch (event.code) {
          case 'ArrowRight':
            return { x: x + dx, y };
          case 'ArrowLeft':
            return { x: x - dx, y };
          case 'ArrowDown':
            return { x, y: y + dy };
          case 'ArrowUp':
            return { x, y: y - dy };
        }
        return undefined;
      },
    }),
  );

  const cellOf = (e: DragMoveEvent | DragEndEvent) => {
    const t = e.active.rect.current.translated;
    if (!t || !gridRef.current) return lastCell.current ?? { x: 0, y: 0 };
    const m = measure(gridRef.current);
    const cell = {
      x: Math.round((t.left - m.left) / (m.colW + m.gap)),
      y: Math.max(0, Math.round((t.top - m.top) / (m.rowH + m.gap))),
    };
    lastCell.current = cell;
    return cell;
  };

  const onDragStart = (e: DragStartEvent) => {
    const it = layout.find((i) => i.id === e.active.id);
    if (it) setDrag({ id: it.id, x: it.x, y: it.y });
    lastCell.current = null;
  };
  const onDragMove = (e: DragMoveEvent) => {
    const c = cellOf(e);
    setDrag((d) => (d ? { ...d, ...c } : d));
  };
  const onDragEnd = (e: DragEndEvent) => {
    const c = cellOf(e);
    const id = e.active.id as WidgetId;
    setDrag(null);
    dropDesktop(id, c.x, c.y);
  };

  // ◢ 리사이즈: 포인터 위치를 지원 Size 로 Snap
  const startResize = (e: React.PointerEvent, id: WidgetId) => {
    e.preventDefault();
    e.stopPropagation();
    const grid = gridRef.current;
    const me = layout.find((i) => i.id === id);
    if (!grid || !me) return;
    const m = measure(grid);
    const originLeft = m.left + me.x * (m.colW + m.gap);
    const originTop = m.top + me.y * (m.rowH + m.gap);
    let current: ResizeState | null = null;
    const calc = (ev: PointerEvent) => {
      const w = Math.max(1, Math.min(GRID_COLS - me.x, Math.round((ev.clientX - originLeft + m.gap) / (m.colW + m.gap))));
      const h = Math.max(1, Math.round((ev.clientY - originTop + m.gap) / (m.rowH + m.gap)));
      current = { id, size: snapSize(id, w, h), raw: { w, h } };
      setResizing(current);
    };
    const done = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', calc);
      window.removeEventListener('pointerup', done);
      window.removeEventListener('pointercancel', cancel);
      calc(ev);
      const r = current;
      setResizing(null);
      if (r) resizeDesktop(r.id, r.size);
    };
    const cancel = () => {
      window.removeEventListener('pointermove', calc);
      window.removeEventListener('pointerup', done);
      window.removeEventListener('pointercancel', cancel);
      setResizing(null);
    };
    window.addEventListener('pointermove', calc);
    window.addEventListener('pointerup', done);
    window.addEventListener('pointercancel', cancel);
  };

  const addPreview = useAddDragPreview(layout);
  const highlight = useDrawerStore((s) => s.highlight);
  let display = addPreview.display;
  let ghost: { x: number; y: number; w: number; h: number; label: string; raw: { w: number; h: number } } | null = null;
  if (drag) {
    const it = layout.find((i) => i.id === drag.id)!;
    display = previewDrop(layout, drag.id, it.size, drag.x, drag.y).layout;
  } else if (resizing) {
    const p = previewResize(layout, resizing.id, resizing.size);
    display = p.layout;
    ghost = { ...p.placeholder, label: sizeText(resizing.id, resizing.size), raw: resizing.raw };
  }

  const activeItem = drag ? layout.find((i) => i.id === drag.id) : undefined;
  const overlayChrome = activeItem && {
    header: (title: React.ReactNode) => (
      <EditHeader widgetName={WIDGETS[activeItem.id].name} title={title} sizeText={sizeText(activeItem.id, activeItem.size)} entries={[]} />
    ),
  };

  return (
    <DndContext
      sensors={sensors}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDrag(null)}
      accessibility={{
        screenReaderInstructions: { draggable: '스페이스 키로 위젯을 집고, 방향키로 한 칸씩 옮긴 뒤 스페이스 키로 놓습니다. ESC 로 취소합니다.' },
        announcements: {
          onDragStart: ({ active }) => `${WIDGETS[active.id as WidgetId].name} 위젯을 집었습니다.`,
          onDragOver: () => undefined,
          onDragEnd: () => undefined,
          onDragCancel: ({ active }) => `${WIDGETS[active.id as WidgetId].name} 위젯 이동을 취소했습니다.`,
        },
      }}
    >
      <div
        ref={gridRef}
        data-testid="widget-grid"
        data-mode="desktop"
        data-editing="true"
        className="relative grid"
        style={{
          gridTemplateColumns: 'repeat(var(--grid-cols), minmax(0, 1fr))',
          gridAutoRows: 'var(--grid-row)',
          gap: 'var(--grid-gap)',
          minHeight: layout.length === 0 ? 'calc(var(--grid-row) * 3)' : undefined,
        }}
      >
        {display.map((i) => (
          <EditItem key={i.id} item={i} placeholder={drag?.id === i.id} highlight={highlight === i.id} onResizeStart={startResize} />
        ))}
        {addPreview.placeholder && <AddDropPlaceholder rect={addPreview.placeholder} />}
        {ghost && (
          <>
            {(ghost.raw.w !== ghost.w || ghost.raw.h !== ghost.h) && (
              <div
                data-testid="resize-unsupported"
                aria-hidden="true"
                className="pointer-events-none z-10 rounded-card border border-dotted border-ink/30 opacity-40"
                style={{
                  gridColumn: `${ghost.x + 1} / span ${Math.max(1, Math.min(GRID_COLS - ghost.x, ghost.raw.w))}`,
                  gridRow: `${ghost.y + 1} / span ${ghost.raw.h}`,
                }}
              />
            )}
            <div
              data-testid="resize-outline"
              aria-hidden="true"
              className="pointer-events-none z-10 flex items-end justify-end rounded-card border-[3px] border-dashed border-ink p-2"
              style={{ gridColumn: `${ghost.x + 1} / span ${ghost.w}`, gridRow: `${ghost.y + 1} / span ${ghost.h}` }}
            >
              <span className="rounded-control bg-ink px-2 py-0.5 font-mono text-xs text-paper">{ghost.label}</span>
            </div>
          </>
        )}
      </div>
      <DragOverlay>
        {activeItem && overlayChrome ? (
          <div data-testid="drag-overlay" className="h-full rotate-1 rounded-card shadow-2xl">
            <EditChromeContext.Provider value={overlayChrome}>
              <WidgetBody id={activeItem.id} variant={activeItem.size} />
            </EditChromeContext.Provider>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
