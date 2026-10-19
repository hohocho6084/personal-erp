import type { ReactNode } from 'react';
import type { WidgetId } from '../../domain/widgetRegistry';

/**
 * 위젯 공통 Frame. 구조 = Header -> Content(위에서부터) -> 남는 여백(Footer 앞 한 곳) -> Footer/CTA (POL2 C §4).
 * Content 안에서 항목 사이로 공간을 분배하지 않는다(space-between 금지).
 */
export function WidgetFrame({
  id,
  sizeLabel,
  title,
  headerRight,
  footer,
  children,
}: {
  id: WidgetId;
  sizeLabel: string;
  title: ReactNode;
  headerRight?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <article
      data-testid="widget"
      data-widget-id={id}
      data-widget-size={sizeLabel}
      className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-card bg-surface-1 p-3.5"
    >
      <header className="mb-1 flex min-h-7 items-center justify-between gap-2">
        <h2 className="min-w-0 truncate text-sm font-semibold text-ink">{title}</h2>
        {headerRight}
      </header>
      <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
      {footer && <footer className="shrink-0 pt-1 text-xs">{footer}</footer>}
    </article>
  );
}

/** 개발 전용 임시 Component (TD R6). 사용자용 문구 없음. DEV-1-1-W 에서 제거한다. */
export function WidgetPlaceholder({ id, sizeLabel }: { id: WidgetId; sizeLabel: string }) {
  return (
    <article
      data-testid="widget"
      data-widget-id={id}
      data-widget-size={sizeLabel}
      data-placeholder="true"
      className="h-full min-w-0 rounded-card bg-surface-1"
    />
  );
}
