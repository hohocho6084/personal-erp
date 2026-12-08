import { NavLink } from 'react-router';
import { openQuickAddSheet } from '../../modules/quickadd';
import { openOverlay } from '../../platform/overlay/store';
import { MoreSheetContent } from './MoreSheet';

const link = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 flex-1 flex-col items-center justify-center text-xs ${isActive ? 'bg-badge font-semibold text-badge-ink' : 'text-slate'}`;

/** Mobile(<=767) Bottom Nav: 대시보드 · 캘린더 · ＋ · 가계부 · 더보기 */
export function BottomNav() {
  return (
    <nav aria-label="하단 메뉴" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-paper">
      <NavLink to="/" end className={link}>
        <span aria-hidden="true">▦</span>대시보드
      </NavLink>
      <NavLink to="/calendar" className={link}>
        <span aria-hidden="true">▤</span>캘린더
      </NavLink>
      <button
        type="button"
        aria-label="빠른 등록"
        className="min-h-11 flex-1 text-xl text-ink"
        onClick={(e) => openQuickAddSheet(e.currentTarget)}
      >
        ＋
      </button>
      <NavLink to="/finance" className={link}>
        <span aria-hidden="true">₩</span>가계부
      </NavLink>
      <button
        type="button"
        className="min-h-11 flex-1 text-xs text-text"
        onClick={() =>
          openOverlay({
            kind: 'sheet',
            title: '더보기',
            render: ({ close }) => <MoreSheetContent onSelect={close} />,
          })
        }
      >
        <span aria-hidden="true">⋯</span>
        <br />
        더보기
      </button>
    </nav>
  );
}
