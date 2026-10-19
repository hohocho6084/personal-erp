import { previewDrop, type DesktopItem } from '../../../domain/dashboardLayout';
import { useDrawerStore } from './drawerStore';

/** Drawer 에서 Preview Card 를 끌고 있을 때: Drop 결과 Layout(점유 시 Reflow)과 놓일 칸(점선) */
export function useAddDragPreview(layout: DesktopItem[]): { display: DesktopItem[]; placeholder: { x: number; y: number; w: number; h: number } | null; active: boolean } {
  const ad = useDrawerStore((s) => s.addDrag);
  if (!ad) return { display: layout, placeholder: null, active: false };
  if (ad.x === null || ad.y === null) return { display: layout, placeholder: null, active: true };
  const p = previewDrop(layout, ad.id, ad.size, ad.x, ad.y);
  return { display: p.layout.filter((i) => i.id !== ad.id), placeholder: p.placeholder, active: true };
}

export function AddDropPlaceholder({ rect }: { rect: { x: number; y: number; w: number; h: number } }) {
  return (
    <div
      data-testid="add-drop-placeholder"
      aria-hidden="true"
      className="pointer-events-none z-10 rounded-card border-2 border-dashed border-ink/60 bg-surface-1/60"
      style={{ gridColumn: `${rect.x + 1} / span ${rect.w}`, gridRow: `${rect.y + 1} / span ${rect.h}` }}
    />
  );
}
