import { closeOverlay, openOverlay, useOverlays } from '../../platform/overlay/store';
import type { MemoRecord } from '../../platform/storage/db';
import { confirmDiscardMemo, MemoSheet, type SheetControl } from './MemoSheet';

export type MemoSheetRequest = (
  | {
      mode: 'new';
      /** 한 줄 입력에서 연 경우 본문 Prefill */
      body?: string;
      /** 저장 성공 시에만 호출된다(취소 · 폐기 시 호출되지 않음) */
      onSaved?: (memo: MemoRecord) => void;
    }
  | { mode: 'detail'; memoId: string }
) & {
  /** 호출 Context. 닫힐 때 Focus 를 돌려준다(기본 = 열 때의 Focus 요소) */
  returnTo?: HTMLElement | null;
};

/** 메모 시트(6-2) New / Detail 을 연다. Edit 는 Detail 의 [수정]이 같은 시트에서 전환한다. Desktop Modal / Mobile Sheet. 반환 = Overlay id. */
export function openMemoSheet(req: MemoSheetRequest): string {
  const state = { mode: req.mode as SheetControl['mode'], dirty: false, cancel: (() => {}) as SheetControl['cancel'] };
  const ctl: SheetControl = {
    get mode() {
      return state.mode;
    },
    get dirty() {
      return state.dirty;
    },
    cancel: (force) => state.cancel(force),
    setTitle: (t) => useOverlays.getState().setTitle(id, t),
    sync: (patch) => {
      if (patch.mode) state.mode = patch.mode;
      if (patch.dirty !== undefined) state.dirty = patch.dirty;
      if (patch.cancel) state.cancel = patch.cancel;
    },
  };
  let id = '';
  const forceClose = () => closeOverlay(id, { force: true });
  id = openOverlay({
    kind: 'modal',
    tall: true,
    // 2-4 / 4-1-1 에서 열면 아래 상세를 숨긴다(Popup 위 Popup 금지). 닫으면 그 상세가 그대로 보인다.
    hidesBelow: true,
    title: req.mode === 'new' ? '메모 작성' : '메모 상세',
    returnTo: req.returnTo,
    // ✕ / ESC / Backdrop: 변경이 있으면 S11 확인(나가기 = New 는 닫기, Edit 는 Detail 복귀)
    beforeClose() {
      if (ctl.mode === 'detail' || !ctl.dirty) return true;
      confirmDiscardMemo(() => (ctl.mode === 'new' ? forceClose() : ctl.cancel(true)));
      return false;
    },
    render: () => (
      <MemoSheet
        ctl={ctl}
        initial={req.mode === 'new' ? { mode: 'new', body: req.body, onSaved: req.onSaved } : { mode: 'detail', memoId: req.memoId }}
        close={forceClose}
      />
    ),
  });
  return id;
}
