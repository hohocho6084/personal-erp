import { Link } from 'react-router';
import { useBreakpoint } from '../../../platform/breakpoint';
import { Button } from '../../../ui/Button';
import { CHIP } from '../../mail/GmailStatusChip';
import { useMailState } from '../../mail/useMail';
import { openDisconnectConfirm } from './DisconnectConfirm';
import type { MailConnection } from '../../../integrations/mail';

const DESC: Record<MailConnection, string> = {
  disconnected: 'Gmail을 연결하면 최근 메일과 안 읽은 메일을 메일(3-1)에서 확인할 수 있습니다.',
  connected: '최근 메일과 안 읽은 메일을 메일(3-1)에서 확인합니다.',
  syncing: '메일을 불러오는 중입니다.',
  error: '인증이 만료되었거나 오류가 발생했습니다. 다시 인증해 주세요.',
};

function GmailCard({ mobile }: { mobile: boolean }) {
  const { provider, connection } = useMailState();
  const chip = CHIP[connection];
  const full = mobile ? 'w-full' : '';
  return (
    <section
      aria-label="Gmail"
      data-testid="gmail-card"
      data-connection={connection}
      className="rounded-card border border-border bg-canvas p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-ink">
          <span aria-hidden="true" className="mr-2">G</span>Gmail
        </h2>
        <span
          data-testid="gmail-status"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-ink/30 px-3 text-sm text-ink"
        >
          <span aria-hidden="true">{chip.icon}</span> {chip.text}
        </span>
      </div>
      {connection === 'connected' && provider.getAccountLabel?.() && (
        <p data-testid="gmail-account" className="mt-3 text-sm">{provider.getAccountLabel()}</p>
      )}
      <p data-testid="gmail-desc" className="mt-3 text-sm">{DESC[connection]}</p>
      <div className={`mt-4 flex gap-2 ${mobile ? 'flex-col' : ''}`}>
        {connection === 'disconnected' && (
          <Button className={full} onClick={() => void provider.connect()}>
            연결
          </Button>
        )}
        {connection === 'connected' && (
          <Link
            to="/mail"
            className={`inline-flex min-h-9 items-center justify-center rounded-control border border-ink/30 px-4 text-sm text-ink hover:bg-surface-1 ${full}`}
          >
            메일 보기 →
          </Link>
        )}
        {(connection === 'connected' || connection === 'syncing') && (
          <Button
            variant="secondary"
            className={`${full} disabled:opacity-50`}
            disabled={connection === 'syncing'}
            onClick={(e) => openDisconnectConfirm(e.currentTarget)}
          >
            연결 해제
          </Button>
        )}
        {connection === 'error' && (
          <Button className={full} onClick={() => void provider.reauthenticate()}>
            재인증
          </Button>
        )}
      </div>
    </section>
  );
}

function CalendarCard() {
  return (
    <section aria-label="Google Calendar" data-testid="gcal-card" className="rounded-card border border-border bg-canvas p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-ink">
          <span aria-hidden="true" className="mr-2">C</span>Google Calendar
        </h2>
        <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-ink/30 px-3 text-sm text-ink">
          <span aria-hidden="true">◇</span> Phase 2 예정
        </span>
      </div>
      <p className="mt-3 text-sm">Google Calendar 연동은 이후 단계에서 제공됩니다. 현재 캘린더는 MY.ERP 일정만 표시합니다.</p>
    </section>
  );
}

/** 5-1 설정 › 연동 */
export function IntegrationsPage() {
  const { presentation } = useBreakpoint();
  return (
    <div data-testid="integrations-page" className="flex flex-col gap-4">
      <GmailCard mobile={presentation === 'mobile'} />
      <CalendarCard />
    </div>
  );
}
