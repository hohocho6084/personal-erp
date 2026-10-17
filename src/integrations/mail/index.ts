import type { MailProvider } from './MailProvider';
import { NullProvider } from './NullProvider';

export type { MailConnection, MailDetail, MailProvider, MailSummary } from './MailProvider';

// UI/Dashboard/검색/설정은 getMailProvider() 만 사용한다(TD §10). 기본 = NullProvider(미연동).
let current: MailProvider = new NullProvider();
let unsubCurrent: (() => void) | null = null;
const changeListeners = new Set<() => void>();
const notify = () => changeListeners.forEach((fn) => fn());

export function getMailProvider(): MailProvider {
  return current;
}

/** 개발/QA 전용 교체 지점(MockProvider 활성). 운영 경로에서는 호출되지 않는다. */
export function setMailProvider(p: MailProvider): void {
  unsubCurrent?.();
  current = p;
  unsubCurrent = p.subscribe(notify);
  notify();
}

/** Provider 교체 · 연결 상태 변경 · Mock 상태 변경을 모두 알린다. */
export function subscribeMailChanges(fn: () => void): () => void {
  changeListeners.add(fn);
  return () => void changeListeners.delete(fn);
}

/** 앱 시작 시 한 번. 운영 빌드에서는 이 분기 전체가 제거되어 Mock 이 번들에 들어가지 않는다. */
export async function initMailProvider(): Promise<void> {
  if (import.meta.env.DEV || import.meta.env.VITE_MAIL_PROVIDER === 'mock') {
    const { MockProvider } = await import('./MockProvider');
    const restored = MockProvider.fromStorage();
    if (restored) setMailProvider(restored);
    else if (import.meta.env.VITE_MAIL_PROVIDER === 'mock') setMailProvider(new MockProvider());
  }
}
