import { describe, expect, it } from 'vitest';
import {
  addWidget,
  compact,
  defaultDesktopItems,
  firstFit,
  isValidDesktop,
  moveBy,
  moveMobile,
  placeAt,
  previewDrop,
  previewResize,
  removeMobile,
  removeWidget,
  reorderMobile,
  resize,
  resizeMobile,
  snapSize,
  type DesktopItem,
} from '../../src/domain/dashboardLayout';
import { WIDGETS, WIDGET_IDS, type DesktopSize, type WidgetId } from '../../src/domain/widgetRegistry';

const fmt = (l: DesktopItem[]) => l.map((i) => `${i.id}:${i.size}@${i.x},${i.y}`);
const w = (id: WidgetId, size: DesktopSize, x: number, y: number): DesktopItem => ({ id, size, x, y });
const at = (l: DesktopItem[], id: WidgetId) => l.find((i) => i.id === id)!;

describe('Layout Engine · placeAt', () => {
  it('최근 메일을 첫 자리로 -> 타임라인이 오른쪽으로 밀려남(같은 행에 들어감)', () => {
    const r = placeAt(defaultDesktopItems(), 'recentMail', 'M', 0, 0);
    expect(at(r, 'recentMail')).toMatchObject({ x: 0, y: 0 });
    expect(at(r, 'timeline')).toMatchObject({ x: 2, y: 0, size: 'M' });
    expect(isValidDesktop(r)).toBe(true);
  });

  it('같은 행에 안 들어가면 다음 행으로 밀려남 + 크기 불변', () => {
    const base = [w('timeline', 'M', 0, 0), w('recentMail', 'M', 2, 0), w('upcomingPayments', 'S', 0, 2)];
    const r = placeAt(base, 'categorySpending', 'L', 0, 0);
    expect(at(r, 'categorySpending')).toMatchObject({ x: 0, y: 0 });
    for (const o of ['timeline', 'recentMail', 'upcomingPayments'] as const) expect(at(r, o).size).toBe(base.find((b) => b.id === o)!.size);
    expect(isValidDesktop(r)).toBe(true);
    expect(at(r, 'timeline').y).toBeGreaterThanOrEqual(2);
  });

  it('연쇄 3단: 밀린 위젯이 또 다른 위젯 자리로 가면 순서대로 재배치', () => {
    const base = [w('timeline', 'M', 0, 0), w('recentMail', 'M', 2, 0), w('categorySpending', 'L', 0, 2), w('memo', 'W', 0, 4)];
    const r = placeAt(base, 'monthCalendar', 'L', 0, 0);
    expect(isValidDesktop(r)).toBe(true);
    expect(r).toHaveLength(5);
    expect(at(r, 'monthCalendar')).toMatchObject({ x: 0, y: 0 });
    expect(r.map((i) => i.size).sort()).toEqual(['L', 'L', 'M', 'M', 'W']);
  });

  it('4칸 경계: x 는 Clamp 된다', () => {
    const r = placeAt([], 'timeline', 'M', 3, 0);
    expect(at(r, 'timeline')).toMatchObject({ x: 2, y: 0 });
    expect(placeAt([], 'memo', 'W', 2, 0)[0]).toMatchObject({ x: 0 });
    expect(placeAt([], 'timeline', 'M', 1, 0)[0]).toMatchObject({ x: 1, y: 0 });
    expect(placeAt([], 'timeline', 'M', -5, 0)[0].x).toBe(0);
  });

  it('빈 Layout / 단일 위젯: 먼 아래에 놓아도 Compact 로 위로 올라온다', () => {
    expect(placeAt([], 'memo', 'W', 0, 9)).toEqual([w('memo', 'W', 0, 0)]);
    expect(placeAt([w('memo', 'W', 0, 0)], 'memo', 'W', 0, 7)).toEqual([w('memo', 'W', 0, 0)]);
  });

  it('지원하지 않는 Size 는 변경 없음', () => {
    const base = [w('memo', 'M', 0, 0)];
    expect(placeAt(base, 'memo', 'S', 1, 1)).toEqual(base);
  });

  it('원본을 변경하지 않고 같은 입력에 같은 결과(순수)', () => {
    const base = defaultDesktopItems();
    const snap = JSON.stringify(base);
    const a = placeAt(base, 'memo', 'W', 0, 0);
    const b = placeAt(base, 'memo', 'W', 0, 0);
    expect(JSON.stringify(base)).toBe(snap);
    expect(a).toEqual(b);
    expect(a).not.toBe(base);
  });
});

describe('Layout Engine · compact', () => {
  it('위쪽 행 -> 왼쪽 칸 순으로 빈칸을 메운다', () => {
    const r = compact([w('timeline', 'M', 1, 3), w('recentMail', 'M', 0, 8)]);
    expect(fmt(r)).toEqual(['timeline:M@0,0', 'recentMail:M@2,0']);
  });

  it('크기를 바꿔야만 메울 수 있는 빈칸은 남는다', () => {
    // 3열 위젯 오른쪽 1칸 빈칸 + 아래 2열 위젯: 들어갈 수 없다
    const base = [w('categorySpending', 'L', 0, 0), w('timeline', 'M', 0, 2)];
    expect(compact(base)).toEqual(base);
  });

  it('Drop 한 위젯은 놓은 열을 유지하고 서로 자리를 바꿀 수 있다', () => {
    const r = placeAt([w('timeline', 'M', 0, 0), w('recentMail', 'M', 2, 0)], 'timeline', 'M', 2, 0);
    expect(fmt(r)).toEqual(['recentMail:M@0,0', 'timeline:M@2,0']);
  });

  it('Default Layout 은 이미 Compact 상태', () => {
    expect(compact(defaultDesktopItems())).toEqual(defaultDesktopItems());
  });
});

describe('Layout Engine · resize', () => {
  it('카테고리 Medium -> Large: 다가오는 결제(M)가 아래로 밀림, 다른 크기 불변', () => {
    const base = [w('categorySpending', 'M', 0, 0), w('upcomingPayments', 'M', 2, 0)];
    const r = resize(base, 'categorySpending', 'L');
    expect(at(r, 'categorySpending')).toMatchObject({ size: 'L', x: 0, y: 0 });
    expect(at(r, 'upcomingPayments')).toMatchObject({ size: 'M', x: 0, y: 2 });
    expect(isValidDesktop(r)).toBe(true);
  });

  it('Small 이 들어갈 자리가 있으면 같은 행 오른쪽으로 이동', () => {
    const base = [w('categorySpending', 'M', 0, 0), w('upcomingPayments', 'S', 2, 0)];
    const r = resize(base, 'categorySpending', 'L');
    expect(at(r, 'upcomingPayments')).toMatchObject({ x: 3, y: 0 });
  });

  it('우측 끝에서 키우면 x 가 Clamp 된다', () => {
    const r = resize([w('recentMail', 'S', 3, 0)], 'recentMail', 'L');
    expect(r[0]).toMatchObject({ size: 'L', x: 1 });
  });

  it('지원하지 않는 Size / 없는 위젯은 변경 없음', () => {
    const base = [w('memo', 'M', 0, 0)];
    expect(resize(base, 'memo', 'L')).toEqual(base);
    expect(resize(base, 'timeline', 'M')).toEqual(base);
  });

  it('줄이면 Compact 로 뒤 위젯이 당겨진다', () => {
    const base = [w('recentMail', 'L', 0, 0), w('upcomingPayments', 'S', 0, 2)];
    const r = resize(base, 'recentMail', 'S');
    expect(at(r, 'upcomingPayments')).toMatchObject({ x: 1, y: 0 });
  });
});

describe('Layout Engine · firstFit / addWidget / remove / moveBy', () => {
  it('첫 유효 슬롯(위쪽 행 -> 왼쪽 칸)', () => {
    expect(firstFit([w('timeline', 'M', 0, 0), w('recentMail', 'S', 2, 0)], { w: 1, h: 2 })).toEqual({ x: 3, y: 0 });
    expect(firstFit([w('timeline', 'M', 0, 0)], { w: 2, h: 2 })).toEqual({ x: 2, y: 0 });
  });

  it('자리가 없으면 마지막 행 아래 x=0', () => {
    const full = [w('timeline', 'W', 0, 0), w('memo', 'W', 0, 3)];
    expect(firstFit(full, { w: 1, h: 2 })).toEqual({ x: 0, y: 5 });
    expect(firstFit([], { w: 4, h: 3 })).toEqual({ x: 0, y: 0 });
  });

  it('addWidget: 추가 + highlightId, 이미 있으면 무시(Instance 1개)', () => {
    const r = addWidget(defaultDesktopItems(), 'monthCalendar', 'L');
    expect(r.highlightId).toBe('monthCalendar');
    expect(isValidDesktop(r.layout)).toBe(true);
    expect(addWidget(r.layout, 'monthCalendar', 'M')).toEqual({ layout: r.layout, highlightId: null });
  });

  it('removeWidget 은 Compact 까지', () => {
    const r = removeWidget([w('timeline', 'M', 0, 0), w('recentMail', 'M', 0, 2)], 'timeline');
    expect(r).toEqual([w('recentMail', 'M', 0, 0)]);
  });

  it('moveBy: 오른쪽/왼쪽/아래/위', () => {
    const base = [w('timeline', 'M', 0, 0), w('recentMail', 'M', 0, 2)];
    expect(at(moveBy(base, 'timeline', 1, 0), 'timeline').x).toBe(1);
    expect(at(moveBy([w('timeline', 'M', 1, 0)], 'timeline', -1, 0), 'timeline').x).toBe(0);
    const down = moveBy(base, 'timeline', 0, 1);
    expect(isValidDesktop(down)).toBe(true);
    expect(at(down, 'timeline').y).toBeGreaterThan(at(down, 'recentMail').y);
    const up = moveBy(base, 'recentMail', 0, -1);
    expect(at(up, 'recentMail')).toMatchObject({ x: 0, y: 0 });
    expect(at(up, 'timeline')).toMatchObject({ x: 2, y: 0 });
    // 더 갈 곳이 없으면 변경 없음
    expect(moveBy([w('memo', 'W', 0, 0)], 'memo', 0, 1)).toEqual([w('memo', 'W', 0, 0)]);
  });
});

describe('Layout Engine · preview / snapSize', () => {
  it('previewDrop: 원본 불변 + Placeholder = 최종 위치', () => {
    const base = defaultDesktopItems();
    const snap = JSON.stringify(base);
    const p = previewDrop(base, 'recentMail', 'M', 0, 0);
    expect(JSON.stringify(base)).toBe(snap);
    expect(p.placeholder).toEqual({ x: 0, y: 0, w: 2, h: 2 });
    expect(p.layout).toEqual(placeAt(base, 'recentMail', 'M', 0, 0));
  });

  it('previewResize', () => {
    const p = previewResize([w('categorySpending', 'M', 0, 0)], 'categorySpending', 'L');
    expect(p.placeholder).toEqual({ x: 0, y: 0, w: 3, h: 2 });
  });

  it('snapSize: 지원 Size 중 가장 가까운 것', () => {
    expect(snapSize('timeline', 4, 3)).toBe('W');
    expect(snapSize('timeline', 3, 3)).toBe('L');
    expect(snapSize('timeline', 1, 1)).toBe('M');
    expect(snapSize('memo', 4, 3)).toBe('W');
    expect(snapSize('budgetStatus', 4, 4)).toBe('M');
  });
});

describe('Mobile 목록 조작', () => {
  const m = (...ids: WidgetId[]) => ids.map((id) => ({ id, size: 'standard' as const }));
  const ids = (l: { id: string }[]) => l.map((i) => i.id);
  it('위/아래/맨 위/맨 아래, 경계는 변화 없음', () => {
    const l = m('timeline', 'recentMail', 'memo');
    expect(ids(moveMobile(l, 'memo', 'up'))).toEqual(['timeline', 'memo', 'recentMail']);
    expect(ids(moveMobile(l, 'timeline', 'down'))).toEqual(['recentMail', 'timeline', 'memo']);
    expect(ids(moveMobile(l, 'memo', 'top'))).toEqual(['memo', 'timeline', 'recentMail']);
    expect(ids(moveMobile(l, 'timeline', 'bottom'))).toEqual(['recentMail', 'memo', 'timeline']);
    expect(ids(moveMobile(l, 'timeline', 'up'))).toEqual(ids(l));
    expect(ids(reorderMobile(l, 0, 2))).toEqual(['recentMail', 'memo', 'timeline']);
  });
  it('크기 변경 · 제거', () => {
    const l = m('timeline', 'memo');
    expect(resizeMobile(l, 'memo', 'compact')[1].size).toBe('compact');
    expect(l[1].size).toBe('standard');
    expect(ids(removeMobile(l, 'timeline'))).toEqual(['memo']);
  });
});

// Property Test: 의존성 추가 없이 seed 고정 PRNG 로 무작위 조작열을 돌린다.
describe('Property · 어떤 조작열도 유효 Layout 을 유지한다', () => {
  function rng(seed: number) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 2 ** 32;
    };
  }
  const pick = <T,>(r: () => number, a: readonly T[]): T => a[Math.floor(r() * a.length)];

  it('placeAt / resize / remove / add / moveBy 무작위 200 시나리오 x 40 단계', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = rng(seed);
      let layout: DesktopItem[] = r() < 0.5 ? defaultDesktopItems() : [];
      for (let step = 0; step < 40; step++) {
        const id = pick(r, WIDGET_IDS);
        const sizes = Object.keys(WIDGETS[id].sizes) as DesktopSize[];
        const size = pick(r, sizes);
        const op = Math.floor(r() * 5);
        const present = layout.some((i) => i.id === id);
        if (op === 0) layout = placeAt(layout, id, size, Math.floor(r() * 7) - 1, Math.floor(r() * 12) - 1);
        else if (op === 1 && present) layout = resize(layout, id, size);
        else if (op === 2 && present) layout = removeWidget(layout, id);
        else if (op === 3) layout = addWidget(layout, id, size).layout;
        else if (present) layout = moveBy(layout, id, Math.floor(r() * 3) - 1, Math.floor(r() * 3) - 1);
        expect(isValidDesktop(layout), `seed ${seed} step ${step} op ${op}`).toBe(true);
        expect(new Set(layout.map((i) => i.id)).size).toBe(layout.length);
      }
    }
  });

  it('placeAt 은 대상 외 위젯의 크기를 바꾸지 않고, 결과는 Compact 에 대해 안정(idempotent)', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const r = rng(seed * 7);
      let layout = defaultDesktopItems();
      for (let step = 0; step < 10; step++) {
        const id = pick(r, WIDGET_IDS);
        const size = pick(r, Object.keys(WIDGETS[id].sizes) as DesktopSize[]);
        const sizesBefore = new Map(layout.map((i) => [i.id, i.size]));
        const snap = JSON.stringify(layout);
        const next = placeAt(layout, id, size, Math.floor(r() * 4), Math.floor(r() * 8));
        expect(JSON.stringify(layout)).toBe(snap);
        expect(placeAt(layout, id, size, 0, 0)).toEqual(placeAt(layout, id, size, 0, 0));
        for (const i of next) if (i.id !== id) expect(i.size).toBe(sizesBefore.get(i.id));
        expect(compact(compact(next))).toEqual(compact(next));
        layout = next;
      }
    }
  });
});
