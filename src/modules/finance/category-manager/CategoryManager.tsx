import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DEFAULT_CATEGORIES } from '../../../domain/categories';
import { db, type CategoryRecord } from '../../../platform/storage/db';
import { categoriesRepo, validateCategoryName } from '../../../platform/storage/repositories/categories';
import { Button } from '../../../ui/Button';
import { managerSession } from './managerSession';

type Mode =
  | { k: 'idle' }
  | { k: 'add'; value: string; err: string | null }
  | { k: 'edit'; id: string; orig: string; value: string; err: string | null; confirm: boolean }
  | { k: 'delete'; id: string; name: string; inUse: boolean };

const MSG = { empty: '카테고리명을 입력해주세요.', duplicate: '이미 존재하는 카테고리입니다.' };
const SAVE_FAIL = '저장하지 못했습니다. 잠시 후 다시 시도해 주세요.';
const input = 'min-h-11 w-full rounded-control border border-ink/30 bg-canvas px-3 text-sm md:min-h-9';
const ghost = 'min-h-11 rounded-control border border-ink/30 px-3 text-sm text-ink hover:bg-surface-1 disabled:opacity-40 md:min-h-9';

/** 4-1-3 카테고리 관리. 모든 확인 · 오류 · 경고는 이 안에서 Inline, 한 번에 하나의 작업만 활성. */
export function CategoryManager({ onClose }: { onClose: () => void }) {
  const mine = useLiveQuery(() => db.categories.toArray(), []);
  const [mode, setMode] = useState<Mode>({ k: 'idle' });
  const [warning, setWarning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const dirty = (mode.k === 'add' && mode.value !== '') || (mode.k === 'edit' && mode.value !== mode.orig);
  useEffect(() => {
    managerSession.set({ dirty, warn: () => setWarning(true) });
  }, [dirty]);
  useEffect(() => () => managerSession.set(null), []);
  useEffect(() => {
    if (mode.k === 'add' || (mode.k === 'edit' && !mode.confirm)) inputRef.current?.focus();
  }, [mode.k, mode.k === 'edit' ? mode.confirm : false]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!mine) return null;
  const list = [...mine].sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  const working = mode.k !== 'idle';
  const idle = () => {
    setMode({ k: 'idle' });
    setFail(false);
    setWarning(false);
  };

  // 쓰기 공통: 실패하면 Inline 오류, 성공하면 Initial 작업 상태로
  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setFail(false);
    try {
      await job();
      idle();
    } catch {
      setFail(true);
    } finally {
      setBusy(false);
    }
  };

  const submitAdd = (e: FormEvent) => {
    e.preventDefault();
    if (mode.k !== 'add') return;
    const err = validateCategoryName(mode.value, list);
    if (err) return setMode({ ...mode, err: MSG[err] });
    void run(async () => void (await categoriesRepo.add(mode.value)));
  };

  const submitEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode.k !== 'edit' || mode.value === mode.orig || busy) return;
    const err = validateCategoryName(mode.value, list, mode.id);
    if (err) return setMode({ ...mode, err: MSG[err] });
    if ((await categoriesRepo.usageCount(mode.id)) > 0) return setMode({ ...mode, confirm: true });
    void run(() => categoriesRepo.rename(mode.id, mode.value));
  };

  const startDelete = async (c: CategoryRecord) => {
    const inUse = (await categoriesRepo.usageCount(c.id)) > 0;
    setMode({ k: 'delete', id: c.id, name: c.name, inUse });
  };

  const rowBody = (c: CategoryRecord) => {
    if (mode.k === 'edit' && mode.id === c.id) {
      if (mode.confirm)
        return (
          <div data-testid="rename-confirm" className="flex flex-col gap-2">
            <p className="text-sm">
              {mode.orig} → {mode.value.trim()}로 변경하면
              <br />
              과거 거래 내역의 카테고리도 함께 변경됩니다.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className={ghost} onClick={() => setMode({ ...mode, confirm: false })}>
                취소
              </button>
              <Button className="min-h-11 md:min-h-9" disabled={busy} onClick={() => void run(() => categoriesRepo.rename(mode.id, mode.value))}>
                변경
              </Button>
            </div>
          </div>
        );
      return (
        <form onSubmit={(e) => void submitEdit(e)} className="flex flex-col gap-2" data-testid="edit-form">
          <input
            ref={inputRef}
            aria-label="카테고리명"
            aria-invalid={!!mode.err}
            className={input}
            value={mode.value}
            onChange={(e) => setMode({ ...mode, value: e.target.value, err: null })}
          />
          {mode.err && (
            <p role="alert" className="text-xs text-warning-ink">
              {mode.err}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" className={ghost} onClick={idle}>
              취소
            </button>
            <Button type="submit" className="min-h-11 md:min-h-9" disabled={busy || mode.value === mode.orig}>
              저장
            </Button>
          </div>
        </form>
      );
    }
    return (
      <div className="flex items-center justify-between gap-2">
        <span className="break-words text-sm">{c.name}</span>
        <div className="flex gap-1">
          <button type="button" className={ghost} disabled={working} aria-label={`${c.name} 수정`} onClick={() => setMode({ k: 'edit', id: c.id, orig: c.name, value: c.name, err: null, confirm: false })}>
            수정
          </button>
          <button type="button" className={ghost} disabled={working} aria-label={`${c.name} 삭제`} onClick={() => void startDelete(c)}>
            삭제
          </button>
        </div>
      </div>
    );
  };

  const deleteNotice = (c: CategoryRecord) => {
    if (mode.k !== 'delete' || mode.id !== c.id) return null;
    if (mode.inUse)
      return (
        <div role="alert" data-testid="delete-blocked" className="mt-2 flex flex-col gap-2 rounded-control bg-surface-1 p-3 text-sm">
          <p>
            이 카테고리를 사용 중인 거래가 있습니다.
            <br />
            다른 카테고리로 변경한 후 삭제해주세요.
          </p>
          <div className="flex justify-end">
            <Button className="min-h-11 md:min-h-9" onClick={idle}>
              확인
            </Button>
          </div>
        </div>
      );
    return (
      <div role="alert" data-testid="delete-confirm" className="mt-2 flex flex-col gap-2 rounded-control bg-surface-1 p-3 text-sm">
        <p>
          {mode.name} 카테고리를 삭제할까요?
          <br />
          삭제한 카테고리는 복구할 수 없습니다.
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" className={ghost} onClick={idle}>
            취소
          </button>
          <Button
            className="min-h-11 md:min-h-9"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                // 확인하는 사이 거래가 생겼을 수 있다 → Repository 가 다시 검사
                if ((await categoriesRepo.remove(mode.id)) === 'in-use') {
                  setMode({ ...mode, inUse: true });
                  throw new Error('in-use');
                }
              }).then(() => setFail(false))
            }
          >
            삭제
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div data-testid="category-manager" className="flex flex-col gap-5">
      {warning && (
        <div role="alert" data-testid="manager-unsaved" className="flex flex-col gap-2 rounded-control bg-warning-wash p-3 text-sm text-warning-ink">
          <p>
            저장하지 않은 변경사항이 있습니다.
            <br />
            변경사항을 버리고 닫을까요?
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className={ghost} onClick={() => setWarning(false)}>
              계속 수정
            </button>
            <Button className="min-h-11 md:min-h-9" onClick={onClose}>
              저장하지 않고 닫기
            </Button>
          </div>
        </div>
      )}
      {fail && (
        <p role="alert" className="rounded-control bg-warning-wash p-3 text-sm text-warning-ink">
          {SAVE_FAIL}
        </p>
      )}

      <section aria-label="기본 카테고리">
        <h3 className="mb-2 text-xs font-semibold text-text/70">기본 카테고리</h3>
        <ul className="flex flex-wrap gap-2">
          {DEFAULT_CATEGORIES.map((c) => (
            <li key={c.id} className="rounded-control border border-border px-2 py-1 text-sm">
              {c.name}
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="내 카테고리" className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold text-text/70">내 카테고리</h3>
        {list.length === 0 && mode.k !== 'add' && (
          <p data-testid="manager-empty" className="py-3 text-center text-sm">
            아직 추가한 카테고리가 없습니다.
          </p>
        )}
        <ul className="flex flex-col">
          {list.map((c) => (
            <li key={c.id} className="border-b border-dotted border-border py-2">
              {rowBody(c)}
              {deleteNotice(c)}
            </li>
          ))}
        </ul>
        {mode.k === 'add' ? (
          <form onSubmit={submitAdd} className="flex flex-col gap-2" data-testid="add-form">
            <input
              ref={inputRef}
              aria-label="새 카테고리명"
              aria-invalid={!!mode.err}
              placeholder="카테고리명"
              className={input}
              value={mode.value}
              onChange={(e) => setMode({ ...mode, value: e.target.value, err: null })}
            />
            {mode.err && (
              <p role="alert" className="text-xs text-warning-ink">
                {mode.err}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" className={ghost} onClick={idle}>
                취소
              </button>
              <Button type="submit" className="min-h-11 md:min-h-9" disabled={busy}>
                추가
              </Button>
            </div>
          </form>
        ) : (
          <button type="button" className={ghost} disabled={working} onClick={() => setMode({ k: 'add', value: '', err: null })}>
            + 새 카테고리 추가
          </button>
        )}
      </section>
    </div>
  );
}
