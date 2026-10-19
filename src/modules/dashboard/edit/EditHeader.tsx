import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { WidgetMenu, type MenuEntry } from './WidgetMenu';


/** 편집 중 위젯 Header: ≡(왼쪽, 드래그 핸들) · 이름 · "Medium · 2×2" 라벨 · ⋯(오른쪽) */
export function EditHeader({
  widgetName,
  title,
  sizeText,
  bindHandle,
  handleAttrs,
  entries,
  onTitleDrag,
}: {
  widgetName: string;
  title: ReactNode;
  sizeText: string;
  /** dnd-kit setActivatorNodeRef */
  bindHandle?: (el: HTMLButtonElement | null) => void;
  handleAttrs?: ButtonHTMLAttributes<HTMLButtonElement>;
  entries: MenuEntry[];
  /** Mobile 전용: 헤더 길게 누르기로도 이동 */
  onTitleDrag?: HTMLAttributes<HTMLDivElement>;
}) {
  return (
    <div className="mb-1 flex min-h-9 items-center gap-1" data-testid="edit-widget-header">
      <button
        ref={bindHandle}
        type="button"
        aria-label={`${widgetName} 위젯 이동 핸들`}
        data-testid="drag-handle"
        {...handleAttrs}
        style={{ touchAction: 'none' }}
        className="inline-flex size-9 shrink-0 cursor-grab items-center justify-center rounded-control text-ink hover:bg-surface-2 active:cursor-grabbing md:size-8"
      >
        ≡
      </button>
      <div className="flex min-w-0 flex-1 items-baseline gap-2" {...onTitleDrag}>
        <h2 className="min-w-0 truncate text-sm font-semibold text-ink">{title}</h2>
        <span data-testid="size-label" className="shrink-0 font-mono text-xs text-text/70">
          {sizeText}
        </span>
      </div>
      <WidgetMenu label={`${widgetName} 위젯 옵션`} entries={entries} />
    </div>
  );
}
