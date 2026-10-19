import {
  mobileFromDesktop,
  moveBy,
  moveMobile,
  placeAt,
  removeMobile,
  removeWidget,
  resize,
  resizeMobile,
  resolveDesktop,
  type MobileItem,
  type MobileMove,
} from '../../../domain/dashboardLayout';
import { SIZE_NAME, WIDGETS, footprintOf, type DesktopSize, type MobileSize, type WidgetId } from '../../../domain/widgetRegistry';
import { useDashboardLayout } from '../../../platform/storage/dashboardLayoutStore';
import { pushUndo } from '../../../platform/undo';
import { useDashboardUi } from './editStore';

// 편집 조작 = 즉시 저장(POL2 §14) + aria-live 안내(TD §13.2). 항상 Store 의 최신 값을 읽는다.
const store = () => useDashboardLayout.getState();
const say = (m: string) => useDashboardUi.getState().announce(m);
const name = (id: WidgetId) => WIDGETS[id].name;
export const MOBILE_SIZE_NAME: Record<MobileSize, string> = { compact: '간단히 보기 (Compact)', standard: '자세히 보기 (Standard)' };

const desktopNow = () => resolveDesktop(store().stored);
const mobileNow = (): MobileItem[] => store().stored.mobile?.items ?? mobileFromDesktop(desktopNow());
const where = (id: WidgetId) => {
  const it = desktopNow().find((i) => i.id === id);
  return it ? `${it.y + 1}행 ${it.x + 1}열` : '';
};

export function dropDesktop(id: WidgetId, x: number, y: number): void {
  const cur = desktopNow().find((i) => i.id === id);
  if (!cur) return;
  store().setDesktop(placeAt(desktopNow(), id, cur.size, x, y));
  say(`${name(id)} 위젯을 ${where(id)}로 옮겼습니다.`);
}

export function moveDesktop(id: WidgetId, dx: number, dy: number): void {
  const before = desktopNow();
  const next = moveBy(before, id, dx, dy);
  if (JSON.stringify(next) === JSON.stringify(before)) {
    say(`${name(id)} 위젯은 그 방향으로 더 이동할 수 없습니다.`);
    return;
  }
  store().setDesktop(next);
  say(`${name(id)} 위젯을 ${where(id)}로 옮겼습니다.`);
}

export function resizeDesktop(id: WidgetId, size: DesktopSize): void {
  const cur = desktopNow().find((i) => i.id === id);
  const fp = footprintOf(id, size);
  if (!cur || cur.size === size || !fp) return;
  store().setDesktop(resize(desktopNow(), id, size));
  say(`${name(id)} 위젯 크기를 ${SIZE_NAME[size]} ${fp.w}×${fp.h}로 바꿨습니다.`);
}

/** 제거 = 숨김(데이터 유지). 5초 Undo 는 직전 Layout 을 그대로 복원한다. */
export function removeDesktopWidget(id: WidgetId): void {
  const prev = store().stored.desktop;
  store().setDesktop(removeWidget(desktopNow(), id));
  say(`${name(id)} 위젯을 대시보드에서 제거했습니다.`);
  pushUndo({
    message: '대시보드에서 제거했습니다',
    restore: () => {
      store().setDesktop(prev ? prev.items : null);
      say(`${name(id)} 위젯을 원래 위치로 되돌렸습니다.`);
    },
  });
}

export function removeMobileWidget(id: WidgetId): void {
  const prev = mobileNow();
  store().setMobile(removeMobile(prev, id));
  say(`${name(id)} 위젯을 대시보드에서 제거했습니다.`);
  pushUndo({
    message: '대시보드에서 제거했습니다',
    restore: () => {
      store().setMobile(prev);
      say(`${name(id)} 위젯을 원래 위치로 되돌렸습니다.`);
    },
  });
}

export function resizeMobileWidget(id: WidgetId, size: MobileSize): void {
  const cur = mobileNow().find((i) => i.id === id);
  if (!cur || cur.size === size) return;
  store().setMobile(resizeMobile(mobileNow(), id, size));
  say(`${name(id)} 위젯을 ${MOBILE_SIZE_NAME[size]}로 바꿨습니다.`);
}

export function moveMobileWidget(id: WidgetId, move: MobileMove): void {
  store().setMobile(moveMobile(mobileNow(), id, move));
  say(`${name(id)} 위젯을 ${mobileNow().findIndex((i) => i.id === id) + 1}번째로 옮겼습니다.`);
}

export function setMobileOrder(items: MobileItem[], id: WidgetId): void {
  store().setMobile(items);
  say(`${name(id)} 위젯을 ${items.findIndex((i) => i.id === id) + 1}번째로 옮겼습니다.`);
}

/** [기본값으로 초기화] 확정 후. 해당 Device Layout 만 Default 로, 직전 Layout 은 5초 Undo. */
export function resetToDefault(device: 'desktop' | 'mobile'): void {
  const prevDesktop = store().stored.desktop;
  const prevMobile = mobileNow();
  store().resetDevice(device);
  say('대시보드 배치를 기본값으로 되돌렸습니다.');
  pushUndo({
    message: '기본값으로 되돌렸습니다.',
    restore: () => {
      if (device === 'desktop') store().setDesktop(prevDesktop ? prevDesktop.items : null);
      else store().setMobile(prevMobile);
      say('직전 배치를 복원했습니다.');
    },
  });
}
