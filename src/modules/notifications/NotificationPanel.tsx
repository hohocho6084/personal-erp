import { useRef } from 'react';
import { useNavigate } from 'react-router';
import { snoozeUntilFor, type AppNotification } from '../../domain/notifications';
import { now } from '../../platform/clock';
import { useNotifState } from '../../platform/storage/localStore';
import { Button } from '../../ui/Button';
import { EmptyState, InlineError, Skeleton } from '../../ui/StatePrimitives';
import { openEventDetail } from '../calendar';
import { openTransactionForm } from '../finance';
import { useNotifications } from './useNotifications';

/** 알림 패널 내용(Desktop Panel · Mobile Sheet 공통). 줄 클릭 = 원래 모듈로 이동, 결제 줄은 그 자리에서 기록/나중에. */
export function NotificationPanelBody({ onClose, getReturnTo }: { onClose: () => void; getReturnTo: () => HTMLElement | null }) {
  const navigate = useNavigate();
  const { loading, error, retry, list, readSet, unreadCount, markAllRead } = useNotifications();
  const body = useRef<HTMLDivElement>(null);
  const markRead = (n: AppNotification) => useNotifState.getState().markRead([n.id]);

  const open = (n: AppNotification) => {
    markRead(n);
    onClose();
    if (n.eventId && n.date) openEventDetail({ eventId: n.eventId, date: n.date });
    else if (n.kind === 'budget') navigate('/finance/budget');
    else if (n.payment) navigate('/finance/recurring');
  };

  const record = (n: AppNotification) => {
    const p = n.payment!;
    onClose();
    openTransactionForm({
      mode: 'new',
      lockType: 'expense',
      prefill: { type: 'expense', title: p.title, amount: p.amount, categoryId: p.categoryId, method: p.method, date: p.date },
      recurring: { ruleId: p.ruleId, occurrence: p.date },
      returnContext: { label: 'recurring', returnTo: getReturnTo() },
    });
  };

  const later = (n: AppNotification) => {
    useNotifState.getState().snooze(n.id, snoozeUntilFor(n.payment!.date, now()));
    // 눌렀던 버튼이 사라지므로 Focus 를 Panel 안에 유지한다(ESC/Tab 계속 동작).
    body.current?.focus();
  };

  return (
    <div ref={body} tabIndex={-1} data-testid="notification-panel" className="outline-none">
      <div className="mb-2 flex justify-end">
        <Button variant="secondary" className="min-h-11 md:min-h-9" disabled={unreadCount === 0} onClick={markAllRead}>
          모두 읽음
        </Button>
      </div>
      {error ? (
        <InlineError
          message="알림을 불러오지 못했습니다."
          retry={
            <button type="button" className="underline" onClick={retry}>
              다시 시도
            </button>
          }
        />
      ) : loading ? (
        <Skeleton className="h-16" />
      ) : list.length === 0 ? (
        <EmptyState message="알림 없음" />
      ) : (
        <ul className="flex flex-col">
          {list.map((n) => {
            const unread = !readSet.has(n.id);
            const money = n.kind === 'payment' || n.kind === 'budget';
            return (
              <li
                key={n.id}
                data-testid="notification-item"
                data-kind={n.kind}
                data-unread={unread}
                className={`border-b border-border py-2 ${money ? 'border-l-4 border-l-warning-ink pl-2' : 'border-l-4 border-l-event pl-2'}`}
              >
                <button type="button" className="flex min-h-11 w-full flex-col items-start gap-0.5 text-left md:min-h-9" onClick={() => open(n)}>
                  <span className={`text-sm ${unread ? 'font-semibold' : 'text-text/70'}`}>
                    {unread && <span aria-hidden="true" className="mr-1 text-ink">●</span>}
                    {n.label}
                  </span>
                  {n.detail && <span className="text-xs text-text/70">{n.detail}</span>}
                </button>
                {n.payment && (
                  <div className="mt-1 flex gap-2">
                    <Button className="min-h-11 md:min-h-9" aria-label={`${n.payment.title} 지출로 기록`} onClick={() => record(n)}>
                      지출로 기록
                    </Button>
                    <Button variant="secondary" className="min-h-11 md:min-h-9" aria-label={`${n.payment.title} 나중에`} onClick={() => later(n)}>
                      나중에
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
