import { useLocation, useNavigate } from 'react-router';
import { SearchBox, type SearchFrom } from '../../modules/search';
import { NotificationBell } from '../../modules/notifications';
import { QuickAddButton } from '../../modules/quickadd';
import { IconButton } from '../../ui/Button';

/** 통합 검색 · 알림 · 빠른 등록. Mobile 은 검색 아이콘 -> 결과 Page(헤더에 검색 입력). */
export function Topbar({ mobile, title }: { mobile: boolean; title: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  if (mobile) {
    return (
      <header className="flex items-center justify-between border-b border-border px-4 py-2">
        <span className="font-serif text-lg font-light text-ink">{title}</span>
        <div className="flex">
          <IconButton
            label="통합 검색"
            className="size-11"
            onClick={() => {
              if (location.pathname === '/search') return;
              navigate('/search', { state: { searchFrom: `${location.pathname}${location.search}` } satisfies SearchFrom });
            }}
          >
            ⌕
          </IconButton>
          <NotificationBell />
        </div>
      </header>
    );
  }
  return (
    <header className="flex items-center gap-3 border-b border-border px-6 py-3">
      <SearchBox />
      <NotificationBell />
      <QuickAddButton />
    </header>
  );
}
