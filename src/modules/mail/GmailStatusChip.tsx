import { Link } from 'react-router';
import type { MailConnection } from '../../integrations/mail';

// MAIL1 State I: 아이콘 모양 + 텍스트(색 단독 구분 아님). 클릭 → 5-1
export const CHIP: Record<MailConnection, { icon: string; text: string }> = {
  disconnected: { icon: '○', text: 'Gmail · 미연동' },
  connected: { icon: '●', text: 'Gmail · 연결됨' },
  syncing: { icon: '↻', text: 'Gmail · 동기화 중' },
  error: { icon: '⚠', text: 'Gmail · 연동 오류' },
};

export function GmailStatusChip({ connection }: { connection: MailConnection }) {
  const c = CHIP[connection];
  return (
    <Link
      to="/settings/integrations"
      data-testid="gmail-chip"
      data-connection={connection}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-ink/30 bg-surface-1 px-3 text-sm text-ink hover:bg-surface-1 md:min-h-9"
    >
      <span aria-hidden="true">{c.icon}</span>{' '}
      {c.text} <span aria-hidden="true">›</span>
    </Link>
  );
}
