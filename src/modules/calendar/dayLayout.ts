import type { Occurrence } from '../../domain/recurrence';

// Day View 레이아웃 계산(순수 함수). 시간은 분 단위, 높이는 호출 측이 px 로 환산한다.
export const MIN_VISUAL_MIN = 30;

export interface Placed {
  occ: Occurrence;
  start: number;
  end: number;
  col: number;
  cluster: number;
}

export interface Cluster {
  index: number;
  start: number;
  end: number;
  cols: number;
  hidden: Placed[];
}

export const toMin = (t: string | undefined): number => {
  if (!t) return 0;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

export function layoutTimed(timed: Occurrence[]): { placed: Placed[]; clusters: Cluster[] } {
  const items = timed
    .map((occ) => {
      const start = toMin(occ.event.startTime);
      const rawEnd = occ.event.endTime ? toMin(occ.event.endTime) : start + 60;
      const end = Math.min(1440, Math.max(rawEnd, start + MIN_VISUAL_MIN));
      return { occ, start, end };
    })
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const placed: Placed[] = [];
  const clusters: Cluster[] = [];
  let colEnds: number[] = [];
  let cur: Cluster | null = null;
  for (const it of items) {
    if (!cur || it.start >= cur.end) {
      cur = { index: clusters.length, start: it.start, end: it.end, cols: 0, hidden: [] };
      clusters.push(cur);
      colEnds = [];
    }
    let col = colEnds.findIndex((e) => e <= it.start);
    if (col === -1) col = colEnds.length;
    colEnds[col] = it.end;
    cur.end = Math.max(cur.end, it.end);
    cur.cols = Math.max(cur.cols, col + 1);
    placed.push({ ...it, col, cluster: cur.index });
  }
  return { placed, clusters };
}

/** [from, to] 구간 안에서 시간 일정이 없는 빈 구간(minGap 분 이상). */
export function freeGaps(placed: Placed[], from: number, to: number, minGap: number): Array<[number, number]> {
  const busy = placed
    .map((p) => [p.start, p.end] as [number, number])
    .sort((a, b) => a[0] - b[0]);
  const gaps: Array<[number, number]> = [];
  let cursor = from;
  for (const [s, e] of busy) {
    if (s - cursor >= minGap) gaps.push([cursor, Math.min(s, to)]);
    cursor = Math.max(cursor, e);
  }
  if (to - cursor >= minGap) gaps.push([cursor, to]);
  return gaps.filter(([a, b]) => b > a);
}
