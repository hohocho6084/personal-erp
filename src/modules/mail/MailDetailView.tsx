import type { MailSummary } from '../../integrations/mail';
import { getMailProvider } from '../../integrations/mail';
import { formatDetailTime } from '../../domain/mailVisibility';
import { Button } from '../../ui/Button';
import { InlineError, Skeleton } from '../../ui/StatePrimitives';
import { useMailBody } from './useMail';

/** 3-2 본문. 읽음 상태는 바꾸지 않는다([읽음으로 표시] 없음). 본문은 Plain Text 로만 출력한다. */
export function MailDetailView({ mail, close }: { mail: MailSummary; close: () => void }) {
  const { load, retry } = useMailBody(mail.id);
  const url = getMailProvider().buildOpenUrl(mail.id);
  return (
    <div className="flex flex-col gap-4" data-testid="mail-detail">
      <h3 className="break-words text-lg font-semibold" data-testid="mail-detail-subject">
        {mail.subject}
      </h3>
      <dl className="flex flex-col gap-1 text-sm">
        <div data-testid="mail-detail-state">{mail.read ? '○ 읽음' : '● 안 읽음'}</div>
        <div data-testid="mail-detail-sender">
          {mail.senderName}
          {load.status === 'ready' && <span> &lt;{load.data.senderAddress}&gt;</span>}
        </div>
        <div data-testid="mail-detail-time">{formatDetailTime(mail.receivedAt)}</div>
        {mail.hasAttachment && <div data-testid="mail-detail-attach">📎 첨부파일 있음 · Gmail에서 확인</div>}
      </dl>
      <div className="border-t border-border pt-4">
        {load.status === 'loading' && (
          <div className="flex flex-col gap-2" data-testid="mail-body-loading">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        )}
        {load.status === 'error' && (
          <InlineError
            message="⚠ 메일 본문을 불러오지 못했습니다."
            retry={
              <Button variant="secondary" className="min-h-11 md:min-h-9" onClick={retry}>
                다시 시도
              </Button>
            }
          />
        )}
        {load.status === 'ready' && (
          <p className="whitespace-pre-wrap break-words text-sm" data-testid="mail-detail-body">
            {load.data.bodyText}
          </p>
        )}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" className="min-h-11 md:min-h-9" onClick={close}>
          닫기
        </Button>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 text-sm text-paper hover:bg-primary-hover md:min-h-9"
        >
          Gmail에서 열기 ↗
        </a>
      </div>
    </div>
  );
}
