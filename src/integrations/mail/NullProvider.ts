import type { MailConnection, MailDetail, MailProvider, MailSummary } from './MailProvider';

// v1 기본 Provider. 항상 "미연동"이며 네트워크 호출이 없다(TD-D09 · TD-A06: connect 등은 no-op).
export class NullProvider implements MailProvider {
  readonly id = 'null' as const;
  getConnection(): MailConnection {
    return 'disconnected';
  }
  subscribe(): () => void {
    return () => {};
  }
  async connect(): Promise<void> {}
  async reauthenticate(): Promise<void> {}
  async disconnect(): Promise<void> {}
  async listMessages(): Promise<MailSummary[]> {
    return [];
  }
  async getMessage(): Promise<MailDetail> {
    throw new Error('mail not connected');
  }
  buildOpenUrl(): string {
    return '#';
  }
}
