import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../../platform/storage/db';
import { LinkedMemoLines } from '../../memo/links/LinkedMemoLines';
import { Button } from '../../../ui/Button';
import { openEventForm } from '../forms/openEventForm';
import { repeatSummary } from '../forms/repeat';
import { confirmDeleteEvent, longDate, timeText } from './deleteEvent';

export function EventDetail({ eventId, date, close }: { eventId: string; date: string; close: () => void }) {
  // undefined = 조회 중, null = 없음(삭제됨)
  const event = useLiveQuery(async () => (await db.events.get(eventId)) ?? null, [eventId]);
  useEffect(() => {
    if (event === null) close();
  }, [event, close]);
  if (!event) return null;

  return (
    <div className="flex flex-col gap-4" data-testid="event-detail">
      <h3 className="whitespace-pre-wrap break-words text-lg font-semibold">{event.title}</h3>
      <dl className="grid grid-cols-[4rem_1fr] gap-x-3 gap-y-2 text-sm">
        <dt className="text-text/70">날짜</dt>
        <dd>{longDate(date)}</dd>
        <dt className="text-text/70">시간</dt>
        <dd>{timeText(event)}</dd>
        {event.repeat && (
          <>
            <dt className="text-text/70">반복</dt>
            <dd>{repeatSummary(event.repeat, event.date)}</dd>
          </>
        )}
        {event.note && (
          <>
            <dt className="text-text/70">메모</dt>
            <dd className="whitespace-pre-wrap break-words">{event.note}</dd>
          </>
        )}
      </dl>
      <LinkedMemoLines kind="event" id={event.id} />
      <div className="sticky bottom-0 flex justify-end gap-2 bg-canvas py-2">
        <Button variant="secondary" className="min-h-11 md:min-h-9" onClick={() => confirmDeleteEvent({ event, date, onDeleted: close })}>
          삭제
        </Button>
        <Button className="min-h-11 md:min-h-9" onClick={() => openEventForm({ event })}>
          수정
        </Button>
      </div>
    </div>
  );
}
