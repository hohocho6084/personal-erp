import { beforeEach, describe, expect, it } from 'vitest';
import { getMailProvider, setMailProvider } from '../../src/integrations/mail';
import { MockProvider } from '../../src/integrations/mail/MockProvider';
import { NullProvider } from '../../src/integrations/mail/NullProvider';

beforeEach(() => {
  localStorage.clear();
  setMailProvider(new NullProvider());
});

describe('NullProvider (기본 = 미연동)', () => {
  it('항상 disconnected, no-op, 빈 목록', async () => {
    const p = getMailProvider();
    expect(p.id).toBe('null');
    await p.connect();
    expect(p.getConnection()).toBe('disconnected');
    expect(await p.listMessages()).toEqual([]);
    await expect(p.getMessage('x')).rejects.toThrow();
  });
});

describe('MockProvider 계약', () => {
  it('상태 전이와 구독 통지', async () => {
    const p = new MockProvider({ connection: 'disconnected' });
    const seen: string[] = [];
    const off = p.subscribe((c) => seen.push(c));
    await p.connect();
    p.setState({ connection: 'syncing' });
    p.setState({ connection: 'error' });
    await p.reauthenticate();
    await p.disconnect();
    off();
    p.setState({ connection: 'connected' });
    expect(seen).toEqual(['connected', 'syncing', 'error', 'connected', 'disconnected']);
  });
  it('오류 전파', async () => {
    const p = new MockProvider({ listError: true, bodyError: true });
    await expect(p.listMessages()).rejects.toThrow();
    await expect(p.getMessage('m-card')).rejects.toThrow();
    p.setState({ listError: false, bodyError: false });
    expect((await p.listMessages()).length).toBeGreaterThan(0);
    expect((await p.getMessage('m-card')).bodyText).toBeTruthy();
  });
  it('목록 요약에는 본문이 없다 / buildOpenUrl', async () => {
    const p = new MockProvider();
    const [first] = await p.listMessages();
    expect('bodyText' in first).toBe(false);
    expect(p.buildOpenUrl('m-card')).toContain('m-card');
  });
  it('setMailProvider 교체 시 변경 통지', () => {
    let n = 0;
    const off = (async () => (await import('../../src/integrations/mail')).subscribeMailChanges(() => n++))();
    return off.then((u) => {
      setMailProvider(new MockProvider());
      u();
      expect(n).toBe(1);
      expect(getMailProvider().id).toBe('mock');
    });
  });
});
