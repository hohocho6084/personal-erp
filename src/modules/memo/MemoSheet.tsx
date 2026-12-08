import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useBlocker, useNavigate } from 'react-router';
import { todayStr } from '../../domain/dates';
import {
  dotted, formatDateInput, initialMemoValues, isMemoDirty, parseDotted, toMemoRecord, validateMemo, localIso,
  type MemoFormErrors, type MemoFormValues,
} from '../../domain/memoRules';
import { now } from '../../platform/clock';
import { newId } from '../../platform/ids';
import { openConfirm } from '../../platform/overlay/OverlayHost';
import { db, type MemoRecord } from '../../platform/storage/db';
import { memosRepo } from '../../platform/storage/repositories/memos';
import { showToast } from '../../platform/toast';
import { pushUndo } from '../../platform/undo';
import { Button } from '../../ui/Button';
import { DatePicker } from '../../ui/DatePicker';
import { clearMemoDeleted, markMemoDeleted } from './links/deletedMemos';
import { createLinked } from './links/createLinked';
import { LinkRows } from './links/LinkRows';
import { openLinkPicker } from './links/LinkPicker';
import { openLinkedEvent, openLinkedTransaction } from './links/openLinked';
import { openMemoSheet } from './openMemoSheet';

/** S11 Unsaved Changes 확인 */
export function confirmDiscardMemo(onLeave: () => void, onDismiss?: () => void): string {
  return openConfirm({
    title: '변경사항이 저장되지 않았습니다.',
    message: '수정한 내용을 저장하지 않고 나갈까요?',
    confirmLabel: '저장하지 않고 나가기',
    cancelLabel: '계속 수정',
    onConfirm: onLeave,
    onDismiss,
  });
}

type Mode = 'new' | 'detail' | 'edit';

/** Overlay 층(beforeClose · 제목)과 시트 본문이 공유하는 상태 */
export interface SheetControl {
  readonly mode: Mode;
  readonly dirty: boolean;
  /** New = 닫기 / Edit = Detail 복귀. force 가 아니면 변경이 있을 때 S11 확인을 먼저 한다. */
  cancel: (force?: boolean) => void;
  setTitle: (title: string) => void;
  /** 시트 본문이 현재 Mode · Dirty · 취소 동작을 Overlay 층(beforeClose)에 알린다 */
  sync: (patch: { mode?: Mode; dirty?: boolean; cancel?: (force?: boolean) => void }) => void;
}

type Initial = { mode: 'new'; body?: string; onSaved?: (m: MemoRecord) => void } | { mode: 'detail'; memoId: string };

const field = 'min-h-11 w-full rounded-control border border-ink/30 bg-surface-1 px-3 text-sm md:min-h-9 disabled:opacity-50';
const linkBtn = 'min-h-11 rounded-control border border-ink/30 px-3 text-sm text-ink hover:bg-surface-1 disabled:opacity-50 md:min-h-9';
const area = 'w-full rounded-control border border-ink/30 bg-surface-1 px-3 py-2 text-sm';
const TITLE: Record<Mode, string> = { new: '메모 작성', detail: '메모 상세', edit: '메모 수정' };

export function MemoSheet({ ctl, initial, close }: { ctl: SheetControl; initial: Initial; close: () => void }) {
  const [mode, setModeState] = useState<Mode>(initial.mode);
  const memoId = initial.mode === 'detail' ? initial.memoId : null;
  // undefined = 조회 중, null = 없음(삭제됨)
  const memo = useLiveQuery(async () => (memoId ? ((await db.memos.get(memoId)) ?? null) : null), [memoId]);

  const setMode = (m: Mode) => {
    ctl.sync({ mode: m, dirty: false });
    ctl.setTitle(TITLE[m]);
    setModeState(m);
  };

  useEffect(() => {
    if (memoId && memo === null) close(); // 다른 곳에서 삭제됨
  }, [memoId, memo, close]);

  if (memoId && !memo) return null;

  // [일정으로 만들기] / [지출로 만들기]: 6-2 를 닫고 2-3 / 4-3 을 연다. 저장·취소 어느 쪽이든 6-2 Detail(연결됨 / 변경 없음)로 복귀한다.
  const onCreate = (kind: 'event' | 'expense') => {
    if (!memo) return;
    close();
    createLinked(kind, memo, () => openMemoSheet({ mode: 'detail', memoId: memo.id }));
  };

  if (mode === 'detail' && memo) return <Detail memo={memo} onEdit={() => setMode('edit')} close={close} />;
  return (
    <MemoForm
      key={mode}
      ctl={ctl}
      base={mode === 'edit' ? memo ?? undefined : undefined}
      prefillBody={initial.mode === 'new' ? initial.body : undefined}
      onCreate={onCreate}
      onSaved={(saved) => {
        if (mode === 'new') {
          (initial as Extract<Initial, { mode: 'new' }>).onSaved?.(saved);
          close();
        } else setMode('detail');
      }}
      exit={() => (mode === 'new' ? close() : setMode('detail'))}
    />
  );
}

function Detail({ memo, onEdit, close }: { memo: MemoRecord; onEdit: () => void; close: () => void }) {
  const navigate = useNavigate();
  const label = 'text-slate';

  const remove = async (): Promise<void> => {
    try {
      await memosRepo.remove(memo.id);
    } catch {
      showToast({ message: '메모를 삭제하지 못했습니다.', durationMs: 5000, action: { label: '재시도', onClick: () => remove() } });
      return;
    }
    markMemoDeleted(memo);
    close();
    pushUndo({
      message: '메모가 삭제되었습니다.',
      finalize: () => clearMemoDeleted(memo.id),
      restore: async () => {
        try {
          await memosRepo.save(memo);
          clearMemoDeleted(memo.id);
        } catch {
          showToast({ message: '메모를 되돌리지 못했습니다.' });
        }
      },
    });
  };
  const askDelete = () =>
    openConfirm({
      title: '이 메모를 삭제할까요?',
      message: '연결된 일정과 거래는 삭제되지 않습니다.',
      confirmLabel: '삭제',
      cancelLabel: '취소',
      destructive: true,
      onConfirm: () => void remove(),
    });

  return (
    <div className="flex flex-col gap-4" data-testid="memo-detail">
      <dl className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-3 text-sm">
        <dt className={label}>본문</dt>
        <dd className="whitespace-pre-wrap break-words" data-testid="detail-body">{memo.body}</dd>
        <dt className={label}>설명</dt>
        <dd className={`whitespace-pre-wrap break-words ${memo.description ? '' : 'text-slate'}`}>{memo.description || '설명 없음'}</dd>
        <dt className={label}>할 일로 표시</dt>
        <dd>{memo.isTask ? `ON · ${memo.done ? '완료' : '미완료'}` : 'OFF · 순수 메모'}</dd>
        {memo.isTask && (
          <>
            <dt className={label}>기한</dt>
            <dd>{memo.dueDate ? dotted(memo.dueDate) : '기한 없음'}</dd>
          </>
        )}
        <dt className={label}>연결된 항목</dt>
        <dd>
          <LinkRows
            eventId={memo.linkedEventId}
            txId={memo.linkedTransactionId}
            mode="detail"
            onOpenEvent={(ev) => openLinkedEvent(memo.id, ev, close)}
            onOpenTx={(tx) => openLinkedTransaction(memo.id, tx, close, navigate)}
          />
        </dd>
      </dl>
      {memo.isTask && memo.done && memo.doneAt && <p className="text-xs text-slate">완료 {dotted(memo.doneAt.slice(0, 10))}</p>}
      <div className="sticky bottom-0 flex justify-end gap-2 bg-paper py-2">
        <Button className="min-h-11 md:min-h-9" onClick={onEdit}>
          수정
        </Button>
        <Button variant="secondary" className="min-h-11 md:min-h-9" onClick={askDelete}>
          삭제
        </Button>
      </div>
    </div>
  );
}

/** New / Edit 공용 Form. Dirty = Initial 과 비교(S11). */
function MemoForm({
  ctl, base, prefillBody, onCreate, onSaved, exit,
}: {
  ctl: SheetControl;
  base?: MemoRecord;
  prefillBody?: string;
  onCreate: (kind: 'event' | 'expense') => void;
  onSaved: (m: MemoRecord) => void;
  exit: () => void;
}) {
  const uid = useId();
  const [initialValues] = useState(() => initialMemoValues(base, prefillBody ?? ''));
  const [v, setV] = useState<MemoFormValues>(initialValues);
  const [errors, setErrors] = useState<MemoFormErrors>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const dateBtn = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const [stableId] = useState(() => base?.id ?? newId());

  const dirty = isMemoDirty(initialValues, v);
  const cancel = (force?: boolean) => {
    if (!force && dirty) confirmDiscardMemo(exit);
    else exit();
  };
  useEffect(() => {
    ctl.sync({ dirty, cancel });
  });
  // 다른 Page 이동(브라우저 뒤로가기 포함)도 S11 확인을 거친다
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname);
  const blockedState = blocker.state;
  useEffect(() => {
    if (blockedState !== 'blocked') return;
    confirmDiscardMemo(() => blocker.proceed?.(), () => blocker.reset?.());
  }, [blockedState]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => bodyRef.current?.focus(), []);

  const set = <K extends keyof MemoFormValues>(key: K, value: MemoFormValues[K]) => {
    setV((x) => ({ ...x, [key]: value }));
    if (key === 'body' || key === 'dueDate') setErrors((e) => ({ ...e, [key]: undefined }));
  };
  // ON→OFF 후 다시 ON 이면 기한 없음으로 시작한다
  const setTask = (on: boolean) => setV((x) => ({ ...x, isTask: on, dueDate: on ? (base?.isTask ? initialValues.dueDate : '') : '' }));

  const save = async () => {
    const next = validateMemo(v);
    setErrors(next);
    if (Object.keys(next).length || busy) {
      if (next.body) bodyRef.current?.focus();
      return;
    }
    setBusy(true);
    setFail(false);
    try {
      const record = toMemoRecord(v, { id: stableId, stamp: localIso(now()), base });
      await memosRepo.save(record);
      ctl.sync({ dirty: false });
      onSaved(record);
    } catch {
      setFail(true);
      setBusy(false);
    }
  };
  // 만들기 Action: 변경이 있으면 S11 먼저(폐기 후 진행 · Prefill 은 마지막 저장값)
  const startCreate = (kind: 'event' | 'expense') => {
    if (dirty) confirmDiscardMemo(() => onCreate(kind));
    else onCreate(kind);
  };
  const pickExisting = () =>
    openLinkPicker({
      current: { eventId: v.linkedEventId, transactionId: v.linkedTransactionId },
      onPick: (kind, id) => set(kind === 'event' ? 'linkedEventId' : 'linkedTransactionId', id),
    });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save();
  };

  const dueIso = parseDotted(v.dueDate);
  const err = (key: keyof MemoFormErrors) =>
    errors[key] ? (
      <p id={`${uid}-${key}-err`} className="text-sm text-warning-ink">
        {errors[key]}
      </p>
    ) : null;
  const a11y = (key: keyof MemoFormErrors) => ({
    'aria-invalid': !!errors[key],
    'aria-describedby': errors[key] ? `${uid}-${key}-err` : undefined,
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4" data-testid="memo-form">
      <div className="flex flex-col gap-1">
        <label htmlFor={`${uid}-body`} className="text-sm font-semibold">
          본문 <span aria-hidden="true">*</span>
        </label>
        <textarea
          ref={bodyRef}
          id={`${uid}-body`}
          rows={3}
          value={v.body}
          aria-required="true"
          onChange={(e) => set('body', e.target.value)}
          className={area}
          {...a11y('body')}
        />
        {err('body')}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor={`${uid}-desc`} className="text-sm font-semibold">
          설명
        </label>
        <textarea id={`${uid}-desc`} rows={3} value={v.description} placeholder="설명 추가" onChange={(e) => set('description', e.target.value)} className={area} />
      </div>

      <div className="flex flex-col gap-1">
        <span id={`${uid}-task`} className="text-sm font-semibold">
          할 일로 표시
        </span>
        <div role="radiogroup" aria-labelledby={`${uid}-task`} className="grid w-40 grid-cols-2 gap-1 rounded-control border border-ink/30 p-1">
          {[true, false].map((on) => (
            <button
              key={String(on)}
              type="button"
              role="radio"
              aria-checked={v.isTask === on}
              onClick={() => setTask(on)}
              className={`min-h-11 rounded-control text-sm md:min-h-8 ${v.isTask === on ? 'bg-surface-3 font-semibold text-ink' : 'text-ink hover:bg-surface-1'}`}
            >
              {on ? 'ON' : 'OFF'}
            </button>
          ))}
        </div>
      </div>

      {v.isTask && (
        <div className="flex flex-col gap-1">
          <label htmlFor={`${uid}-due`} className="text-sm font-semibold">
            기한 (선택)
          </label>
          <div className="flex items-center gap-2">
            <input
              id={`${uid}-due`}
              inputMode="numeric"
              autoComplete="off"
              placeholder="YYYY.MM.DD"
              value={v.dueDate}
              onChange={(e) => set('dueDate', formatDateInput(e.target.value))}
              className={`${field} font-mono`}
              {...a11y('dueDate')}
            />
            <button
              ref={dateBtn}
              type="button"
              aria-label="달력 열기"
              aria-expanded={pickerOpen}
              aria-controls={`${uid}-picker`}
              onClick={() => setPickerOpen((o) => !o)}
              className="min-h-11 shrink-0 rounded-control border border-ink/30 px-3 text-sm hover:bg-surface-1 md:min-h-9"
            >
              📅
            </button>
          </div>
          {pickerOpen && (
            <div id={`${uid}-picker`} role="dialog" aria-label="달력" className="rounded-card border border-border bg-paper p-3">
              <DatePicker
                selected={dueIso ?? todayStr()}
                today={todayStr()}
                onSelect={(d) => {
                  set('dueDate', dotted(d));
                  setPickerOpen(false);
                  dateBtn.current?.focus();
                }}
                onToday={() => {
                  set('dueDate', dotted(todayStr()));
                  setPickerOpen(false);
                  dateBtn.current?.focus();
                }}
              />
            </div>
          )}
          {err('dueDate')}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold">연결된 항목</span>
        <LinkRows
          eventId={v.linkedEventId}
          txId={v.linkedTransactionId}
          mode="edit"
          onUnlink={(kind) => set(kind === 'event' ? 'linkedEventId' : 'linkedTransactionId', undefined)}
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={linkBtn} disabled={!base || !!v.linkedEventId} onClick={() => startCreate('event')}>
            일정으로 만들기
          </button>
          <button type="button" className={linkBtn} disabled={!base || !!v.linkedTransactionId} onClick={() => startCreate('expense')}>
            지출로 만들기
          </button>
          <button type="button" className={linkBtn} onClick={pickExisting}>
            기존 항목 연결
          </button>
        </div>
      </div>

      {fail && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-warning-ink">
          <span>메모를 저장하지 못했습니다. 다시 시도해주세요.</span>
          <button type="button" className="min-h-11 rounded-control border border-ink/30 px-3 text-ink hover:bg-surface-1 md:min-h-9" onClick={() => void save()}>
            다시 시도
          </button>
        </div>
      )}
      <div className="sticky bottom-0 flex justify-end gap-2 bg-paper py-2">
        <Button variant="secondary" className="min-h-11 md:min-h-9" onClick={() => cancel()}>
          취소
        </Button>
        <Button type="submit" className="min-h-11 md:min-h-9" disabled={busy}>
          {busy ? '저장 중...' : '저장'}
        </Button>
      </div>
    </form>
  );
}
