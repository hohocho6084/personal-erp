import type { MailConnection, MailDetail, MailProvider, MailSummary } from './MailProvider';
import { mailFixtures } from './mailFixtures';

// 개발/QA 전용. VITE_MAIL_PROVIDER=mock 또는 Test Hook(__myerp.mail)으로만 활성(TD-D09).
export const MOCK_STORAGE_KEY = 'myerp.dev.mailMock.v1';

export interface MockState {
  connection: MailConnection;
  fixture: string;
  messages?: MailDetail[];
  listError: boolean;
  bodyError: boolean;
  delayMs: number;
}

const DEFAULT: MockState = { connection: 'connected', fixture: 'mail-basic', listError: false, bodyError: false, delayMs: 0 };
const wait = (ms: number) => (ms > 0 ? new Promise<void>((r) => setTimeout(r, ms)) : Promise.resolve());

export class MockProvider implements MailProvider {
  readonly id = 'mock' as const;
  private state: MockState;
  private listeners = new Set<(c: MailConnection) => void>();

  constructor(initial?: Partial<MockState>, private persist = true) {
    this.state = { ...DEFAULT, ...initial };
  }

  static fromStorage(): MockProvider | null {
    try {
      const raw = localStorage.getItem(MOCK_STORAGE_KEY);
      return raw ? new MockProvider(JSON.parse(raw) as Partial<MockState>) : null;
    } catch {
      return null;
    }
  }

  /** 상태를 바꾸고 구독자에게 알린다(연결 상태가 같아도 목록 재조회를 위해 항상 통지) */
  setState(patch: Partial<MockState>): void {
    this.state = { ...this.state, ...patch };
    if (patch.fixture && !patch.messages) this.state.messages = undefined;
    if (this.persist) localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(this.state));
    this.listeners.forEach((fn) => fn(this.state.connection));
  }

  getConnection(): MailConnection {
    return this.state.connection;
  }
  getAccountLabel(): string {
    return 'sample@gmail.com';
  }
  subscribe(fn: (c: MailConnection) => void): () => void {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }
  async connect(): Promise<void> {
    this.setState({ connection: 'connected' });
  }
  async reauthenticate(): Promise<void> {
    this.setState({ connection: 'connected' });
  }
  async disconnect(): Promise<void> {
    this.setState({ connection: 'disconnected' });
  }

  private all(): MailDetail[] {
    return this.state.messages ?? mailFixtures[this.state.fixture] ?? [];
  }
  async listMessages(): Promise<MailSummary[]> {
    await wait(this.state.delayMs);
    if (this.state.listError) throw new Error('mock list error');
    return this.all().map((x) => ({ id: x.id, senderName: x.senderName, subject: x.subject, receivedAt: x.receivedAt, read: x.read, hasAttachment: x.hasAttachment }));
  }
  async getMessage(id: string): Promise<MailDetail> {
    await wait(this.state.delayMs);
    if (this.state.bodyError) throw new Error('mock body error');
    const found = this.all().find((x) => x.id === id);
    if (!found) throw new Error('not found');
    return found;
  }
  buildOpenUrl(id: string): string {
    return `https://mail.google.com/mail/u/0/#inbox/${encodeURIComponent(id)}`;
  }
}
