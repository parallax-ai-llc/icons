import { body, circle, dacos, dcos, defineIcons, detail, dhypot, dot, dsin, dtan, edge, line, path, place, plate, poly, radial, rect, shift } from '../core.ts';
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

function cubicPts(p0: number[], p1: number[], p2: number[], p3: number[], n = 10): Point[] {
  const out: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([
      n3(u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0]),
      n3(u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]),
    ]);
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

function segDist(x: number, y: number, a: number[], b: number[]): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  return dhypot(x - a[0] - dx * t, y - a[1] - dy * t);
}

const SLASH_A = [3.5, 3.5];
const SLASH_B = [20.5, 20.5];
const slashIn: Inside = (x, y) => segDist(x, y, SLASH_A, SLASH_B) < 2.75;

function openCut(pts: Point[], inside: Inside, closed = false): Prim[] {
  const { cut, parts } = runs(pts, closed, inside);
  if (!cut) return [poly(pts, { closed })];
  return parts.filter((p) => p.length > 1).map((p) => poly(p));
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

function slashed(shapes: { pts: Point[]; closed: boolean; whole?: Prim }[]): Prim[] {
  const cutShape = (s: { pts: Point[]; closed: boolean; whole?: Prim }): Prim[] => {
    const prims = openCut(s.pts, slashIn, s.closed);
    if (!s.closed || runs(s.pts, true, slashIn).cut === false) return prims;
    return [...plate(s.whole ?? poly(s.pts, { closed: true })), ...edge(...prims)];
  };
  return [...shapes.flatMap(cutShape), line(SLASH_A[0], SLASH_A[1], SLASH_B[0], SLASH_B[1])];
}

function dense(points: Point[], closed: boolean, sharp: boolean): number[][] {
  const n = points.length;
  const out: number[][] = [];
  const corner = (i: number) => {
    const pt = points[i];
    const r = sharp ? 0 : (pt[2] ?? 0);
    if (r <= 0 || (!closed && (i === 0 || i === n - 1))) return [[pt[0], pt[1]]];
    const prev = points[(i - 1 + n) % n];
    const next = points[(i + 1) % n];
    const v1 = [prev[0] - pt[0], prev[1] - pt[1]];
    const v2 = [next[0] - pt[0], next[1] - pt[1]];
    const l1 = dhypot(v1[0], v1[1]);
    const l2 = dhypot(v2[0], v2[1]);
    const theta = dacos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (l1 * l2))));
    let t = r / dtan(theta / 2);
    t = Math.min(t, Math.min(l1, l2) / 2);
    const a = [pt[0] + (v1[0] / l1) * t, pt[1] + (v1[1] / l1) * t];
    const b = [pt[0] + (v2[0] / l2) * t, pt[1] + (v2[1] / l2) * t];
    const res: number[][] = [];
    for (let k = 0; k <= 8; k++) {
      const s = k / 8;
      const u = 1 - s;
      res.push([u * u * a[0] + 2 * u * s * pt[0] + s * s * b[0], u * u * a[1] + 2 * u * s * pt[1] + s * s * b[1]]);
    }
    return res;
  };
  for (let i = 0; i < n; i++) out.push(...corner(i));
  if (closed) out.push(out[0]);
  return out;
}

function dashSplit(pts: number[][], count: number, ratio: number): number[][][] {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dhypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1];
  const period = total / count;
  const at = (d: number) => {
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const t = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
  };
  const dashes: number[][][] = [];
  for (let k = 0; k < count; k++) {
    const d0 = k * period + period * (1 - ratio) * 0.5;
    const d1 = d0 + period * ratio;
    const seg = [at(d0)];
    for (let i = 0; i < pts.length; i++) if (cum[i] > d0 && cum[i] < d1) seg.push(pts[i]);
    seg.push(at(d1));
    dashes.push(seg);
  }
  return dashes;
}

function dashed(points: Point[], count: number): Prim[] {
  const str = (s: number[][]) => s.map((p, i) => `${i ? 'L' : 'M'}${n3(p[0])} ${n3(p[1])}`).join('');
  const round = dashSplit(dense(points, true, false), count, 0.55);
  const sharp = dashSplit(dense(points, true, true), count, 0.55);
  return round.map((d, i) => path(str(d), { sharp: str(sharp[i]) }));
}

const B = 18;
const CUT = 5.75;
const DOT_X = 19.5;
const DOT_Y = 4.5;
const DOT_R = 2.75;
const DOT_CUT = 5.25;

const badgeAt = (prims: Prim[]) => shift(prims, 6, 6);

const G = {
  plus: [line(12, 8.5, 12, 15.5), line(8.5, 12, 15.5, 12)],
  minus: [line(8.5, 12, 15.5, 12)],
  x: [line(9.25, 9.25, 14.75, 14.75), line(14.75, 9.25, 9.25, 14.75)],
  check: [poly([[8.5, 12.25], [11, 14.75], [15.5, 9.5]])],
  alert: [line(12, 8.5, 12, 12.5), dot(12, 15.5)],
  question: [path('M9.6 10.1A2.5 2.5 0 0 1 14.5 10.6C14.5 12.1 12 12.4 12 13.6'), dot(12, 16)],
  info: [line(12, 11, 12, 15.5), dot(12, 8.25)],
  up: [line(12, 15.5, 12, 8.5), poly([[9, 11.5], [12, 8.5], [15, 11.5]])],
  down: [line(12, 8.5, 12, 15.5), poly([[9, 12.5], [12, 15.5], [15, 12.5]])],
  left: [line(15.5, 12, 8.5, 12), poly([[11.5, 9], [8.5, 12], [11.5, 15]])],
  right: [line(8.5, 12, 15.5, 12), poly([[12.5, 9], [15.5, 12], [12.5, 15]])],
  upRight: [line(9, 15, 15, 9), poly([[10, 9], [15, 9], [15, 14]])],
  clock: [circle(12, 12, 3.75), poly([[12, 10.25], [12, 12], [13.25, 12.75]])],
  cog: [poly(radial(12, 12, [4, 4, 2.9, 2.9], 6, -7.5), { closed: true, r: 0.4 }), dot(12, 12)],
  lock: [rect(8.75, 11.25, 6.5, 4.5, 1.25), path('M10.25 11.25V10A1.75 1.75 0 0 1 13.75 10V11.25')],
  search: [circle(11.25, 11.25, 2.75), line(13.25, 13.25, 15.5, 15.5)],
  shield: [poly([[12, 8.25, 0.5], [15.5, 9.5, 0.75], [15.5, 11.75, 2], [12, 15.75, 0.5], [8.5, 11.75, 2], [8.5, 9.5, 0.75]], { closed: true })],
  zap: place(
    detail([poly([[13, 2.5], [4, 13.5], [12, 13.5], [11, 21.5], [20, 10.5], [12, 10.5]], { closed: true, r: 1 })]),
    0.4,
  ),
  asterisk: [line(12, 8.5, 12, 15.5), line(9, 10.25, 15, 13.75), line(9, 13.75, 15, 10.25)],
  forward: [path('M8.5 15.5V13.5A3 3 0 0 1 11.5 10.5H15.5'), poly([[13, 8], [15.5, 10.5], [13, 13]])],
  pen: [poly([[13.5, 8.5, 0.6], [15.5, 10.5, 0.6], [10.25, 15.75, 0.3], [8, 16], [8.25, 13.75, 0.3]], { closed: true })],
  code: [poly([[10, 8.5], [7, 12], [10, 15.5]]), poly([[14, 8.5], [17, 12], [14, 15.5]])],
  more: [dot(8, 12), dot(12, 12), dot(16, 12)],
};

const ENV: Point[] = [[2.5, 4.5, 3], [21.5, 4.5, 3], [21.5, 19.5, 3], [2.5, 19.5, 3]];
const FLAP: Point[] = [[3.5, 7.5], [12, 13, 1], [20.5, 7.5]];

function mailBadge(glyph: Prim[]): Prim[] {
  return [...notched(ENV, B, B, CUT), ...openCut(FLAP, circleIn(B, B, CUT)), ...badgeAt(glyph)];
}

const BUBBLE: Point[] = [[2.5, 4, 4], [21.5, 4, 4], [21.5, 17, 4], [11.5, 17, 1], [8.5, 20.5, 0.75], [8.5, 17, 0.5], [2.5, 17, 3]];
const SQ_BUBBLE: Point[] = [[3, 4, 3], [21, 4, 3], [21, 17, 3], [8, 17, 0.5], [3, 21, 0.5]];
const BUBBLE_Y = -1.5;

function bubbleWith(shape: Point[], glyph: Prim[]): Prim[] {
  return [...body(poly(shape, { closed: true })), ...shift(glyph, 0, BUBBLE_Y)];
}

function bubbleBadge(shape: Point[], glyph: Prim[]): Prim[] {
  return [...notched(shape, B, B, CUT), ...badgeAt(glyph)];
}

function withDot(shape: Point[]): Prim[] {
  return [...notched(shape, DOT_X, DOT_Y, DOT_CUT), ...body(circle(DOT_X, DOT_Y, DOT_R))];
}

function bellPts(): Point[] {
  return [
    ...arcPts(12, 9.5, 6, 180, 360),
    ...cubicPts([18, 9.5], [18, 13.5], [19.5, 15.5], [20.5, 16.5]).slice(1),
    ...cubicPts([3.5, 16.5], [4.5, 15.5], [6, 13.5], [6, 9.5]).slice(0, -1),
  ];
}

const BELL = bellPts();
const CLAPPER = arcPts(12, 18.61, 2.3, 150.3, 29.7);
const clapperPath = path('M10 19.75A2.3 2.3 0 0 0 14 19.75');
const BELL_SHAPE = path('M6 9.5A6 6 0 0 1 18 9.5C18 13.5 19.5 15.5 20.5 16.5H3.5C4.5 15.5 6 13.5 6 9.5Z');

function bellBadge(glyph: Prim[]): Prim[] {
  return bellTop(shift(glyph, 6.5, -6.5), 18.5, 5.5, CUT);
}

function bellTop(glyph: Prim[], cx: number, cy: number, R: number): Prim[] {
  return [...notched(BELL, cx, cy, R), clapperPath, ...glyph];
}

const INBOX: Point[] = [[2.5, 12], [5.5, 5, 1.5], [18.5, 5, 1.5], [21.5, 12], [21.5, 19, 2.5], [2.5, 19, 2.5]];
const SLOT: Point[] = [[2.5, 12], [8, 12], [9.5, 14.5, 0.75], [14.5, 14.5, 0.75], [16, 12], [21.5, 12]];

const TRAY: Point[] = [[2.5, 12.5, 1], [8, 12.5, 0.75], [9.5, 15, 0.75], [14.5, 15, 0.75], [16, 12.5, 0.75], [21.5, 12.5, 1], [21.5, 20, 2.5], [2.5, 20, 2.5]];

function corners(x0: number, y0: number, x1: number, y1: number, l: number, r = 2.5): Prim[] {
  return [
    poly([[x0, y0 + l], [x0, y0, r], [x0 + l, y0]]),
    poly([[x1 - l, y0], [x1, y0, r], [x1, y0 + l]]),
    poly([[x1, y1 - l], [x1, y1, r], [x1 - l, y1]]),
    poly([[x0 + l, y1], [x0, y1, r], [x0, y1 - l]]),
  ];
}

const envelope = [...body(rect(2.5, 4.5, 19, 15, 3)), poly(FLAP)];

function backOf(shape: Point[], front: Point[], margin: number): Prim[] {
  const fx = front.map((p) => p[0]);
  const fy = front.map((p) => p[1]);
  const x0 = Math.min(...fx) - margin;
  const y0 = Math.min(...fy) - margin;
  const x1 = Math.max(...fx) + margin;
  const y1 = Math.max(...fy) + margin;
  return openCut(shape, (x, y) => x > x0 && x < x1 && y > y0 && y < y1, true);
}

const MSGS_FRONT: Point[] = [[8.5, 9.5, 3], [21.5, 9.5, 3], [21.5, 18.5, 3], [18.5, 18.5, 0.5], [18.5, 21.5, 0.5], [15, 18.5, 0.75], [8.5, 18.5, 3]];
const MSGS_BACK: Point[] = [[2.5, 3, 3], [15.5, 3, 3], [15.5, 12, 3], [6, 12, 0.75], [3.5, 15, 0.5], [3.5, 12, 0.5], [2.5, 12, 1]];
const MSGS_SQ_FRONT: Point[] = [[8.5, 9.5, 2.5], [21.5, 9.5, 2.5], [21.5, 21.5, 0.5], [18, 18.5, 0.5], [8.5, 18.5, 2.5]];
const MSGS_SQ_BACK: Point[] = [[2.5, 3, 2.5], [15.5, 3, 2.5], [15.5, 12, 2.5], [6, 12, 0.5], [2.5, 15, 0.5]];

function stampPts(): Point[] {
  const pts: Point[] = [];
  const x0 = 4;
  const y0 = 3;
  const x1 = 20;
  const y1 = 21;
  const bite = (cx: number, cy: number, a: number) => pts.push(...arcPts(cx, cy, 1.1, a, a - 180, 30));
  pts.push([x0, y0]);
  for (const x of [8, 12, 16]) bite(x, y0, 180);
  pts.push([x1, y0]);
  for (const y of [7.5, 12, 16.5]) bite(x1, y, 270);
  pts.push([x1, y1]);
  for (const x of [16, 12, 8]) bite(x, y1, 0);
  pts.push([x0, y1]);
  for (const y of [16.5, 12, 7.5]) bite(x0, y, 90);
  return pts;
}

export const mail = defineIcons('mail', {
  at: {
    tags: ['email', 'address', 'mention'],
    draw: [...body(circle(12, 12, 3.5)), poly([[15.5, 8.5], [15.5, 14, 2], [20.5, 14, 2], [20.5, 3.5, 3.5], [3.5, 3.5, 3.5], [3.5, 20.5, 3.5], [17, 20.5]])],
  },
  'at-sign': { draw: [...body(circle(12, 12, 3.5)), path('M15.5 8.5V13.25A2.6 2.6 0 0 0 21 12.5V12A9 9 0 1 0 17.4 19.2')] },
  bell: {
    tags: ['notification'],
    draw: [
      ...body(path('M6 9.5A6 6 0 0 1 18 9.5C18 13.5 19.5 15.5 20.5 16.5H3.5C4.5 15.5 6 13.5 6 9.5Z')),
      path('M10 19.75A2.3 2.3 0 0 0 14 19.75'),
    ],
  },
  'bell-check': { tags: ['notification', 'read'], draw: bellBadge(G.check) },
  'bell-dot': { tags: ['notification', 'unread', 'badge'], draw: [...bellTop([], DOT_X, DOT_Y, DOT_CUT), ...body(circle(DOT_X, DOT_Y, DOT_R))] },
  'bell-minus': { tags: ['notification'], draw: bellBadge(G.minus) },
  'bell-off': { tags: ['mute', 'silent'], draw: slashed([{ pts: BELL, closed: true, whole: BELL_SHAPE }, { pts: CLAPPER, closed: false }]) },
  'bell-plus': { tags: ['notification', 'add'], draw: bellBadge(G.plus) },
  'bell-ring': {
    tags: ['alarm', 'notification'],
    draw: [
      ...body(path('M6 9.5A6 6 0 0 1 18 9.5C18 13.5 19.5 15.5 20.5 16.5H3.5C4.5 15.5 6 13.5 6 9.5Z')),
      path('M10 19.75A2.3 2.3 0 0 0 14 19.75'),
      poly(arcPts(12, 9.5, 9.5, 195, 232)),
      poly(arcPts(12, 9.5, 9.5, 308, 345)),
    ],
  },
  'bell-x': { tags: ['notification', 'clear'], draw: bellBadge(G.x) },
  'bell-z': {
    tags: ['snooze', 'sleep'],
    draw: bellTop([poly([[16.5, 2.5], [21, 2.5], [16.5, 7.5], [21, 7.5]], { r: 0.5 })], 18.75, 5, 5),
  },
  'bell-zap': { tags: ['notification', 'instant'], draw: bellBadge(G.zap) },
  forward: {
    tags: ['mail', 'share'],
    draw: [poly([[15, 5], [20, 10], [15, 15]]), path('M20 10H10A6 6 0 0 0 4 16V19')],
  },
  'hand-bell': {
    tags: ['service', 'school', 'ring'],
    draw: [
      ...body(path('M4.5 17.5C6.5 16 7.5 14 7.5 11.5A4.5 4.5 0 0 1 16.5 11.5C16.5 14 17.5 16 19.5 17.5Z')),
      line(12, 7, 12, 3),
      path('M10 20.5A2 2 0 0 0 14 20.5'),
    ],
  },
  inbox: {
    draw: [
      ...body(poly([[2.5, 12], [5.5, 5, 1.5], [18.5, 5, 1.5], [21.5, 12], [21.5, 19, 2.5], [2.5, 19, 2.5]], { closed: true })),
      poly([[2.5, 12], [8, 12], [9.5, 14.5, 0.75], [14.5, 14.5, 0.75], [16, 12], [21.5, 12]]),
    ],
  },
  'inbox-arrow-down': {
    tags: ['receive', 'incoming'],
    draw: [...body(poly(TRAY, { closed: true })), line(12, 2.5, 12, 9.5), poly([[8.5, 6.5], [12, 10], [15.5, 6.5]])],
  },
  'inbox-arrow-up': {
    tags: ['outgoing', 'send'],
    draw: [...body(poly(TRAY, { closed: true })), line(12, 10, 12, 3), poly([[8.5, 6.5], [12, 3], [15.5, 6.5]])],
  },
  'inbox-check': {
    tags: ['done', 'cleared'],
    draw: [...body(poly(TRAY, { closed: true })), poly([[7.5, 6], [10.5, 9], [16.5, 3]])],
  },
  'inbox-dot': {
    tags: ['unread', 'new'],
    draw: [...notched(INBOX, DOT_X, DOT_Y, DOT_CUT), poly(SLOT), ...body(circle(DOT_X, DOT_Y, DOT_R))],
  },
  inboxes: {
    tags: ['trays', 'folders'],
    draw: [
      ...body(poly([[2.5, 7, 1], [4.5, 2.5, 1], [19.5, 2.5, 1], [21.5, 7, 1], [21.5, 10.5, 2], [2.5, 10.5, 2]], { closed: true })),
      poly([[2.5, 13.5], [2.5, 19.5, 2.5], [21.5, 19.5, 2.5], [21.5, 13.5]]),
      poly([[2.5, 13.5], [8, 13.5], [9.5, 16, 0.75], [14.5, 16, 0.75], [16, 13.5], [21.5, 13.5]]),
    ],
  },
  mail: { tags: ['email'], draw: [...body(rect(2.5, 4.5, 19, 15, 3)), poly([[3.5, 7.5], [12, 13, 1], [20.5, 7.5]])] },
  'mail-alert': { tags: ['email', 'warning'], draw: mailBadge(G.alert) },
  'mail-arrow-down': { tags: ['email', 'receive'], draw: mailBadge(G.down) },
  'mail-arrow-left': { tags: ['email', 'reply'], draw: mailBadge(G.left) },
  'mail-arrow-right': { tags: ['email', 'send'], draw: mailBadge(G.right) },
  'mail-arrow-up': { tags: ['email', 'send'], draw: mailBadge(G.up) },
  'mail-asterisk': { tags: ['email', 'required'], draw: mailBadge(G.asterisk) },
  'mail-check': { tags: ['email', 'read', 'verified'], draw: mailBadge(G.check) },
  'mail-cog': { tags: ['email', 'settings'], draw: mailBadge(G.cog) },
  'mail-dot': {
    tags: ['email', 'unread'],
    draw: [...notched(ENV, DOT_X, DOT_Y, DOT_CUT), ...openCut(FLAP, circleIn(DOT_X, DOT_Y, DOT_CUT)), ...body(circle(DOT_X, DOT_Y, DOT_R))],
  },
  'mail-forward': { tags: ['email', 'share'], draw: mailBadge(G.forward) },
  'mail-minus': { tags: ['email', 'remove'], draw: mailBadge(G.minus) },
  'mail-open': {
    tags: ['email', 'read'],
    draw: [
      ...body(poly([[2.5, 9.5, 1.5], [12, 3, 1.5], [21.5, 9.5, 1.5], [21.5, 19.5, 3], [2.5, 19.5, 3]], { closed: true })),
      poly([[3.5, 10.5], [12, 15.5, 1], [20.5, 10.5]]),
    ],
  },
  'mail-plus': { tags: ['email', 'new', 'compose'], draw: mailBadge(G.plus) },
  'mail-scan': { tags: ['email', 'scanner'], draw: [...corners(2.5, 2.5, 21.5, 21.5, 4.5), ...place(envelope, 0.55)] },
  'mail-search': { tags: ['email', 'find'], draw: mailBadge(G.search) },
  'mail-shield': { tags: ['email', 'secure', 'spam'], draw: mailBadge(G.shield) },
  'mail-x': { tags: ['email', 'delete'], draw: mailBadge(G.x) },
  'mail-zap': { tags: ['email', 'instant'], draw: mailBadge(G.zap) },
  mailbox: {
    tags: ['post', 'letters'],
    draw: [
      ...body(path('M7.25 7H18.5A3 3 0 0 1 21.5 10V16.5H2.5V11.75A4.75 4.75 0 0 1 7.25 7Z', { sharp: 'M7.25 7H21.5V16.5H2.5V11.75A4.75 4.75 0 0 1 7.25 7Z' })),
      path('M12 16.5V11.75A4.75 4.75 0 0 0 7.25 7'),
      poly([[16.5, 7], [16.5, 2.5], [20.5, 2.5, 0.5], [20.5, 5, 0.5], [16.5, 5]]),
      line(9, 16.5, 9, 21.5),
    ],
  },
  mails: {
    tags: ['emails', 'messages'],
    draw: [
      ...body(rect(5.5, 8, 16, 12, 2.5)),
      poly([[6.5, 10.5], [13.5, 15, 1], [20.5, 10.5]]),
      poly([[2.5, 16], [2.5, 4.5, 2.5], [18.5, 4.5]]),
    ],
  },
  message: { tags: ['chat', 'comment'], draw: body(poly(BUBBLE, { closed: true })) },
  'message-arrow-up': { tags: ['chat', 'send'], draw: bubbleWith(BUBBLE, G.up) },
  'message-check': { tags: ['chat', 'read'], draw: bubbleWith(BUBBLE, G.check) },
  'message-circle': { tags: ['chat', 'comment'], draw: body(path('M3.5 20.5L4.75 16.4A8.5 8.5 0 1 1 7.6 19.3Z')) },
  'message-clock': { tags: ['chat', 'pending', 'scheduled'], draw: bubbleBadge(BUBBLE, G.clock) },
  'message-code': { tags: ['chat', 'snippet'], draw: bubbleWith(BUBBLE, G.code) },
  'message-cog': { tags: ['chat', 'settings'], draw: bubbleBadge(BUBBLE, G.cog) },
  'message-dashed': { tags: ['chat', 'draft'], draw: dashed(BUBBLE, 14) },
  'message-dashed-check': { tags: ['chat', 'draft'], draw: [...dashed(BUBBLE, 14), ...shift(G.check, 0, BUBBLE_Y)] },
  'message-dot': { tags: ['chat', 'unread'], draw: withDot(BUBBLE) },
  'message-lines': { tags: ['chat', 'text'], draw: [...body(poly(BUBBLE, { closed: true })), line(7, 8.5, 17, 8.5), line(7, 12.5, 13.5, 12.5)] },
  'message-minus': { tags: ['chat', 'remove'], draw: bubbleWith(BUBBLE, G.minus) },
  'message-more': { tags: ['chat', 'typing'], draw: bubbleWith(BUBBLE, G.more) },
  'message-off': { tags: ['chat', 'disabled'], draw: slashed([{ pts: BUBBLE, closed: true }]) },
  'message-pen': { tags: ['chat', 'edit'], draw: bubbleBadge(BUBBLE, G.pen) },
  'message-plus': { tags: ['chat', 'new'], draw: bubbleWith(BUBBLE, G.plus) },
  'message-question': { tags: ['chat', 'help'], draw: bubbleWith(BUBBLE, G.question) },
  'message-square': {
    tags: ['chat', 'comment'],
    draw: body(poly([[3, 4, 3], [21, 4, 3], [21, 17, 3], [8, 17, 0.5], [3, 21, 0.5]], { closed: true })),
  },
  'message-square-alert': { tags: ['chat', 'warning'], draw: bubbleWith(SQ_BUBBLE, G.alert) },
  'message-square-arrow-up': { tags: ['chat', 'send'], draw: bubbleWith(SQ_BUBBLE, G.up) },
  'message-square-arrow-up-right': { tags: ['chat', 'share'], draw: bubbleWith(SQ_BUBBLE, G.upRight) },
  'message-square-check': { tags: ['chat', 'read'], draw: bubbleWith(SQ_BUBBLE, G.check) },
  'message-square-code': { tags: ['chat', 'snippet'], draw: bubbleWith(SQ_BUBBLE, G.code) },
  'message-square-dashed': { tags: ['chat', 'draft'], draw: dashed(SQ_BUBBLE, 14) },
  'message-square-dashed-check': { tags: ['chat', 'draft'], draw: [...dashed(SQ_BUBBLE, 14), ...shift(G.check, 0, BUBBLE_Y)] },
  'message-square-dot': { tags: ['chat', 'unread'], draw: withDot(SQ_BUBBLE) },
  'message-square-info': { tags: ['chat', 'about'], draw: bubbleWith(SQ_BUBBLE, G.info) },
  'message-square-lines': {
    tags: ['chat', 'text'],
    draw: [...body(poly(SQ_BUBBLE, { closed: true })), line(7, 8.5, 17, 8.5), line(7, 12.5, 13.5, 12.5)],
  },
  'message-square-lock': { tags: ['chat', 'private', 'encrypted'], draw: bubbleBadge(SQ_BUBBLE, G.lock) },
  'message-square-minus': { tags: ['chat', 'remove'], draw: bubbleWith(SQ_BUBBLE, G.minus) },
  'message-square-more': { tags: ['chat', 'typing'], draw: bubbleWith(SQ_BUBBLE, G.more) },
  'message-square-off': { tags: ['chat', 'disabled'], draw: slashed([{ pts: SQ_BUBBLE, closed: true }]) },
  'message-square-pen': { tags: ['chat', 'edit'], draw: bubbleBadge(SQ_BUBBLE, G.pen) },
  'message-square-plus': { tags: ['chat', 'new'], draw: bubbleWith(SQ_BUBBLE, G.plus) },
  'message-square-x': { tags: ['chat', 'close'], draw: bubbleWith(SQ_BUBBLE, G.x) },
  'message-x': { tags: ['chat', 'close'], draw: bubbleWith(BUBBLE, G.x) },
  messages: {
    tags: ['chat', 'conversation'],
    draw: [...body(poly(MSGS_FRONT, { closed: true })), ...backOf(MSGS_BACK, MSGS_FRONT, 2.5)],
  },
  'messages-square': {
    tags: ['chat', 'conversation'],
    draw: [...body(poly(MSGS_SQ_FRONT, { closed: true })), ...backOf(MSGS_SQ_BACK, MSGS_SQ_FRONT, 2.5)],
  },
  postcard: {
    tags: ['mail', 'card'],
    draw: [
      ...body(rect(2.5, 5, 19, 14, 2.5)),
      line(13, 8.5, 13, 15.5),
      line(6, 9, 10, 9),
      line(6, 12, 10, 12),
      line(6, 15, 8.5, 15),
      rect(15.5, 8, 3, 3.5, 0.5),
      line(15.5, 15, 18.5, 15),
    ],
  },
  reply: {
    tags: ['mail', 'respond'],
    draw: [poly([[9, 5], [4, 10], [9, 15]]), path('M4 10H14A6 6 0 0 1 20 16V19')],
  },
  'reply-all': {
    tags: ['mail', 'respond'],
    draw: [poly([[7, 5], [2.5, 9.5], [7, 14]]), poly([[11.5, 5], [7, 9.5], [11.5, 14]]), path('M7 9.5H14.5A6 6 0 0 1 20.5 15.5V19')],
  },
  send: {
    draw: [...body(poly([[21, 3, 1], [14.5, 21, 1], [11, 13, 0.5], [3, 9.5, 1]], { closed: true })), line(11, 13, 20.5, 3.5)],
  },
  'send-clock': {
    tags: ['scheduled', 'later'],
    draw: [
      ...place([...body(poly([[21, 3, 1], [14.5, 21, 1], [11, 13, 0.5], [3, 9.5, 1]], { closed: true })), line(11, 13, 20.5, 3.5)], 0.75, 10, 10),
      ...badgeAt(G.clock),
    ],
  },
  'send-fast': {
    tags: ['quick', 'express'],
    draw: [
      ...body(poly([[8.5, 4.5, 1], [21.5, 12, 1], [8.5, 19.5, 1], [11, 12, 0.5]], { closed: true })),
      line(11, 12, 15, 12),
      line(3, 8.5, 5.5, 8.5),
      line(2.5, 12, 7, 12),
      line(3, 15.5, 5.5, 15.5),
    ],
  },
  'send-horizontal': {
    tags: ['submit', 'paper plane'],
    draw: [...body(poly([[3.5, 4, 1], [21, 12, 1], [3.5, 20, 1], [6.5, 12, 0.5]], { closed: true })), line(6.5, 12, 12, 12)],
  },
  'stamp-postage': { tags: ['stamp', 'post'], draw: [...body(poly(stampPts(), { closed: true })), rect(7.5, 6.5, 9, 11, 1)] },
  voicemail: {
    tags: ['voice message', 'tape'],
    draw: [...body(circle(6.5, 12, 4), circle(17.5, 12, 4)), line(6.5, 16, 17.5, 16)],
  },
  'message-circle-question-mark': { tags: ['chat', 'help', 'faq'], draw: [...body(path('M3.5 20.5L4.75 16.4A8.5 8.5 0 1 1 7.6 19.3Z')), ...G.question] },
  'message-square-reply': {
    tags: ['chat', 'respond'],
    draw: bubbleWith(SQ_BUBBLE, [poly([[10.5, 8.25], [8, 10.75], [10.5, 13.25]]), path('M8 10.75H13.5A2.5 2.5 0 0 1 16 13.25V15')]),
  },
  'message-square-text': {
    tags: ['chat', 'comment', 'lines'],
    draw: [...body(poly(SQ_BUBBLE, { closed: true })), line(7, 7.5, 17, 7.5), line(7, 10.5, 17, 10.5), line(7, 13.5, 12.5, 13.5)],
  },
  'message-square-warning': {
    tags: ['chat', 'alert', 'caution'],
    draw: [...body(poly(SQ_BUBBLE, { closed: true })), poly([[12, 6.75], [16.75, 14.5], [7.25, 14.5]], { closed: true, r: 0.75 }), dot(12, 12)],
  },
});
