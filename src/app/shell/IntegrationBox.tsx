import { Link } from 'react-router';
import { CHIP } from '../../modules/mail/GmailStatusChip';
import { useMailState } from '../../modules/mail/useMail';

/** Sidebar 연동 박스 (TD-A23). 미연동 = DASH3 표기 그대로, 그 외 Gmail 줄에 State 문구. Google 캘린더 = Phase 2(버튼 아님) */
export function IntegrationBox() {
  const { connection } = useMailState();
  const disconnected = connection === 'disconnected';
  return (
    <Link
      to="/settings/integrations"
      data-testid="integration-box"
      data-connection={connection}
      className="mt-auto block rounded-card bg-surface-1 p-3 text-xs text-ink"
    >
      {disconnected ? (
        <>
          <div className="font-semibold">연동 예정</div>
          <div>Gmail · Google 캘린더</div>
        </>
      ) : (
        <>
          <div className="font-semibold">연동 상태</div>
          <div data-testid="integration-box-gmail">
            <span aria-hidden="true">{CHIP[connection].icon}</span> {CHIP[connection].text}
          </div>
          <div data-testid="integration-box-calendar">Google 캘린더 · Phase 2 예정</div>
        </>
      )}
    </Link>
  );
}
