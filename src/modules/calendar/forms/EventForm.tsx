import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { todayStr, validDateStr } from '../../../domain/dates';
import { useBreakpoint } from '../../../platform/breakpoint';
import { now } from '../../../platform/clock';
import { newId } from '../../../platform/ids';
import { openOverlay } from '../../../platform/overlay/store';
import type { EventRecord } from '../../../platform/storage/db';
import { eventsRepo } from '../../../platform/storage/repositories/events';
import { showToast } from '../../../platform/toast';
import { Button } from '../../../ui/Button';
import { RepeatEditor } from './RepeatEditor';
import { repeatSummary, type RepeatRule } from './repeat';

export interface EventFormProps {
  /** 수정 모드면 기존 일정 */
  event?: EventRecord;
  date?: string;
  time?: string;
  focusDate?: boolean;
  /** Add Prefill 제목(메모에서 만들기) */
  title?: string;
  /** true 면 날짜를 비워서 연다(사용자가 선택) */
  emptyDate?: boolean;
  /** Form 상단 안내 문구 */
  notice?: string;
  onSaved?: (event: EventRecord) => void;
  close: () => void;
}

const field = 'min-h-11 w-full rounded-control border border-ink/30 bg-surface-1 px-3 text-sm md:min-h-9 disabled:opacity-50';

/** 종료 제안값: 시작 + 1시간(자정을 넘으면 제안하지 않는다). */
function suggestEnd(start: string): string {
  if (!/^\d{2}:\d{2}$/.test(start)) return '';
  const [h, m] = start.split(':').map(Number);
  return h + 1 > 23 ? '' : `${String(h + 1).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function EventForm({ event, date, time, focusDate, title: prefillTitle, emptyDate, notice, onSaved, close }: EventFormProps) {
  const uid = useId();
  const { presentation } = useBreakpoint();
  const mobile = presentation === 'mobile';
  const edit = !!event;

  const [title, setTitle] = useState(event?.title ?? prefillTitle ?? '');
  const [day, setDay] = useState(event?.date ?? (emptyDate ? '' : (date ?? todayStr())));
  const [allDay, setAllDay] = useState(event ? event.allDay : false);
  const [start, setStart] = useState(event?.startTime ?? time ?? '');
  const [end, setEnd] = useState(event?.endTime ?? '');
  const [repeat, setRepeat] = useState<RepeatRule | undefined>(event?.repeat);
  const [note, setNote] = useState(event?.note ?? '');
  const [errors, setErrors] = useState<{ title?: string; date?: string; end?: string }>({});
  const [saveError, setSaveError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [repeatOpen, setRepeatOpen] = useState(false);
  const repeatBtn = useRef<HTMLButtonElement>(null);
  const closeRepeat = () => {
    setRepeatOpen(false);
    repeatBtn.current?.focus();
  };

  const titleRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  // 열릴 때 제목(Month에서 1일로 채운 경우는 날짜)으로 Focus
  useEffect(() => {
    (focusDate ? dateRef : titleRef).current?.focus();
  }, [focusDate]);

  const suggestion = !allDay && !end ? suggestEnd(start) : '';

  const validate = () => {
    const next: typeof errors = {};
    if (!title.trim()) next.title = '제목을 입력해 주세요';
    if (!validDateStr(day)) next.date = '날짜를 입력해 주세요';
    if (!allDay && end && (!start || end < start)) next.end = '종료 시간은 시작 시간 이후여야 합니다.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    const timed = !allDay && !!start;
    const stamp = now().toISOString();
    const row: EventRecord = {
      id: event?.id ?? newId(),
      title: title.trim(),
      date: day,
      allDay: !timed,
      startTime: timed ? start : undefined,
      endTime: timed && end ? end : undefined,
      repeat,
      exdates: event?.exdates ?? [],
      note: note.trim() ? note.trim() : undefined,
      createdAt: event?.createdAt ?? stamp,
      updatedAt: stamp,
    };
    setSaving(true);
    try {
      await eventsRepo.save(row);
    } catch {
      setSaveError(true);
      setSaving(false);
      return;
    }
    close();
    showToast({ message: edit ? '일정을 수정했습니다' : '일정을 추가했습니다' });
    onSaved?.(row);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSaveError(false);
    void save();
  };

  const openRepeat = () => {
    if (!mobile) return setRepeatOpen((v) => !v);
    openOverlay({
      kind: 'sheet',
      title: '반복 설정',
      render: ({ close: closeSheet }) => (
        <RepeatEditor
          date={day}
          value={repeat}
          onCancel={closeSheet}
          onApply={(r) => {
            setRepeat(r);
            closeSheet();
          }}
        />
      ),
    });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4" data-testid="event-form">
      {notice && (
        <p className="rounded-control bg-surface-1 p-3 text-sm" data-testid="event-form-notice">
          {notice}
        </p>
      )}
      {saveError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-control bg-warning-wash p-3 text-sm text-warning-ink">
          <span>일정을 저장하지 못했습니다 · 입력한 내용은 그대로 있습니다</span>
          <button type="button" className="min-h-11 underline md:min-h-0" onClick={() => { setSaveError(false); void save(); }}>
            다시 시도
          </button>
        </div>
      )}

      <div className="flex flex-col gap-1">
        <label htmlFor={`${uid}-title`} className="text-sm font-semibold">
          제목 <span aria-hidden="true">*</span>
        </label>
        <input
          id={`${uid}-title`}
          ref={titleRef}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-required="true"
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? `${uid}-title-err` : undefined}
          className={field}
        />
        {errors.title && (
          <p id={`${uid}-title-err`} className="text-sm text-warning-ink">
            {errors.title}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${uid}-date`} className="text-sm font-semibold">
          날짜 <span aria-hidden="true">*</span>
        </label>
        <input
          id={`${uid}-date`}
          ref={dateRef}
          type="date"
          value={day}
          onChange={(e) => setDay(e.target.value)}
          aria-required="true"
          aria-invalid={!!errors.date}
          aria-describedby={errors.date ? `${uid}-date-err` : undefined}
          className={field}
        />
        {errors.date && (
          <p id={`${uid}-date-err`} className="text-sm text-warning-ink">
            {errors.date}
          </p>
        )}
        {edit && event?.repeat && <p className="text-xs">반복 일정은 시리즈 전체에 적용됩니다.</p>}
      </div>

      <label className="flex min-h-11 items-center gap-2 text-sm md:min-h-8">
        <input
          type="checkbox"
          checked={allDay}
          onChange={(e) => {
            setAllDay(e.target.checked);
            if (e.target.checked) {
              setStart('');
              setEnd('');
              setErrors((x) => ({ ...x, end: undefined }));
            }
          }}
        />
        종일
      </label>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${uid}-start`} className="text-sm font-semibold">
            시작
          </label>
          <input
            id={`${uid}-start`}
            type="time"
            value={start}
            disabled={allDay}
            onChange={(e) => setStart(e.target.value)}
            className={field}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${uid}-end`} className="text-sm font-semibold">
            종료 <span className="font-normal">(선택)</span>
          </label>
          <input
            id={`${uid}-end`}
            type="time"
            value={end}
            disabled={allDay}
            onChange={(e) => setEnd(e.target.value)}
            aria-invalid={!!errors.end}
            aria-describedby={errors.end ? `${uid}-end-err` : undefined}
            className={field}
          />
          {suggestion && (
            <button
              type="button"
              data-testid="end-suggestion"
              aria-label={`제안 종료 시간 ${suggestion} 적용`}
              onClick={() => setEnd(suggestion)}
              className="min-h-11 rounded-control border border-dashed border-ink/50 px-2 text-sm text-slate md:min-h-8"
            >
              {suggestion}
            </button>
          )}
        </div>
        {errors.end && (
          <p id={`${uid}-end-err`} className="col-span-2 -mt-2 text-sm text-warning-ink">
            {errors.end}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <span id={`${uid}-repeat-label`} className="text-sm font-semibold">
          반복
        </span>
        <button
          ref={repeatBtn}
          type="button"
          aria-labelledby={`${uid}-repeat-label`}
          aria-describedby={`${uid}-repeat-sum`}
          aria-haspopup="dialog"
          aria-expanded={!mobile ? repeatOpen : undefined}
          onClick={openRepeat}
          className={`${field} text-left`}
        >
          <span id={`${uid}-repeat-sum`}>{repeatSummary(repeat, day)}</span>
        </button>
        {repeatOpen && !mobile && (
          <div role="dialog" aria-label="반복 설정" className="mt-1 rounded-card border border-border bg-paper p-3">
            <RepeatEditor
              date={day}
              value={repeat}
              onCancel={closeRepeat}
              onApply={(r) => {
                setRepeat(r);
                closeRepeat();
              }}
            />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${uid}-note`} className="text-sm font-semibold">
          메모 <span className="font-normal">(선택)</span>
        </label>
        <textarea
          id={`${uid}-note`}
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-control border border-ink/30 bg-surface-1 p-3 text-sm"
        />
      </div>

      <div className="sticky bottom-0 -mx-1 flex justify-end gap-2 bg-paper px-1 py-2">
        <Button variant="secondary" className="min-h-11 md:min-h-9" onClick={close}>
          취소
        </Button>
        <Button type="submit" className="min-h-11 md:min-h-9" disabled={saving}>
          저장
        </Button>
      </div>
    </form>
  );
}
