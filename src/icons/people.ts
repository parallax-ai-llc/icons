import { body, circle, dcos, defineIcons, dhypot, dot, dsin, line, path, poly } from '../core.ts';
import type { Point, Prim } from '../core.ts';

type Inside = (x: number, y: number) => boolean;

const n3 = (v: number) => Math.round(v * 1000) / 1000;

function arcPts(cx: number, cy: number, r: number, a0: number, a1: number, step = 6): Point[] {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step));
  const out: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    out.push([n3(cx + r * dcos(a)), n3(cy + r * dsin(a))]);
  }
  return out;
}

function runs(pts: Point[], closed: boolean, inside: Inside): { cut: boolean; parts: Point[][] } {
  const isIn = (p: Point) => inside(p[0], p[1]);
  let seq = pts;
  if (closed) {
    const s = pts.findIndex((p) => !isIn(p));
    if (s < 0) return { cut: true, parts: [] };
    seq = [...pts.slice(s), ...pts.slice(0, s), pts[s]];
  }
  const parts: Point[][] = [];
  let cut = false;
  let cur: Point[] | null = isIn(seq[0]) ? null : [seq[0]];
  for (let i = 0; i < seq.length - 1; i++) {
    const a = seq[i];
    const b = seq[i + 1];
    const len = dhypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(1, Math.ceil(len / 0.05));
    const at = (t: number): Point => [n3(a[0] + (b[0] - a[0]) * t), n3(a[1] + (b[1] - a[1]) * t)];
    let prevIn = isIn(a);
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const inn = isIn(at(t));
      if (inn !== prevIn) {
        cut = true;
        let lo = (s - 1) / steps;
        let hi = t;
        for (let k = 0; k < 20; k++) {
          const m = (lo + hi) / 2;
          if (isIn(at(m)) === prevIn) lo = m;
          else hi = m;
        }
        const q = at((lo + hi) / 2);
        if (inn) {
          cur!.push(q);
          parts.push(cur!);
          cur = null;
        } else cur = [q];
        prevIn = inn;
      }
    }
    if (!prevIn && cur) {
      const last = cur[cur.length - 1];
      if (last[0] !== b[0] || last[1] !== b[1] || cur.length === 1) cur.push(b);
    }
  }
  if (cur) parts.push(cur);
  if (closed && cut && parts.length > 1) {
    const first = parts.shift()!;
    const last = parts.pop()!;
    parts.push([...last, ...first.slice(1)]);
  }
  return { cut, parts };
}

function circleIn(cx: number, cy: number, r: number): Inside {
  return (x, y) => dhypot(x - cx, y - cy) < r;
}

function notched(pts: Point[], cx: number, cy: number, R: number): Prim[] {
  const { cut, parts } = runs(pts, true, circleIn(cx, cy, R));
  if (!cut) return body(poly(pts, { closed: true }));
  const run = parts[0];
  const e = run[0];
  const p = poly(run) as Extract<Prim, { kind: 'path' }>;
  const arc = `A${R} ${R} 0 0 0 ${e[0]} ${e[1]}Z`;
  return body(path(p.d + arc, { sharp: p.sharp + arc }));
}

const FACE: Point[] = arcPts(12, 13.5, 7.5, -90, 270);
const BIG_FACE: Point[] = arcPts(12, 13, 8, -90, 270);
const bow = (cx: number, cy: number): Prim[] => [
  poly([[cx, cy], [cx - 3, cy - 1.75], [cx - 3, cy + 1.75]], { closed: true, r: 0.5 }),
  poly([[cx, cy], [cx + 3, cy - 1.75], [cx + 3, cy + 1.75]], { closed: true, r: 0.5 }),
];
const openEyes = [dot(9, 13), dot(15, 13)];
const smile = path('M9.75 16.25A2.75 2.75 0 0 0 14.25 16.25');
const sleepyEyes = [path('M7.75 12.5A1.5 1.5 0 0 0 10.25 12.5'), path('M13.75 12.5A1.5 1.5 0 0 0 16.25 12.5')];
const pacifier = [circle(12, 17.25, 1.75)];
const BUST_HEAD = circle(12, 8, 4.5, 'body');
const BUST_SHOULDERS = path('M4.5 21V20A5 5 0 0 1 9.5 15H14.5A5 5 0 0 1 19.5 20V21');
const BUST_HEAD_PTS: Point[] = arcPts(12, 8, 4.5, -90, 270);

export const people = defineIcons('people', {
  'baby-boy': {
    tags: ['infant', 'newborn', 'child'],
    draw: [...body(poly(BIG_FACE, { closed: true })), ...openEyes, smile, poly(arcPts(12, 7.25, 2.25, -90, 180))],
  },
  'baby-girl': {
    tags: ['infant', 'newborn', 'child'],
    draw: [...notched(BIG_FACE, 12, 4.5, 5.25), ...bow(12, 4.5), ...openEyes, smile],
  },
  'baby-2-boy': {
    tags: ['infant', 'pacifier', 'child'],
    draw: [...body(poly(FACE, { closed: true })), poly(arcPts(12, 8.25, 2.25, -90, 180)), ...sleepyEyes, ...pacifier],
  },
  'baby-2-girl': {
    tags: ['infant', 'pacifier', 'child'],
    draw: [...notched(FACE, 17.5, 5.5, 5), ...bow(17.5, 5.5), ...sleepyEyes, ...pacifier],
  },
  boy: {
    tags: ['child', 'kid', 'male'],
    draw: [BUST_HEAD, BUST_SHOULDERS, poly([[8, 7.25], [10.5, 6.5, 0.5], [12.5, 5, 0.5], [13.75, 6.5, 0.5], [16, 7.25]])],
  },
  girl: {
    tags: ['child', 'kid', 'female'],
    draw: [...notched(BUST_HEAD_PTS, 12, 3, 4.75), ...bow(12, 3), BUST_SHOULDERS],
  },
  mustache: {
    tags: ['beard', 'hipster', 'face'],
    draw: body(path('M12 10.5C10 8.5 7 8.75 5.5 11C4.75 12.25 3.75 12.5 2.5 11.75C3 15.25 7.25 16.25 12 13.25C16.75 16.25 21 15.25 21.5 11.75C20.25 12.5 19.25 12.25 18.5 11C17 8.75 14 8.5 12 10.5Z')),
  },
  'person-standing': {
    tags: ['human', 'figure', 'body'],
    draw: [...body(circle(12, 4.5, 2.25)), poly([[6.5, 11.5], [12, 9], [17.5, 11.5]]), line(12, 9, 12, 14.5), poly([[8.5, 21], [12, 14.5], [15.5, 21]])],
  },
  baby: {
    tags: ['infant', 'newborn', 'toddler'],
    draw: [
      ...body(poly(BIG_FACE, { closed: true })),
      path('M3.9 11.25A1.75 1.75 0 0 0 3.9 14.75'),
      path('M20.1 11.25A1.75 1.75 0 0 1 20.1 14.75'),
      path('M12 5C11.25 3.5 12.25 2 14.25 2.5'),
      ...openEyes,
      smile,
    ],
  },
});
