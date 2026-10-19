import { describe, expect, it } from 'vitest';
import {
  defaultDesktopItems,
  mobileFromDesktop,
  parseStoredLayout,
  resolveDesktop,
  EMPTY_STORED,
} from '../../src/domain/dashboardLayout';

const raw = (o: unknown) => JSON.stringify(o);
const ok = (items: unknown[]) => raw({ schemaVersion: 1, desktop: { items }, mobile: null });

describe('dashboardLayout (Default · 검증 · 모바일 생성)', () => {
  it('저장 없음 = Default 5개 (POL2 C §1)', () => {
    const items = resolveDesktop(parseStoredLayout(null));
    expect(items.map((i) => `${i.id}:${i.size}@${i.x},${i.y}`)).toEqual([
      'timeline:M@0,0',
      'recentMail:M@2,0',
      'categorySpending:L@0,2',
      'upcomingPayments:S@3,2',
      'memo:W@0,4',
    ]);
  });

  it('유효한 저장 Layout 은 그대로 쓴다', () => {
    const s = parseStoredLayout(ok([{ id: 'monthCalendar', size: 'L', x: 0, y: 0 }]));
    expect(resolveDesktop(s)).toEqual([{ id: 'monthCalendar', size: 'L', x: 0, y: 0 }]);
  });

  it('위젯 0개도 유효(빈 Layout)', () => {
    expect(resolveDesktop(parseStoredLayout(ok([])))).toEqual([]);
  });

  it.each([
    ['버전 불일치', raw({ schemaVersion: 2, desktop: { items: [] }, mobile: null })],
    ['깨진 JSON', '{not json'],
    ['없는 위젯 ID', ok([{ id: 'nope', size: 'M', x: 0, y: 0 }])],
    ['지원하지 않는 Size', ok([{ id: 'timeline', size: 'S', x: 0, y: 0 }])],
    ['격자 밖(x+w>4)', ok([{ id: 'timeline', size: 'M', x: 3, y: 0 }])],
    ['음수 좌표', ok([{ id: 'timeline', size: 'M', x: 0, y: -1 }])],
    ['겹침', ok([{ id: 'timeline', size: 'M', x: 0, y: 0 }, { id: 'recentMail', size: 'M', x: 1, y: 1 }])],
    ['중복 Instance', ok([{ id: 'timeline', size: 'M', x: 0, y: 0 }, { id: 'timeline', size: 'M', x: 2, y: 0 }])],
  ])('%s -> Default 복구', (_n, text) => {
    expect(resolveDesktop(parseStoredLayout(text))).toEqual(defaultDesktopItems());
  });

  it('Desktop 만 손상돼도 Mobile 은 유지된다', () => {
    const s = parseStoredLayout(raw({ schemaVersion: 1, desktop: { items: [{ id: 'x' }] }, mobile: { items: [{ id: 'memo', size: 'compact' }] } }));
    expect(s.desktop).toBeNull();
    expect(s.mobile?.items).toEqual([{ id: 'memo', size: 'compact' }]);
  });

  it('Mobile 손상(미지원 Size · 중복) = 미생성(null)', () => {
    expect(parseStoredLayout(raw({ schemaVersion: 1, desktop: null, mobile: { items: [{ id: 'memo', size: 'L' }] } })).mobile).toBeNull();
    expect(
      parseStoredLayout(raw({ schemaVersion: 1, desktop: null, mobile: { items: [{ id: 'memo', size: 'compact' }, { id: 'memo', size: 'standard' }] } })).mobile,
    ).toBeNull();
  });

  it('모바일 최초 생성 = Desktop 순서(행->열) + TD-A05 크기', () => {
    expect(mobileFromDesktop(defaultDesktopItems())).toEqual([
      { id: 'timeline', size: 'standard' },
      { id: 'recentMail', size: 'standard' },
      { id: 'categorySpending', size: 'compact' },
      { id: 'upcomingPayments', size: 'compact' },
      { id: 'memo', size: 'standard' },
    ]);
  });

  it('EMPTY_STORED 는 Default · 미생성', () => {
    expect(EMPTY_STORED.desktop).toBeNull();
    expect(EMPTY_STORED.mobile).toBeNull();
  });
});
