import { Button } from '../../../ui/Button';
import { getMailProvider } from '../../../integrations/mail';
import { closeOverlay, openOverlay } from '../../../platform/overlay/store';

/** 5-1-1 연동 해제 확인. ≥768 중앙 Modal / ≤767 Bottom Sheet(OverlayHost 가 결정). */
export function openDisconnectConfirm(returnTo?: HTMLElement | null): string {
  let id = '';
  id = openOverlay({
    kind: 'modal',
    title: 'Gmail 연결을 해제할까요?',
    returnTo,
    render: ({ close }) => (
      <div data-testid="disconnect-confirm">
        <p className="text-sm">해제하면 MY.ERP에서 메일을 더 이상 불러오지 않습니다.</p>
        <p className="mt-2 text-sm">
          Gmail의 원본 메일은 삭제되지 않습니다. 다시 연결하면 최근 메일과 안 읽은 메일을 확인할 수 있습니다.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={close}>
            취소
          </Button>
          <Button
            onClick={async () => {
              await getMailProvider().disconnect();
              closeOverlay(id);
            }}
          >
            연결 해제
          </Button>
        </div>
      </div>
    ),
  });
  return id;
}
