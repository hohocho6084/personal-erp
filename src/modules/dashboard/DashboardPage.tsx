import { KpiRow } from './KpiRow';
import { WidgetGrid } from './WidgetGrid';

/** 1-1 대시보드 홈: 고정 KPI 4 + "내 대시보드" 영역. 편집 모드 · 위젯 추가 Drawer 동작은 DEV-1-2 / 1-3. */
export default function DashboardPage() {
  return (
    <div data-testid="dashboard-page" className="flex flex-col gap-6">
      <h1 className="sr-only">대시보드</h1>
      <KpiRow />
      <section aria-labelledby="my-dashboard" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
          <div className="min-w-0 flex-1">
            <h2 id="my-dashboard" className="text-base font-semibold text-ink">
              내 대시보드
            </h2>
            <p className="text-xs text-text/70">위젯 배치는 내가 정한다</p>
          </div>
          {/* 동작은 DEV-1-3 / DEV-1-2. 이 Unit에서는 자리만 둔다. */}
          <button type="button" disabled className="min-h-9 rounded-control border border-ink/30 px-3 text-sm text-ink disabled:opacity-60">
            + 위젯 추가
          </button>
          <button type="button" disabled className="min-h-9 rounded-control border border-ink/30 px-3 text-sm text-ink disabled:opacity-60">
            대시보드 편집
          </button>
        </div>
        <WidgetGrid />
      </section>
    </div>
  );
}
