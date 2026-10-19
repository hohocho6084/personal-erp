import type { WidgetId } from '../../domain/widgetRegistry';
import { BudgetStatusWidget } from './widgets/budget/BudgetStatusWidget';
import { CategorySpendingWidget } from './widgets/category/CategorySpendingWidget';
import { MemoWidget } from './widgets/memo/MemoWidget';
import { MonthCalendarWidget } from './widgets/MonthCalendarWidget';
import { RecentMailWidget } from './widgets/RecentMailWidget';
import { TimelineWidget } from './widgets/TimelineWidget';
import { UpcomingPaymentsWidget } from './widgets/upcoming/UpcomingPaymentsWidget';
import type { WidgetVariant } from './variants';

/** Registry id -> 본문 */
export function WidgetBody({ id, variant }: { id: WidgetId; variant: WidgetVariant }) {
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
