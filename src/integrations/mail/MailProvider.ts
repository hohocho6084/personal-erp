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
  subscribe(fn: (c: MailConnection) => void): () => void;
  connect(): Promise<void>;
  reauthenticate(): Promise<void>;
  disconnect(): Promise<void>;
  listMessages(): Promise<MailSummary[]>;
  getMessage(id: string): Promise<MailDetail>;
  buildOpenUrl(id: string): string;
}
