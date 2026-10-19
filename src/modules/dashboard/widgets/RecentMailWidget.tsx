import { Link } from 'react-router';
import { formatListTime, unreadCount, visibleMails } from '../../../domain/mailVisibility';
import type { MailSummary } from '../../../integrations/mail';
import { now } from '../../../platform/clock';
import { DensityRow, InlineError, Skeleton } from '../../../ui/StatePrimitives';
import { openMailDetail } from '../../mail/openMailDetail';
import { useMailList } from '../../mail/useMail';
import { WidgetFrame } from '../WidgetFrame';
import type { WidgetVariant } from '../variants';

const COUNT: Record<string, number> = { S: 1, M: 3, L: 5, compact: 1, standard: 3 };

function MailRow({ mail, large }: { mail: MailSummary; large: boolean }) {
  const t = now();
  return (
    <DensityRow>
      <button
        type="button"
        data-testid="widget-mail-row"
        data-read={mail.read}
        onClick={(e) => openMailDetail(mail, e.currentTarget)}
        className={`flex min-w-0 flex-1 items-center gap-2 text-left text-sm ${mail.read ? 'text-text/70' : 'font-semibold text-ink'}`}
      >
        <span aria-label={mail.read ? '읽음' : '안 읽음'} className="shrink-0">
          {mail.read ? '○' : '●'}
        </span>
        <span className="min-w-0 flex-1 truncate">{mail.subject}</span>
        {large && <span className="w-24 shrink-0 truncate text-xs">{mail.senderName}</span>}
        <span className="shrink-0 whitespace-nowrap text-xs">{formatListTime(mail.receivedAt, t)}</span>
      </button>
    </DensityRow>
  );
}

export function RecentMailWidget({ variant }: { variant: WidgetVariant }) {
  const { load, connection, retry } = useMailList();
  const title = '최근 메일';
  const cta = (
    <Link to="/mail?filter=all" className="text-ink hover:underline">
      메일 전체 보기 →
    </Link>
  );

  if (connection === 'disconnected')
    return (
      <WidgetFrame id="recentMail" sizeLabel={variant} title={title} footer={cta}>
        <p className="py-2 text-sm" data-testid="mail-widget-need">
          연동 필요
        </p>
      </WidgetFrame>
    );
  if (load.status === 'loading')
    return (
      <WidgetFrame id="recentMail" sizeLabel={variant} title={title} footer={cta}>
        <Skeleton className="h-full min-h-16" />
      </WidgetFrame>
    );
  if (load.status === 'error')
    return (
      <WidgetFrame id="recentMail" sizeLabel={variant} title={title} footer={cta}>
        <InlineError message="메일을 불러오지 못했습니다." retry={<button type="button" className="underline" onClick={retry}>다시 시도</button>} />
      </WidgetFrame>
    );

  const t = now();
  const rows = visibleMails(load.data, 'all', t);
  const unread = unreadCount(rows);
  const shown = rows.slice(0, COUNT[variant]);
  const summary = variant === 'S' || variant === 'compact' || variant === 'L';
  return (
    <WidgetFrame id="recentMail" sizeLabel={variant} title={title} footer={cta}>
      {summary && (
        <p className={variant === 'L' ? 'text-xs' : 'font-mono text-lg text-ink'} data-testid="mail-widget-unread">
          안 읽은 메일 {unread}건
        </p>
      )}
      {shown.length === 0 && <p className="py-2 text-sm text-text/70">표시할 메일이 없습니다.</p>}
      {shown.map((m) => (
        <MailRow key={m.id} mail={m} large={variant === 'L'} />
      ))}
    </WidgetFrame>
  );
}
