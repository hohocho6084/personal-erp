// Mail Adapter 경계 (TD §10). 타입만 정의한다. Gmail API/OAuth 코드는 만들지 않는다.
export type MailConnection = 'disconnected' | 'connected' | 'syncing' | 'error';

export interface MailSummary {
  id: string;
  senderName: string;
  subject: string;
  receivedAt: string;
  read: boolean;
  hasAttachment: boolean;
}

export interface MailDetail extends MailSummary {
  senderAddress: string;
  bodyText: string;
}

export interface MailProvider {
  readonly id: 'null' | 'mock' | 'gmail';
  getConnection(): MailConnection;
  /** 연결됨 표시용 계정(없으면 생략). 실제 Gmail Provider 에서 채운다 */
  getAccountLabel?(): string | undefined;
  subscribe(fn: (c: MailConnection) => void): () => void;
  connect(): Promise<void>;
  reauthenticate(): Promise<void>;
  disconnect(): Promise<void>;
  listMessages(): Promise<MailSummary[]>;
  getMessage(id: string): Promise<MailDetail>;
  buildOpenUrl(id: string): string;
}
