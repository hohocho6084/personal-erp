import { useState } from 'react';
import { Button } from '../../../ui/Button';
import { ConfirmDialog } from '../../../ui/Layers';
import { useBreakpoint } from '../../../platform/breakpoint';
import { useDrawerStore } from '../drawer/drawerStore';
import { useDashboardUi } from './editStore';
import { resetToDefault } from './layoutActions';

/** 1-2-1 편집 바 + 1-2-5 초기화 Modal + aria-live */
export function EditBar() {
  const { presentation } = useBreakpoint();
  const mobile = presentation === 'mobile';
  const setEditing = useDashboardUi((s) => s.setEditing);
  const live = useDashboardUi((s) => s.live);
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <div data-testid="edit-bar" className="flex flex-wrap items-center gap-3 rounded-card bg-surface-1 px-3 py-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">
            <span data-testid="edit-badge">{mobile ? '편집 중' : '대시보드 편집 중'}</span>
          </p>
          {!mobile && <p className="text-xs text-text/70">끌어서 옮기고, 모서리를 끌어 크기를 바꿉니다</p>}
        </div>
        <Button variant="secondary" data-testid="widget-add-open" onClick={() => useDrawerStore.getState().setOpen(true)}>
          + 위젯 추가
        </Button>
        <Button variant="secondary" onClick={() => setConfirm(true)}>
          기본값으로 초기화
        </Button>
        <Button onClick={() => setEditing(false)}>완료</Button>
      </div>
      <p role="status" aria-live="polite" data-testid="edit-live" className="sr-only">
        {live}
      </p>
      {confirm && (
        <ConfirmDialog
          title="대시보드 배치를 기본값으로 되돌릴까요?"
          message="위젯의 위치, 크기 및 숨김 상태가 기본 설정으로 복원됩니다."
          confirmLabel="기본값으로 초기화"
          onCancel={() => setConfirm(false)}
          onConfirm={() => {
            setConfirm(false);
            resetToDefault(mobile ? 'mobile' : 'desktop');
          }}
        >
          <p className="mt-2 text-sm">메모 · 일정 · 지출 데이터는 그대로 유지됩니다</p>
        </ConfirmDialog>
      )}
    </>
  );
}
