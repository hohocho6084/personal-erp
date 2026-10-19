import { useEffect } from 'react';
import { mobileFromDesktop, resolveDesktop } from '../../domain/dashboardLayout';
import { footprintOf, type WidgetId } from '../../domain/widgetRegistry';
import { useBreakpoint } from '../../platform/breakpoint';
import { useDashboardLayout } from '../../platform/storage/dashboardLayoutStore';
import { EmptyState } from '../../ui/StatePrimitives';
import { BudgetStatusWidget } from './widgets/budget/BudgetStatusWidget';
import { CategorySpendingWidget } from './widgets/category/CategorySpendingWidget';
import { MemoWidget } from './widgets/memo/MemoWidget';
import { MonthCalendarWidget } from './widgets/MonthCalendarWidget';
import { RecentMailWidget } from './widgets/RecentMailWidget';
import { TimelineWidget } from './widgets/TimelineWidget';
import { UpcomingPaymentsWidget } from './widgets/upcoming/UpcomingPaymentsWidget';
import type { WidgetVariant } from './variants';

/** Registry id -> 본문 */
function WidgetBody({ id, variant }: { id: WidgetId; variant: WidgetVariant }) {
  switch (id) {
    case 'timeline':
      return <TimelineWidget variant={variant} />;
    case 'monthCalendar':
      return <MonthCalendarWidget variant={variant} />;
    case 'recentMail':
      return <RecentMailWidget variant={variant} />;
    case 'categorySpending':
      return <CategorySpendingWidget variant={variant} />;
    case 'upcomingPayments':
      return <UpcomingPaymentsWidget variant={variant} />;
    case 'budgetStatus':
      return <BudgetStatusWidget variant={variant} />;
    case 'memo':
      return <MemoWidget variant={variant} />;
  }
}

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

  // 모바일 Layout 은 처음 모바일로 렌더되는 순간 Desktop 순서로 만들어 저장한다(TD-A05)
  const hasMobile = stored.mobile !== null;
  useEffect(() => {
    if (mobile && !hasMobile) ensureMobile();
  }, [mobile, hasMobile, ensureMobile]);

  if (mobile) {
    // 저장 직전 첫 렌더에도 같은 결과가 보이도록 Desktop 순서에서 즉시 유도한다
    const list = stored.mobile?.items ?? mobileFromDesktop(resolveDesktop(stored));
    if (list.length === 0) return <EmptyDashboard />;
    return (
      <div data-testid="widget-grid" data-mode="mobile" className="flex flex-col gap-4">
        {list.map((i) => (
          <div key={i.id} data-widget-slot={i.id}>
            <WidgetBody id={i.id} variant={i.size} />
          </div>
        ))}
      </div>
    );
  }

  const items = resolveDesktop(stored);
  if (items.length === 0) return <EmptyDashboard />;
  return (
    <div
      data-testid="widget-grid"
      data-mode="desktop"
      className="grid"
      style={{
        gridTemplateColumns: 'repeat(var(--grid-cols), minmax(0, 1fr))',
        gridAutoRows: 'var(--grid-row)',
        gap: 'var(--grid-gap)',
      }}
    >
      {items.map((i) => {
        const fp = footprintOf(i.id, i.size)!;
        return (
          <div key={i.id} data-widget-slot={i.id} style={{ gridColumn: `${i.x + 1} / span ${fp.w}`, gridRow: `${i.y + 1} / span ${fp.h}`, minHeight: 0 }}>
            <WidgetBody id={i.id} variant={i.size} />
          </div>
        );
      })}
    </div>
  );
}
