import { mobileFromDesktop, resolveDesktop, type MobileItem } from '../../../domain/dashboardLayout';
import { SIZE_NAME, WIDGETS, type DesktopSize, type WidgetId } from '../../../domain/widgetRegistry';
import { addAtCell, addFirstFit, addMobileBottom, footprintLabel } from '../../../domain/widgetDrawer';
import { useDashboardLayout } from '../../../platform/storage/dashboardLayoutStore';
import { useDrawerStore } from './drawerStore';

// 추가 = 즉시 저장(POL2 §14) + aria-live 안내(TD §13.2) + 잠시 강조. 항상 Store 의 최신 값을 읽는다.
const layoutStore = () => useDashboardLayout.getState();
const desktopNow = () => resolveDesktop(layoutStore().stored);
const mobileNow = (): MobileItem[] => layoutStore().stored.mobile?.items ?? mobileFromDesktop(desktopNow());
const done = (id: WidgetId, text: string) => {
  const d = useDrawerStore.getState();
  d.announce(text);
  d.flash(id);
};
const label = (id: WidgetId, size: DesktopSize) => `${WIDGETS[id].name} 위젯을 ${SIZE_NAME[size]} 크기(${footprintLabel(id, size)})로 추가했습니다.`;

/** Drag Add: 놓은 칸에 생성 */
export function addDesktopAt(id: WidgetId, size: DesktopSize, x: number, y: number): boolean {
  const before = desktopNow();
  if (before.some((i) => i.id === id)) return false;
  layoutStore().setDesktop(addAtCell(before, id, size, x, y));
  done(id, label(id, size));
  return true;
}

/** Click Add (접근성 보조): 첫 유효 슬롯 */
export function addDesktopClick(id: WidgetId, size: DesktopSize): boolean {
  const before = desktopNow();
  if (before.some((i) => i.id === id)) return false;
  layoutStore().setDesktop(addFirstFit(before, id, size).layout);
  done(id, label(id, size));
  return true;
}

/** Mobile Click Add: 맨 아래 Standard */
export function addMobileClick(id: WidgetId): boolean {
  const before = mobileNow();
  if (before.some((i) => i.id === id)) return false;
  layoutStore().setMobile(addMobileBottom(before, id));
  done(id, `${WIDGETS[id].name} 위젯을 맨 아래에 추가했습니다.`);
  return true;
}
