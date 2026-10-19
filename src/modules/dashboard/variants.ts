import type { DesktopSize, MobileSize } from '../../domain/widgetRegistry';

/** 렌더 Variant = Desktop Size 또는 모바일 Compact/Standard */
export type WidgetVariant = DesktopSize | MobileSize;

export const variantLabel = (v: WidgetVariant): string => v;
