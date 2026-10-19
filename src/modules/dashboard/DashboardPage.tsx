import { useEffect } from 'react';
import { WidgetDrawer } from './drawer/WidgetDrawer';
import { useDrawerStore } from './drawer/drawerStore';
import { EditBar } from './edit/EditBar';
import { useDashboardUi } from './edit/editStore';
import { KpiRow } from './KpiRow';
import { WidgetGrid } from './WidgetGrid';

/** 1-1 대시보드 홈: 고정 KPI 4 + "내 대시보드" 영역 + 편집 모드(1-2-x) + 위젯 추가 Drawer(1-3-x). */
export default function DashboardPage() {
  const editing = useDashboardUi((s) => s.editing);
  const setEditing = useDashboardUi((s) => s.setEditing);
  // 편집 State 는 Page 를 떠나면 꺼진다(복원하지 않음)
  useEffect(
    () => () => {
      useDashboardUi.setState({ editing: false, live: '' });
      useDrawerStore.setState({ open: false, addDrag: null, live: '', highlight: null });
    },
    [],
  );
  const addLive = useDrawerStore((s) => s.live);
  const openDrawer = () => useDrawerStore.getState().setOpen(true);
  return (
    <div data-testid="dashboard-page" className="flex flex-col gap-6">
      <h1 className="sr-only">대시보드</h1>
      {/* 편집 중 KPI 는 흐리게 잠긴다: 이동 · 크기 변경 · 제거 불가, 링크도 비활성(POL2 §02) */}
      <div inert={editing ? true : undefined} className={editing ? 'opacity-40' : ''} data-locked={editing ? 'true' : undefined}>
        <KpiRow />
      </div>
      <section aria-labelledby="my-dashboard" className="flex flex-col gap-3">
        {editing ? (
          <EditBar />
        ) : (
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <div className="min-w-0 flex-1">
              <h2 id="my-dashboard" className="text-base font-semibold text-ink">
                내 대시보드
              </h2>
              <p className="text-xs text-text/70">위젯 배치는 내가 정한다</p>
            </div>
            <button type="button" data-testid="widget-add-open" onClick={openDrawer} className="min-h-9 rounded-control border border-ink/30 px-3 text-sm text-ink hover:bg-surface-1">
              + 위젯 추가
            </button>
            <button type="button" onClick={() => setEditing(true)} className="min-h-9 rounded-control border border-ink/30 px-3 text-sm text-ink hover:bg-surface-1">
              대시보드 편집
            </button>
          </div>
        )}
        <WidgetGrid />
      </section>
      <p role="status" aria-live="polite" data-testid="add-live" className="sr-only">
        {addLive}
      </p>
      <WidgetDrawer />
    </div>
  );
}
