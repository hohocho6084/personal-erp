import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { WEEKDAY_KO, validDateStr, weekdayOf } from '../../../domain/dates';
import { Button } from '../../../ui/Button';
import { WEEK_ORDER, type RepeatRule } from './repeat';

const OPTIONS: { value: RepeatRule['freq'] | 'none'; label: string }[] = [
  { value: 'none', label: '반복 안 함' },
  { value: 'daily', label: '매일' },
  { value: 'weekly', label: '매주' },
  { value: 'monthly', label: '매월 (같은 날짜)' },
  { value: 'yearly', label: '매년' },
];

/** 2-3-1 반복 설정 본문. Desktop은 Popover(Form 안 패널), Mobile은 Sheet가 이 컴포넌트를 담는다. */
export function RepeatEditor({
  date,
  value,
  onApply,
  onCancel,
}: {
  date: string;
  value: RepeatRule | undefined;
  onApply: (rule: RepeatRule | undefined) => void;
  onCancel: () => void;
}) {
  const uid = useId();
  const [freq, setFreq] = useState<RepeatRule['freq'] | 'none'>(value?.freq ?? 'none');
  const [days, setDays] = useState<number[]>(value?.weekdays?.length ? value.weekdays : [weekdayOf(date)]);
  const [endMode, setEndMode] = useState<'never' | 'date'>(value?.until ? 'date' : 'never');
  const [until, setUntil] = useState(value?.until ?? '');
  const [error, setError] = useState('');
  const root = useRef<HTMLDivElement>(null);
  // 열리면 선택된 옵션으로 Focus(ESC 가 이 안에서 처리되도록)
  useEffect(() => {
    root.current?.querySelector<HTMLElement>('input:checked')?.focus();
  }, []);

  const apply = () => {
    if (freq === 'none') return onApply(undefined);
    let end: string | undefined;
    if (endMode === 'date') {
      const v = validDateStr(until);
      if (!v) return setError('종료일을 입력해 주세요.');
      if (v < date) return setError('종료일은 일정 날짜 이후여야 합니다.');
      end = v;
    }
    const rule: RepeatRule = { freq };
    if (freq === 'weekly') rule.weekdays = days.length ? [...days].sort((a, b) => a - b) : [weekdayOf(date)];
    if (end) rule.until = end;
    onApply(rule);
  };

  // Popover 안에서 ESC 는 Popover 만 닫고 Form 은 유지한다.
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onCancel();
    }
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- ESC 위임 전용(자식 컨트롤이 실제 조작 대상)
    <div ref={root} role="group" aria-label="반복 설정 옵션" onKeyDown={onKey} className="flex flex-col gap-4 text-sm">
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 font-semibold">반복</legend>
        {OPTIONS.map((o) => (
          <label key={o.value} className="flex min-h-11 items-center gap-2 md:min-h-8">
            <input type="radio" name={`${uid}-freq`} checked={freq === o.value} onChange={() => setFreq(o.value)} />
            {o.label}
          </label>
        ))}
      </fieldset>

      {freq === 'weekly' && (
        <fieldset>
          <legend className="mb-1 font-semibold">요일</legend>
          <div className="flex flex-wrap gap-1">
            {WEEK_ORDER.map((w) => (
              <button
                key={w}
                type="button"
                aria-pressed={days.includes(w)}
                onClick={() => setDays((cur) => (cur.includes(w) ? cur.filter((x) => x !== w) : [...cur, w]))}
                className={`size-11 rounded-control border border-ink/30 md:size-8 ${days.includes(w) ? 'bg-surface-3 font-semibold text-ink' : ''}`}
              >
                {WEEKDAY_KO[w]}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {freq !== 'none' && (
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 font-semibold">반복 종료</legend>
          <label className="flex min-h-11 items-center gap-2 md:min-h-8">
            <input type="radio" name={`${uid}-end`} checked={endMode === 'never'} onChange={() => setEndMode('never')} />
            없음
          </label>
          <label className="flex min-h-11 items-center gap-2 md:min-h-8">
            <input type="radio" name={`${uid}-end`} checked={endMode === 'date'} onChange={() => setEndMode('date')} />
            날짜 지정
            <input
              type="date"
              aria-label="반복 종료일"
              value={until}
              disabled={endMode !== 'date'}
              onChange={(e) => setUntil(e.target.value)}
              className="min-h-9 rounded-control border border-ink/30 px-2"
            />
          </label>
          {error && (
            <p role="alert" className="text-warning-ink">
              {error}
            </p>
          )}
        </fieldset>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="secondary" className="min-h-11 md:min-h-9" onClick={onCancel}>
          취소
        </Button>
        <Button className="min-h-11 md:min-h-9" onClick={apply}>
          적용
        </Button>
      </div>
    </div>
  );
}
