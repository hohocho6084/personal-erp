import { describe, expect, it } from 'vitest';
import { MockProvider } from '../../src/integrations/mail/MockProvider';
import { NullProvider } from '../../src/integrations/mail/NullProvider';

// 5-1 상태 전이 Matrix: 미연동 → 연결됨 → 동기화 중 → 오류 → 미연동
describe('integrations provider transitions', () => {
  it('Mock: connect / reauthenticate / disconnect 가 상태를 전이하고 구독자에게 알린다', async () => {
    const p = new MockProvider({ connection: 'disconnected' }, false);
    const seen: string[] = [];
    p.subscribe((c) => seen.push(c));
    await p.connect();
    expect(p.getConnection()).toBe('connected');
    p.setState({ connection: 'syncing' });
    p.setState({ connection: 'error' });
    await p.reauthenticate();
    expect(p.getConnection()).toBe('connected');
    await p.disconnect();
    expect(p.getConnection()).toBe('disconnected');
    expect(seen).toEqual(['connected', 'syncing', 'error', 'connected', 'disconnected']);
  });
  it('Null: connect / reauthenticate / disconnect 는 no-op(항상 미연동)', async () => {
    const p = new NullProvider();
    await p.connect();
    await p.reauthenticate();
    await p.disconnect();
    expect(p.getConnection()).toBe('disconnected');
  });
});
