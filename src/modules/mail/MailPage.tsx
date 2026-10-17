import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { formatListTime, parseMailFilter, unreadCount, visibleMails, type MailFilter } from '../../domain/mailVisibility';
import type { MailSummary } from '../../integrations/mail';
import { now } from '../../platform/clock';
import { useBreakpoint } from '../../platform/breakpoint';
import { Button } from '../../ui/Button';
import { EmptyState, InlineError, Skeleton } from '../../ui/StatePrimitives';
import { GmailStatusChip } from './GmailStatusChip';
import { openMailDetail } from './openMailDetail';
import { useMailList } from './useMail';

const FILTERS: { id: MailFilter; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'unread', label: '안 읽음' },
  { id: 'read', label: '읽음' },
];
const EMPTY: Record<MailFilter, { title: string; desc?: string }> = {
  all: { title: '표시할 메일이 없습니다.', desc: '새 메일이 도착하면 이곳에 표시됩니다.' },
  unread: { title: '안 읽은 메일이 없습니다.' },
  read: { title: '최근 7일 동안 읽은 메일이 없습니다.' },
};

function MailRow({ mail, today, mobile }: { mail: MailSummary; today: Date; mobile: boolean }) {
  const state = mail.read ? '○' : '●';
  const time = formatListTime(mail.receivedAt, today);
  const tone = mail.read ? 'text-text/70' : 'font-bold text-ink';
  const stateLabel = (
    <span aria-label={mail.read ? '읽음' : '안 읽음'} className="shrink-0">
      {state}
    </span>
  );
  return (
    <button
      type="button"
      data-testid="mail-row"
      data-mail-id={mail.id}
      data-read={mail.read}
      onClick={(e) => openMailDetail(mail, e.currentTarget)}
      className={`block w-full border-b border-dotted border-border px-2 py-2 text-left text-sm hover:bg-surface-1 ${tone} ${mobile ? 'min-h-11' : ''}`}
    >
      {mobile ? (
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            {stateLabel}
            <span className="min-w-0 flex-1 truncate" data-testid="mail-sender">{mail.senderName}</span>
            <span className="shrink-0 text-xs" data-testid="mail-time">{time}</span>
          </div>
          <div className="line-clamp-2 break-words" data-testid="mail-subject">{mail.subject}</div>
          {mail.hasAttachment && <div aria-label="첨부파일 있음" data-testid="mail-attach">📎</div>}
        </div>
      ) : (
        <div className="flex items-center gap-3">
          {stateLabel}
          <span className="w-40 shrink-0 truncate" data-testid="mail-sender">{mail.senderName}</span>
          <span className="min-w-0 flex-1 truncate" data-testid="mail-subject">{mail.subject}</span>
          <span className="w-6 shrink-0 text-center" aria-label={mail.hasAttachment ? '첨부파일 있음' : undefined} data-testid="mail-attach">
            {mail.hasAttachment ? '📎' : ''}
          </span>
          <span className="w-24 shrink-0 text-right text-xs" data-testid="mail-time">{time}</span>
        </div>
      )}
    </button>
  );
}

/** 3-1 받은편지함. Filter = URL Query(filter). 표시 범위 규칙은 domain/mailVisibility. */
export function MailPage() {
  const [sp, setSp] = useSearchParams();
  const filter = parseMailFilter(sp.get('filter'));
  const { load, connection, retry } = useMailList();
  const { presentation } = useBreakpoint();
  const mobile = presentation === 'mobile';
  const today = now();

  const ready = load.status === 'ready' ? load.data : null;
  const rows = useMemo(() => (ready ? visibleMails(ready, filter, now()) : []), [ready, filter]);
  const unread = ready ? unreadCount(visibleMails(ready, 'all', now())) : 0;

  return (
    <div className="flex flex-col gap-4" data-testid="mail-page">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-page-title">메일</h1>
          <p className="mt-1 text-sm">안 읽은 메일과 최근 7일 동안 읽은 메일이 표시됩니다.</p>
        </div>
        <GmailStatusChip connection={connection} />
      </header>

      <div className="flex flex-wrap items-center gap-4">
        <div role="group" aria-label="메일 필터" className={`inline-flex divide-x divide-border overflow-hidden rounded-control border border-border ${mobile ? 'w-full' : ''}`}>
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setSp({ filter: f.id }, { replace: true })}
              className={`min-h-11 px-4 text-sm md:min-h-9 ${mobile ? 'flex-1' : ''} ${filter === f.id ? 'bg-surface-3 font-semibold text-ink' : 'bg-canvas text-ink hover:bg-surface-1'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {ready && connection !== 'disconnected' && (
          <span className="text-sm" data-testid="mail-count">
            {filter === 'all' ? `${rows.length}건 · 안 읽음 ${unread}` : `${rows.length}건`}
          </span>
        )}
      </div>

      <section aria-label="메일 목록" data-testid="mail-list">
        {load.status === 'loading' && (
          <div className="flex flex-col gap-2" data-testid="mail-loading">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        )}
        {load.status === 'error' && (
          <InlineError
            message="⚠ 메일을 불러오지 못했습니다."
            retry={
              <Button variant="secondary" className="min-h-11 md:min-h-9" onClick={retry}>
                다시 시도
              </Button>
            }
          />
        )}
        {ready && connection === 'disconnected' && (
          <div data-testid="mail-disconnected">
            <EmptyState
              message="Gmail이 연결되어 있지 않습니다"
              cta={
                <>
                  <p className="text-text/80">Gmail을 연결하면 최근 메일과 안 읽은 메일을 확인할 수 있습니다.</p>
                  <Link to="/settings/integrations" className="inline-flex min-h-11 items-center rounded-control bg-ink px-4 text-sm text-canvas hover:bg-ink-hover md:min-h-9">
                    Gmail 연결
                  </Link>
                </>
              }
            />
          </div>
        )}
        {ready && connection !== 'disconnected' && rows.length === 0 && (
          <div data-testid="mail-empty">
            <EmptyState
              message={EMPTY[filter].title}
              cta={EMPTY[filter].desc ? <p className="text-text/80">{EMPTY[filter].desc}</p> : undefined}
            />
          </div>
        )}
        {ready && connection !== 'disconnected' && rows.length > 0 && (
          <div className="border-t border-dotted border-border">
            {rows.map((m) => (
              <MailRow key={m.id} mail={m} today={today} mobile={mobile} />
            ))}
          </div>
        )}
      </section>

      <p className="text-xs text-text/70" data-testid="mail-scope-note">
        7일이 지난 읽은 메일은 이 목록에서만 제외됩니다. Gmail 원본은 삭제되지 않습니다.
      </p>
    </div>
  );
}
