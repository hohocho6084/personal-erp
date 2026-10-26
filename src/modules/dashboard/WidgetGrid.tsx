import { useEffect } from 'react';
import { mobileFromDesktop, resolveDesktop } from '../../domain/dashboardLayout';
import { footprintOf } from '../../domain/widgetRegistry';
import { useBreakpoint } from '../../platform/breakpoint';
import { useDashboardLayout } from '../../platform/storage/dashboardLayoutStore';
import { EmptyState } from '../../ui/StatePrimitives';
import { AddDropPlaceholder, useAddDragPreview } from './drawer/useAddDragPreview';
import { useDrawerStore } from './drawer/drawerStore';
import { DesktopEditGrid } from './edit/DesktopEditGrid';
import { useDashboardUi } from './edit/editStore';
import { MobileEditList } from './edit/MobileEditList';
import { WidgetBody } from './WidgetBody';

function EmptyDashboard() {
  return (
    <div data-testid="widget-empty">
      <EmptyState message="표시할 위젯이 없습니다. [+ 위젯 추가]로 위젯을 추가하세요." />
    </div>
  );
}

export function WidgetGrid() {
  const { presentation } = useBreakpoint();
  const stored = useDashboardLayout((s) => s.stored);
  const ensureMobile = useDashboardLayout((s) => s.ensureMobile);
  const mobile = presentation === 'mobile';
  const editing = useDashboardUi((s) => s.editing);
  const highlight = useDrawerStore((s) => s.highlight);

  // 모바일 Layout 은 처음 모바일로 렌더되는 순간 Desktop 순서로 만들어 저장한다(TD-A05)
  const hasMobile = stored.mobile !== null;
  useEffect(() => {
    if (mobile && !hasMobile) ensureMobile();
  }, [mobile, hasMobile, ensureMobile]);

  if (editing) return mobile ? <MobileEditList /> : <DesktopEditGrid />;

  if (mobile) {
    // 저장 직전 첫 렌더에도 같은 결과가 보이도록 Desktop 순서에서 즉시 유도한다
    const list = stored.mobile?.items ?? mobileFromDesktop(resolveDesktop(stored));
    if (list.length === 0) return <EmptyDashboard />;
    return (
      <div data-testid="widget-grid" data-mode="mobile" className="flex flex-col gap-4">
        {list.map((i) => (
          <div key={i.id} data-widget-slot={i.id} data-highlight={highlight === i.id ? 'true' : undefined} className={highlight === i.id ? HIGHLIGHT : undefined}>
            <WidgetBody id={i.id} variant={i.size} />
          </div>
        ))}
      </div>
    );
  }

  return <DesktopGrid />;
}

const HIGHLIGHT = 'rounded-card ring-2 ring-primary ring-offset-2 transition-shadow';

function DesktopGrid() {
  const stored = useDashboardLayout((s) => s.stored);
  const highlight = useDrawerStore((s) => s.highlight);
  const items = resolveDesktop(stored);
  const { display, placeholder, active } = useAddDragPreview(items);
  if (items.length === 0 && !active) return <EmptyDashboard />;
  return (
    <div
      data-testid="widget-grid"
      data-mode="desktop"
      className="grid"
      style={{
        gridTemplateColumns: 'repeat(var(--grid-cols), minmax(0, 1fr))',
        gridAutoRows: 'var(--grid-row)',
        gap: 'var(--grid-gap)',
        minHeight: items.length === 0 ? 'calc(var(--grid-row) * 3)' : undefined,
      }}
    >
      {display.map((i) => {
        const fp = footprintOf(i.id, i.size)!;
        return (
          <div key={i.id} data-widget-slot={i.id} data-highlight={highlight === i.id ? 'true' : undefined} className={highlight === i.id ? HIGHLIGHT : undefined} style={{ gridColumn: `${i.x + 1} / span ${fp.w}`, gridRow: `${i.y + 1} / span ${fp.h}`, minHeight: 0 }}>
            <WidgetBody id={i.id} variant={i.size} />
          </div>
        );
      })}
      {placeholder && <AddDropPlaceholder rect={placeholder} />}
    </div>
  );
}
