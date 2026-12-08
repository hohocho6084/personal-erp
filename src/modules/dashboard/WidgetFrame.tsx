import type { ReactNode } from 'react';
import type { WidgetId } from '../../domain/widgetRegistry';
import { useEditChrome } from './edit/EditChrome';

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
  const chrome = useEditChrome();
  // 편집 중: Header = ≡ · 라벨 · ⋯, 본문은 흐리게 + 클릭 잠금(링크 · 버튼 · 입력 비활성)
  return (
    <article
      data-testid="widget"
      data-widget-id={id}
      data-widget-size={sizeLabel}
      className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-card border border-border bg-paper p-3.5 shadow-card"
    >
      {chrome ? (
        chrome.header(title)
      ) : (
        <div className="mb-1 flex min-h-7 items-center justify-between gap-2">
          <h2 className="min-w-0 truncate text-sm font-semibold text-ink">{title}</h2>
          {headerRight}
        </div>
      )}
      <div className={`flex min-h-0 flex-1 flex-col ${chrome ? 'opacity-50' : ''}`} inert={chrome ? true : undefined}>
        <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
        {footer && <div className="shrink-0 pt-1 text-xs">{footer}</div>}
      </div>
    </article>
  );
}
