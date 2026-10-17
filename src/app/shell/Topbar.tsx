import { NotificationBell } from '../../modules/notifications';
import { QuickAddButton } from '../../modules/quickadd';
import { IconButton } from '../../ui/Button';

/** 통합 검색 · 알림 자리(검색 연결은 DEV-G-04) · 빠른 등록. */
export function Topbar({ mobile, title }: { mobile: boolean; title: string }) {
  if (mobile) {
    return (
      <header className="flex items-center justify-between border-b border-border px-4 py-2">
        <span className="font-serif text-lg font-light text-ink">{title}</span>
        <div className="flex">
          <IconButton label="통합 검색">⌕</IconButton>
          <NotificationBell />
        </div>
      </header>
    );
  }
  return (
    <header className="flex items-center gap-3 border-b border-border px-6 py-3">
      <input
        type="search"
        aria-label="통합 검색"
        placeholder="일정 · 메일 · 지출 검색"
        className="min-h-9 flex-1 rounded-control border border-border bg-canvas px-3 text-sm"
      />
      <NotificationBell />
      <QuickAddButton />
    </header>
  );
}
