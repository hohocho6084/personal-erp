import { useState } from 'react';
import { WEEKDAY_KO, parseDateStr } from '../../../domain/dates';
import { openOverlay } from '../../../platform/overlay/store';
import type { EventRecord } from '../../../platform/storage/db';
import { eventsRepo } from '../../../platform/storage/repositories/events';
import { showToast } from '../../../platform/toast';
import { pushUndo } from '../../../platform/undo';
import { ConfirmDialog } from '../../../ui/Layers';

export function longDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일 (${WEEKDAY_KO[parseDateStr(date).getDay()]})`;
}

export function timeText(e: Pick<EventRecord, 'allDay' | 'startTime' | 'endTime'>): string {
  if (e.allDay || !e.startTime) return '종일';
  return e.endTime ? `${e.startTime} – ${e.endTime}` : e.startTime;
}

type Scope = 'one' | 'following';

function DeleteConfirm({
  event,
  date,
  close,
  onDeleted,
}: {
  event: EventRecord;
  date: string;
  close: () => void;
  onDeleted: () => void;
}) {
  const [scope, setScope] = useState<Scope>('one');

  const run = async (s: Scope): Promise<void> => {
    const snapshot = event;
    try {
      if (!event.repeat) await eventsRepo.remove(event.id);
      else if (s === 'one') await eventsRepo.excludeDate(event.id, date);
      else await eventsRepo.endBefore(event.id, date);
    } catch {
      showToast({
        message: '일정을 삭제하지 못했습니다.',
        durationMs: 5000,
        action: { label: '재시도', onClick: () => run(s) },
      });
      return;
    }
    onDeleted();
    pushUndo({
      message: '일정을 삭제했습니다.',
      restore: async () => {
        try {
          await eventsRepo.save(snapshot);
        } catch {
          showToast({ message: '일정을 되돌리지 못했습니다.' });
        }
      },
    });
  };

  return (
    <ConfirmDialog
      title="이 일정을 삭제할까요?"
      message={`${event.title}\n${longDate(date)} · ${timeText(event)}`}
      confirmLabel="삭제"
      destructive
      onCancel={close}
      onConfirm={() => {
        close();
        void run(scope);
      }}
    >
      {event.repeat && (
        <fieldset className="mt-3 flex flex-col text-sm">
          <legend className="sr-only">삭제 범위</legend>
          <label className="flex min-h-11 items-center gap-2 md:min-h-8">
            <input type="radio" name="delete-scope" checked={scope === 'one'} onChange={() => setScope('one')} />이 일정만
          </label>
          <label className="flex min-h-11 items-center gap-2 md:min-h-8">
            <input type="radio" name="delete-scope" checked={scope === 'following'} onChange={() => setScope('following')} />
            이 일정 및 이후 일정
          </label>
        </fieldset>
      )}
    </ConfirmDialog>
  );
}

/** 2-4-1 삭제 확인. 확정되면 onDeleted(상세 닫기 등) 후 5초 Undo Toast. */
export function confirmDeleteEvent(opts: { event: EventRecord; date: string; onDeleted: () => void }): string {
  return openOverlay({
    kind: 'confirm',
    title: '이 일정을 삭제할까요?',
    render: ({ close }) => <DeleteConfirm event={opts.event} date={opts.date} close={close} onDeleted={opts.onDeleted} />,
  });
}
