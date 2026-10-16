import type { CSSProperties, ReactNode } from 'react';

/** Loading: 영역 Skeleton. 전체 교체 금지(IA5 §1) */
export function Skeleton({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return (
    <div
      aria-busy="true"
      aria-label="불러오는 중"
      role="status"
      style={style}
      className={`animate-pulse rounded-control bg-surface-1 ${className}`}
    />
  );
}

/** Empty: 안내 문구 + CTA 슬롯 */
export function EmptyState({ message, cta }: { message: string; cta?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center text-sm">
      <p>{message}</p>
      {cta}
    </div>
  );
}

/** Error: role=alert 문구 + [다시 시도] 슬롯 */
export function InlineError({ message, retry }: { message: string; retry?: ReactNode }) {
  return (
    <div role="alert" className="flex items-center gap-3 rounded-control bg-warning-wash p-3 text-sm text-warning-ink">
      <span>{message}</span>
      {retry}
    </div>
  );
}

/** 밀도 Row: 높이 min 26px / 상하 3px(Token). 컨테이너 높이에 따라 늘어나지 않는다. */
export function DensityRow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      data-testid="density-row"
      className={`flex items-center border-b border-dotted border-border ${className}`}
      style={{ minHeight: 'var(--row-min-h)', paddingBlock: 'var(--row-pad-y)' }}
    >
      {children}
    </div>
  );
}
