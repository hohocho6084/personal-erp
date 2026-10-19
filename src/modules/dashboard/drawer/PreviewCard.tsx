import { useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { GRID_COLS, SIZE_NAME, WIDGETS, footprintOf, type DesktopSize, type WidgetId } from '../../../domain/widgetRegistry';
import { footprintLabel } from '../../../domain/widgetDrawer';
import { measure } from '../edit/DesktopEditGrid';
import { WidgetBody } from '../WidgetBody';
import { useDrawerStore } from './drawerStore';
import { addDesktopAt } from './addActions';

/** 대시보드 Grid 의 실제 1칸 크기. Grid 가 아직 없으면(빈 대시보드) 페이지 폭으로 계산 */
export function cellMetrics(): { colW: number; rowH: number; gap: number } {
  const grid = document.querySelector<HTMLElement>('[data-testid="widget-grid"][data-mode="desktop"]');
  if (grid) {
    const m = measure(grid);
    return { colW: m.colW, rowH: m.rowH, gap: m.gap };
  }
  const page = document.querySelector<HTMLElement>('[data-testid="dashboard-page"]');
  const gap = 16;
  const w = page?.getBoundingClientRect().width ?? 960;
  return { colW: Math.max(120, (w - gap * (GRID_COLS - 1)) / GRID_COLS), rowH: 112, gap };
}

/** Pointer 아래 Grid 칸. Grid 밖이거나 Drawer 위면 null (놓아도 추가되지 않음) */
function cellAt(clientX: number, clientY: number): { x: number; y: number } | null {
  const drawer = document.querySelector('[data-testid="widget-drawer"]')?.closest('aside');
  if (drawer && clientX >= drawer.getBoundingClientRect().left) return null;
  const grid = document.querySelector<HTMLElement>('[data-testid="widget-grid"][data-mode="desktop"]');
  if (!grid) return null;
  const m = measure(grid);
  const r = grid.getBoundingClientRect();
  if (clientX < r.left || clientX > r.right || clientY < r.top - 8 || clientY > r.bottom + m.rowH * 2) return null;
  return {
    x: Math.max(0, Math.floor((clientX - m.left) / (m.colW + m.gap))),
    y: Math.max(0, Math.floor((clientY - m.top) / (m.rowH + m.gap))),
  };
}

interface Props {
  id: WidgetId;
  size: DesktopSize;
  /** 이미 추가된 위젯 = Preview 만 */
  added: boolean;
  onClickAdd(size: DesktopSize): void;
  onDragged(): void;
  cardRef?: (el: HTMLDivElement | null) => void;
}

/** 실제 위젯 UI 를 대시보드에 올라갈 크기로 보여 주는 Preview Card. 끌면 Drag Add, 클릭 · Enter · Space 는 Click Add */
export function PreviewCard({ id, size, added, onClickAdd, onDragged, cardRef }: Props) {
  const fp = footprintOf(id, size)!;
  const { colW, rowH, gap } = cellMetrics();
  const width = colW * fp.w + gap * (fp.w - 1);
  const height = rowH * fp.h + gap * (fp.h - 1);
  const suppress = useRef(false);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const setAddDrag = useDrawerStore((s) => s.setAddDrag);
  const name = WIDGETS[id].name;

  const onPointerDown = (e: React.PointerEvent) => {
    if (added || e.button !== 0) return;
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    let dragging = false;
    const cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', key, true);
    };
    const end = () => {
      cleanup();
      setGhost(null);
      setAddDrag(null);
    };
    const move = (ev: PointerEvent) => {
      if (!dragging) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
        dragging = true;
        suppress.current = true;
      }
      setGhost({ x: ev.clientX, y: ev.clientY });
      const c = cellAt(ev.clientX, ev.clientY);
      setAddDrag({ id, size, x: c?.x ?? null, y: c?.y ?? null });
    };
    const up = (ev: PointerEvent) => {
      const c = dragging ? cellAt(ev.clientX, ev.clientY) : null;
      end();
      if (dragging) {
        if (c && addDesktopAt(id, size, c.x, c.y)) onDragged();
        else suppress.current = false;
      }
    };
    const cancel = () => {
      end();
      suppress.current = false;
    };
    const key = (ev: globalThis.KeyboardEvent) => {
      if (ev.key === 'Escape' && dragging) {
        ev.stopPropagation();
        cancel();
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', key, true);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (added) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClickAdd(size);
    }
  };

  return (
    <>
      <div
        ref={cardRef}
        role="button"
        tabIndex={added ? -1 : 0}
        aria-disabled={added || undefined}
        aria-label={added ? `${name} ${SIZE_NAME[size]} 미리보기, 이미 추가된 위젯` : `${name} ${SIZE_NAME[size]} 크기로 추가`}
        data-testid="preview-card"
        data-preview-id={id}
        data-preview-size={size}
        data-added={added || undefined}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        onClick={() => {
          if (suppress.current) {
            suppress.current = false;
            return;
          }
          if (!added) onClickAdd(size);
        }}
        style={{ width, height, touchAction: 'none' }}
        className={`relative shrink-0 select-none overflow-hidden rounded-card border border-border ${added ? 'cursor-default' : 'cursor-grab hover:ring-2 hover:ring-ink/40 focus-visible:ring-2 focus-visible:ring-ink'}`}
      >
        <div inert className="h-full w-full">
          <WidgetBody id={id} variant={size} />
        </div>
      </div>
      {ghost &&
        createPortal(
          <div
            data-testid="add-ghost"
            aria-hidden="true"
            className="pointer-events-none fixed z-[60] rounded-control bg-ink px-2 py-1 text-xs text-canvas shadow-lg"
            style={{ left: ghost.x + 12, top: ghost.y + 12 }}
          >
            {name} · {footprintLabel(id, size)}
          </div>,
          document.body,
        )}
    </>
  );
}
