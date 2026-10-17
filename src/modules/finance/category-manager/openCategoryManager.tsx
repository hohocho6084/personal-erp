import { closeOverlay, openOverlay } from '../../../platform/overlay/store';
import { CategoryManager } from './CategoryManager';
import { managerSession } from './managerSession';

/** 카테고리 관리(4-1-3)를 연다. ≥768 중앙 Modal / ≤767 Bottom Sheet(OverlayHost 가 Presentation 결정). 반환 = Overlay id. */
export function openCategoryManager(returnTo?: HTMLElement | null): string {
  const id = openOverlay({
    kind: 'modal',
    title: '카테고리 관리',
    returnTo,
    beforeClose() {
      const s = managerSession.get();
      if (!s || !s.dirty) return true;
      s.warn();
      return false;
    },
    render: () => <CategoryManager onClose={() => closeOverlay(id, { force: true })} />,
  });
  return id;
}
