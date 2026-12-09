import { body, circle, dcos, defineIcons, dhypot, dot, dsin, inCircle, line, path, place, plate, poly, radial, rect, type Point, type Prim } from '../core.ts';

/** `as`: a cut outline's role. A cut body keeps its uncut shape as `plate` and its pieces as `edge`. */
type Sh = (
  | { k: 'r'; x: number; y: number; w: number; h: number; r: number; body: boolean }
  | { k: 'p'; pts: Point[]; closed: boolean; body: boolean; r?: number }
  | { k: 'a'; cx: number; cy: number; rx: number; ry: number; a0: number; a1: number; body: boolean }
  | { k: 'd'; x: number; y: number }
) & { as?: 'plate' | 'edge' };

const R = (x: number, y: number, w: number, h: number, r: number): Sh => ({ k: 'r', x, y, w, h, r, body: false });
const P = (pts: Point[], closed = false, r?: number): Sh => ({ k: 'p', pts, closed, body: false, r });
const L = (x1: number, y1: number, x2: number, y2: number): Sh => P([[x1, y1], [x2, y2]]);
const A = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360): Sh => ({ k: 'a', cx, cy, rx, ry, a0, a1, body: false });
const D = (x: number, y: number): Sh => ({ k: 'd', x, y });
const B = (...s: Sh[]): Sh[] => s.map((v) => (v.k === 'd' ? v : { ...v, body: true }));

const f = (n: number) => Math.round(n * 1000) / 1000;
const rad = (a: number) => (a * Math.PI) / 180;
const onArc = (s: { cx: number; cy: number; rx: number; ry: number }, a: number): [number, number] => [
  s.cx + s.rx * dcos(rad(a)),
  s.cy + s.ry * dsin(rad(a)),
];

function arcD(s: { cx: number; cy: number; rx: number; ry: number }, a0: number, a1: number): string {
  const [x0, y0] = onArc(s, a0);
  if (a1 - a0 >= 359.99) {
    const [xm, ym] = onArc(s, a0 + 180);
    return `M${f(x0)} ${f(y0)}A${f(s.rx)} ${f(s.ry)} 0 0 1 ${f(xm)} ${f(ym)}A${f(s.rx)} ${f(s.ry)} 0 0 1 ${f(x0)} ${f(y0)}Z`;
  }
  const [x1, y1] = onArc(s, a1);
  return `M${f(x0)} ${f(y0)}A${f(s.rx)} ${f(s.ry)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${f(x1)} ${f(y1)}`;
}

function draw(shapes: Sh[]): Prim[] {
  return shapes.map((s) => {
    const role = s.as ?? (s.k !== 'd' && s.body ? 'body' : 'detail');
    if (s.k === 'd') return dot(s.x, s.y);
    if (s.k === 'r') return rect(s.x, s.y, s.w, s.h, s.r, role);
    if (s.k === 'p') {
      if (s.pts.length === 2 && !s.closed) {
        const [a, b] = s.pts;
        return line(f(a[0]), f(a[1]), f(b[0]), f(b[1]));
      }
      const pts = s.pts.map((p) => (p.length === 3 ? [f(p[0]), f(p[1]), p[2]] : [f(p[0]), f(p[1])]) as Point);
      return poly(pts, { closed: s.closed, r: s.r, role });
    }
    if (s.a1 - s.a0 >= 359.99 && s.rx === s.ry) return circle(s.cx, s.cy, s.rx, role);
    return path(arcD(s, s.a0, s.a1), { role: s.as ?? (s.a1 - s.a0 >= 359.99 ? role : 'detail') });
  });
}

type Keep = (x: number, y: number) => boolean;

function rectPts(s: { x: number; y: number; w: number; h: number; r: number }): Point[] {
  return [[s.x, s.y, s.r], [s.x + s.w, s.y, s.r], [s.x + s.w, s.y + s.h, s.r], [s.x, s.y + s.h, s.r]];
}

function cutPoly(pts: Point[], closed: boolean, r: number | undefined, keep: Keep): Sh[] | null {
  const N = 240;
  const n = pts.length;
  const at = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const edge = (a: Point, b: Point, lo: number, hi: number): Point => {
    const kl = keep(...(at(a, b, lo) as [number, number]));
    for (let i = 0; i < 30; i++) {
      const m = (lo + hi) / 2;
      if (keep(...(at(a, b, m) as [number, number])) === kl) lo = m;
      else hi = m;
    }
    return at(a, b, (lo + hi) / 2);
  };
  const withR = (p: Point): Point => (p.length === 3 ? p : r !== undefined ? [p[0], p[1], r] : p);
  const pieces: Point[][] = [];
  let cur: Point[] | null = keep(pts[0][0], pts[0][1]) ? [withR(pts[0])] : null;
  const firstKept = !!cur;
  let allKept = true;
  const edges = closed ? n : n - 1;
  for (let e = 0; e < edges; e++) {
    const a = pts[e];
    const b = pts[(e + 1) % n];
    let prev = keep(a[0], a[1]);
    for (let s = 1; s <= N; s++) {
      const t = s / N;
      const q = at(a, b, t);
      const k = keep(q[0], q[1]);
      if (!k) allKept = false;
      if (k && !prev) cur = [edge(a, b, (s - 1) / N, t)];
      if (!k && prev && cur) {
        cur.push(edge(a, b, (s - 1) / N, t));
        pieces.push(cur);
        cur = null;
      }
      prev = k;
    }
    if (cur) cur.push(withR(b));
  }
  if (allKept) return null;
  if (cur) {
    if (closed && firstKept && pieces.length) {
      const first = pieces.shift() as Point[];
      cur.pop();
      pieces.unshift([...cur, ...first]);
    } else pieces.push(cur);
  }
  const len = (pc: Point[]) => pc.slice(1).reduce((t, p, i) => t + dhypot(p[0] - pc[i][0], p[1] - pc[i][1]), 0);
  return pieces
    .filter((pc) => pc.length >= 2 && len(pc) > 0.6)
    .map((pc) => {
      const out = pc.map((p, i) => (i === 0 || i === pc.length - 1 ? ([p[0], p[1]] as Point) : p));
      return P(out, false, r);
    });
}

function cutArc(s: Extract<Sh, { k: 'a' }>, keep: Keep): Sh[] {
  const step = 0.5;
  const k = (a: number) => keep(...onArc(s, a));
  const edge = (lo: number, hi: number) => {
    const kl = k(lo);
    for (let i = 0; i < 30; i++) {
      const m = (lo + hi) / 2;
      if (k(m) === kl) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  };
  const full = s.a1 - s.a0 >= 359.99;
  const runs: [number, number][] = [];
  let start: number | null = k(s.a0) ? s.a0 : null;
  let all = true;
  for (let a = s.a0 + step; a <= s.a1 + 1e-9; a += step) {
    const now = k(a);
    const was = k(a - step);
    if (!now) all = false;
    if (now && !was) start = edge(a - step, a);
    if (!now && was && start !== null) {
      runs.push([start, edge(a - step, a)]);
      start = null;
    }
  }
  if (all) return [s];
  if (start !== null) {
    if (full && runs.length && runs[0][0] === s.a0) runs[0] = [start - 360, runs[0][1]];
    else runs.push([start, s.a1]);
  }
  return runs.filter(([a, b]) => b - a > 3).map(([a, b]) => ({ ...s, a0: a, a1: b, body: false }));
}

/**
 * Cuts the shapes open where `keep` is false. `plates`: 'auto' gives a cut body its uncut shape as a
 * plate and its pieces as edges (badges, -off), 'edge' turns every body into edges because the plate
 * is given by hand. Without it a cut body becomes plain detail (a shape hidden behind another).
 */
function cut(shapes: Sh[], keep: Keep, plates?: 'auto' | 'edge'): Sh[] {
  return shapes.flatMap((s): Sh[] => {
    if (s.k === 'd') return keep(s.x, s.y) ? [s] : [];
    if (s.as === 'plate') return [s];
    const res = s.k === 'a' ? cutArc(s, keep) : s.k === 'r' ? cutPoly(rectPts(s), true, undefined, keep) : cutPoly(s.pts, s.closed, s.r, keep);
    const whole = res === null || (res.length === 1 && res[0] === s);
    const asEdge = (v: Sh): Sh => ({ ...v, body: false, as: 'edge' }) as Sh;
    if (s.as === 'edge' || (plates === 'edge' && s.body)) return whole ? [asEdge(s)] : (res as Sh[]).map(asEdge);
    if (whole) return [s];
    if (plates === 'auto' && s.body) return [{ ...s, as: 'plate' }, ...(res as Sh[]).map(asEdge)];
    return res as Sh[];
  });
}

const boxDist = (x0: number, y0: number, x1: number, y1: number) => (x: number, y: number) =>
  dhypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));
const outBox = (x0: number, y0: number, x1: number, y1: number, g = 2.75): Keep => (x, y) => boxDist(x0, y0, x1, y1)(x, y) > g;
const outCircle = (cx: number, cy: number, r: number, g = 2.5): Keep => (x, y) => dhypot(x - cx, y - cy) > r + g;
const segDist = (ax: number, ay: number, bx: number, by: number, x: number, y: number) => {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return dhypot(x - ax - t * dx, y - ay - t * dy);
};

const BADGE = outBox(15, 15, 21, 21);
/** `under`: a hand-made plate for outlines that are not one closed shape; the bodies then become its edges. */
const badge = (shapes: Sh[], glyph: Prim[], under?: Prim[]): Prim[] => [
  ...(under ?? []),
  ...draw(cut(shapes, BADGE, under ? 'edge' : 'auto')),
  ...glyph,
];
const off = (shapes: Sh[], s: [number, number, number, number] = [3.5, 3.5, 20.5, 20.5], under?: Prim[]): Prim[] => [
  ...(under ?? []),
  ...draw(cut(shapes, (x, y) => segDist(s[0], s[1], s[2], s[3], x, y) > 2.75, under ? 'edge' : 'auto')),
  line(...s),
];

const shieldPath = 'M12 2.5L19.5 5.25V11C19.5 15.75 16.5 19.5 12 21.5C7.5 19.5 4.5 15.75 4.5 11V5.25Z';
const zapPts: Point[] = [[19, 14.5], [16, 18.25], [20, 17.75], [17, 21.5]];
const g = {
  plus: () => [line(18, 15, 18, 21), line(15, 18, 21, 18)],
  minus: () => [line(15, 18, 21, 18)],
  check: () => [poly([[15, 18.25], [17.25, 20.5], [21, 15.75]])],
  x: () => [line(15.5, 15.5, 20.5, 20.5), line(20.5, 15.5, 15.5, 20.5)],
  zap: () => [poly(zapPts)],
  cog: () => [poly(radial(18, 18, [3.6, 3.6, 2.4, 2.4], 6, -15), { closed: true, r: 0.3 })],
  lock: () => [rect(15, 17.5, 6, 4, 1), path('M16.5 17.5V16.25A1.5 1.5 0 0 1 19.5 16.25V17.5')],
  shield: () => place([path(shieldPath)], 0.36, 18, 18),
  cursor: () => [poly([[15, 15], [21.5, 17.5], [18.25, 18.25], [17.5, 21.5]], { closed: true, r: 0.5 })],
  play: () => [poly([[15.5, 14.75], [21.25, 18], [15.5, 21.25]], { closed: true, r: 0.75 })],
  down: () => [line(18, 15, 18, 21), poly([[15.5, 18.5], [18, 21], [20.5, 18.5]])],
  up: () => [line(18, 21, 18, 15), poly([[15.5, 17.5], [18, 15], [20.5, 17.5]])],
  left: () => [line(21, 18, 15, 18), poly([[17.5, 15.5], [15, 18], [17.5, 20.5]])],
  right: () => [line(15, 18, 21, 18), poly([[18.5, 15.5], [21, 18], [18.5, 20.5]])],
  upLeft: () => [line(21, 21, 15.5, 15.5), poly([[15.5, 19.5], [15.5, 15.5], [19.5, 15.5]])],
  downLeft: () => [line(21, 15, 15.5, 20.5), poly([[15.5, 16.5], [15.5, 20.5], [19.5, 20.5]])],
};

const app = (): Sh[] => B(R(3, 3, 18, 18, 5));
const win = (): Sh[] => [...B(R(2.5, 3.5, 19, 17, 3)), L(2.5, 9.5, 21.5, 9.5), D(6, 6.5), D(9, 6.5)];
const mon = (): Sh[] => [...B(R(2.5, 3.5, 19, 13, 2.5)), L(8, 20.5, 16, 20.5), L(12, 16.5, 12, 20.5)];
const mon2 = (inner: Prim[] = []): Prim[] => [
  ...body(rect(2.5, 3, 19, 14, 2.5)),
  ...body(poly([[10, 17], [9, 21, 0.5], [15, 21, 0.5], [14, 17]], { closed: true })),
  ...inner,
];
const phone = (): Sh[] => B(R(6, 2.5, 12, 19, 3));
const tablet = (): Sh[] => B(R(2.5, 4.5, 19, 15, 2.5));
/** The database outline (bodies) and its inner rims; `dbPlate` is the closed shape behind them. */
const db = (): Sh[] => [
  ...B(A(12, 5.5, 8, 3, 180, 360), L(20, 5.5, 20, 18.5), A(12, 18.5, 8, 3, 0, 180), L(4, 18.5, 4, 5.5)),
  A(12, 5.5, 8, 3, 0, 180),
  A(12, 12, 8, 3, 0, 180),
];
const dbPlate = (): Prim[] => plate(path('M4 5.5A8 3 0 0 1 20 5.5V18.5A8 3 0 0 1 4 18.5Z'));
const dbWhole = (): Prim[] => [
  ...body(path('M4 5.5A8 3 0 0 1 20 5.5V18.5A8 3 0 0 1 4 18.5Z')),
  path('M4 5.5A8 3 0 0 0 20 5.5'),
  path('M4 12A8 3 0 0 0 20 12'),
];
const server = (): Sh[] => [...B(R(3, 3, 18, 7.5, 2.5), R(3, 13.5, 18, 7.5, 2.5)), D(7, 6.75), D(10, 6.75), D(7, 17.25), D(10, 17.25)];
const keyboard = (): Sh[] => [
  ...B(R(2, 5, 20, 14, 2.5)),
  D(6, 9), D(10, 9), D(14, 9), D(18, 9), D(6, 12.5), D(10, 12.5), D(14, 12.5), D(18, 12.5),
  L(8, 15.75, 16, 15.75),
];
const laptop = (): Sh[] => [...B(R(4, 4, 16, 11.5, 2)), L(2, 18.75, 22, 18.75)];
const mouse = (): Sh[] => [...B(R(6, 2.5, 12, 19, 6)), L(12, 6.5, 12, 9.5)];
const bug = (): Sh[] => [
  ...B(R(6.5, 8.5, 11, 13, 5.5)),
  A(12, 9.5, 3, 3, 180, 360),
  L(12, 13, 12, 21.5),
  L(3, 15, 6.5, 15), L(17.5, 15, 21, 15),
  L(3.5, 10, 7, 11.75), L(20.5, 10, 17, 11.75),
  L(3.5, 20.5, 7.1, 18.5), L(20.5, 20.5, 16.9, 18.5),
];
const plug = (): Sh[] => [
  L(9, 3, 9, 9), L(15, 3, 15, 9),
  P([[6.5, 12], [6.5, 9], [17.5, 9], [17.5, 12]]),
  A(12, 12, 5.5, 5.5, 0, 180),
  L(12, 17.5, 12, 21.5),
];
const printer = (): Sh[] => [
  P([[6.5, 9], [6.5, 3.5, 1], [17.5, 3.5, 1], [17.5, 9]]),
  P([[6.5, 17.5], [3, 17.5, 2.5], [3, 9, 2.5], [21, 9, 2.5], [21, 17.5, 2.5], [17.5, 17.5]]),
  ...B(R(6.5, 13.5, 11, 8, 1)),
];
const cctv = (): Sh[] => [
  ...B(P([[2.5, 8, 1.5], [17, 4, 1.5], [18.5, 9.5, 1.5], [4, 13.5, 1.5]], true)),
  D(6.75, 9.85),
  P([[12, 11.3], [12, 16.5, 2], [18.5, 16.5]]),
  ...B(R(18.5, 12.5, 3, 8, 1.25)),
];
const gamepad = (): Sh[] => [...B(R(2, 6.5, 20, 11, 5.5)), L(5.5, 12, 9.5, 12), L(7.5, 10, 7.5, 14), D(15.5, 10.5), D(18.25, 13.5)];
const goggles = (): Sh[] =>
  B(P([[2.5, 7, 3], [21.5, 7, 3], [21.5, 17, 3], [15, 17, 1], [13.5, 14.25, 1.5], [10.5, 14.25, 1.5], [9, 17, 1], [2.5, 17, 3]], true));
const router = (): Sh[] => [
  ...B(R(2.5, 13.5, 19, 7, 2.5)),
  D(6.5, 17), D(9.5, 17), L(14, 17, 17.5, 17),
  A(12, 12, 4, 4, 225, 315), A(12, 12, 7.5, 7.5, 225, 315),
];
const corners = (): Sh[] => [
  P([[3, 8], [3, 3, 2.5], [8, 3]]),
  P([[16, 3], [21, 3, 2.5], [21, 8]]),
  P([[21, 16], [21, 21, 2.5], [16, 21]]),
  P([[8, 21], [3, 21, 2.5], [3, 16]]),
];
const serial = (): Sh[] => [
  ...B(P([[2.5, 7, 2], [21.5, 7, 2], [19, 17, 2], [5, 17, 2]], true)),
  D(8, 10.5), D(12, 10.5), D(16, 10.5), D(10, 13.75), D(14, 13.75),
];
const touchpadMouse = (): Sh[] => [
  ...cut([...B(R(2.5, 3, 14, 14, 2.5)), L(2.5, 12.5, 16.5, 12.5), L(9.5, 12.5, 9.5, 17)], outBox(14.5, 9.5, 21.5, 21.5, 2.5)),
  ...B(R(14.5, 9.5, 7, 12, 3.5)),
  L(18, 12.5, 18, 14.5),
];
const laptopPhone = (): Sh[] => [
  ...cut([...B(R(2.5, 3.5, 15, 10.5, 2)), L(2, 17.5, 17.5, 17.5)], outBox(15, 9, 22, 21.5, 2.5)),
  ...B(R(15, 9, 7, 12.5, 2)),
  L(17.5, 18.5, 19.5, 18.5),
];

const rot = (shapes: Sh[], deg: number, cx = 12, cy = 12, s = 1): Sh[] => {
  const c = dcos(rad(deg));
  const n = dsin(rad(deg));
  const t = (p: Point): Point => {
    const dx = (p[0] - cx) * s;
    const dy = (p[1] - cy) * s;
    const q: Point = [cx + dx * c - dy * n, cy + dx * n + dy * c];
    return p.length === 3 ? [q[0], q[1], p[2]] : q;
  };
  return shapes.map((v) => (v.k === 'p' ? { ...v, pts: v.pts.map(t) } : v));
};
const scaleSh = (shapes: Sh[], s: number, x: number, y: number): Sh[] =>
  shapes.map((v): Sh => {
    const X = (a: number) => x + (a - 12) * s;
    const Y = (a: number) => y + (a - 12) * s;
    if (v.k === 'p') return { ...v, pts: v.pts.map((p) => (p.length === 3 ? [X(p[0]), Y(p[1]), p[2]] : [X(p[0]), Y(p[1])]) as Point) };
    if (v.k === 'a') return { ...v, cx: X(v.cx), cy: Y(v.cy), rx: v.rx * s, ry: v.ry * s };
    if (v.k === 'r') return { ...v, x: X(v.x), y: Y(v.y), w: v.w * s, h: v.h * s };
    return { ...v, x: X(v.x), y: Y(v.y) };
  });
/** Mirrors left to right, so an `-off` slash misses the small device of a pair. */
const mirror = (shapes: Sh[]): Sh[] =>
  shapes.map((v): Sh => {
    if (v.k === 'p') return { ...v, pts: v.pts.map((p) => (p.length === 3 ? [24 - p[0], p[1], p[2]] : [24 - p[0], p[1]]) as Point) };
    if (v.k === 'a') return { ...v, cx: 24 - v.cx, a0: 180 - v.a1, a1: 180 - v.a0 };
    if (v.k === 'r') return { ...v, x: 24 - v.x - v.w };
    return { ...v, x: 24 - v.x };
  });
const unplug = (): Sh[] =>
  rot(
    [
      L(12, -1.5, 12, 2.5),
      ...B(P([[10, 2.5, 1], [14, 2.5, 1], [17, 5.5, 3], [17, 8.5, 0.5], [7, 8.5, 0.5], [7, 5.5, 3]], true)),
      L(10, 10.5, 10, 13.5),
      L(14, 10.5, 14, 13.5),
      ...B(P([[7, 13.5, 0.5], [17, 13.5, 0.5], [17, 16.5, 3], [14, 19.5, 1], [10, 19.5, 1], [7, 16.5, 3]], true)),
      L(12, 19.5, 12, 25.5),
    ],
    45,
  );

const chevron = (): Prim[] => [poly([[4, 7], [9, 12], [4, 17]])];
const handset: Point[] = [
  [4, 4, 2], [8.5, 4, 1], [10, 8.5, 1], [8, 10.5, 0.75], [13.5, 16, 0.75], [15.5, 14, 1], [20, 15.5, 1], [20, 20, 2], [4, 20, 12],
];
const handsetS = (): Sh[] => B(P(handset, true));
/** The receiver laid down, as on a hang-up button: a band arched over two feet. */
const hangUp = (): Sh[] => {
  const q = (a: Point, c: Point, b: Point, n: number): Point[] =>
    Array.from({ length: n - 1 }, (_, i) => {
      const t = (i + 1) / n;
      const u = 1 - t;
      return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]] as Point;
    });
  return B(
    P(
      [
        [2.5, 17, 1.25], [8.5, 17, 1.25], [8.5, 14.25, 0.75],
        ...q([8.5, 14.25], [12, 12.5], [15.5, 14.25], 8),
        [15.5, 14.25, 0.75], [15.5, 17, 1.25], [21.5, 17, 1.25], [21.5, 13, 1],
        ...q([21.5, 13], [12, 4], [2.5, 13], 16),
        [2.5, 13, 1],
      ],
      true,
    ),
  );
};

export const devices = defineIcons('devices', {
  'app-check': { draw: badge(app(), g.check()) },
  'app-dot': {
    tags: ['notification', 'badge'],
    draw: [
      ...plate(path('M13.6 3H8A5 5 0 0 0 3 8V16A5 5 0 0 0 8 21H16A5 5 0 0 0 21 16V10.4A5.5 5.5 0 0 1 13.6 3Z', { sharp: 'M13.6 3H3V21H21V10.4A5.5 5.5 0 0 1 13.6 3Z' })),
      ...draw(cut(app(), outCircle(18.5, 5.5, 3), 'edge')),
      ...body(circle(18.5, 5.5, 3)),
    ],
  },
  'app-minus': { draw: badge(app(), g.minus()) },
  'app-plus': { tags: ['add', 'install'], draw: badge(app(), g.plus()) },
  'app-x': { tags: ['remove', 'uninstall'], draw: badge(app(), g.x()) },
  'app-window': { tags: ['browser', 'program'], draw: draw(win()) },
  'app-window-2': {
    tags: ['windows', 'multitask'],
    draw: [
      ...body(rect(2.5, 7, 15.5, 13.5, 2.5)),
      line(2.5, 11.5, 18, 11.5),
      poly([[6, 7], [6, 3.5, 2.5], [21.5, 3.5, 2.5], [21.5, 16.5, 2.5], [18, 16.5]]),
    ],
  },
  'app-window-check': { draw: badge(win(), g.check()) },
  'app-window-cursor': { tags: ['click', 'pointer'], draw: badge(win(), g.cursor()) },
  'app-window-frown': {
    tags: ['error', 'crash'],
    draw: [...draw(win()), dot(9, 13.5), dot(15, 13.5), ...draw([A(12, 20, 3.75, 3.75, 225, 315)])],
  },
  'app-window-minus': { draw: badge(win(), g.minus()) },
  'app-window-off': { draw: off(win()) },
  'app-window-plus': { tags: ['new window'], draw: badge(win(), g.plus()) },
  'app-window-shield': { tags: ['secure', 'protected'], draw: badge(win(), g.shield()) },
  'app-window-terminal': {
    tags: ['console', 'shell'],
    draw: [...draw(win()), poly([[6.5, 12.5], [9, 15], [6.5, 17.5]]), line(11, 17.5, 15.5, 17.5)],
  },
  'app-window-x': { tags: ['close'], draw: badge(win(), g.x()) },

  battery: { tags: ['power', 'empty'], draw: [...body(rect(2, 6, 16.5, 12, 3)), line(21.5, 10, 21.5, 14)] },
  'battery-charging': {
    tags: ['power', 'charge'],
    draw: [...body(rect(2, 6, 16.5, 12, 3)), line(21.5, 10, 21.5, 14), poly([[11.5, 9], [8.5, 12.25], [12, 12], [9, 15]])],
  },
  'battery-full': {
    tags: ['power'],
    draw: [...body(rect(2, 6, 16.5, 12, 3)), line(21.5, 10, 21.5, 14), line(6.25, 10, 6.25, 14), line(10.25, 10, 10.25, 14), line(14.25, 10, 14.25, 14)],
  },
  'battery-low': { tags: ['power'], draw: [...body(rect(2, 6, 16.5, 12, 3)), line(21.5, 10, 21.5, 14), line(6.25, 10, 6.25, 14)] },
  'battery-medium': {
    tags: ['power'],
    draw: [...body(rect(2, 6, 16.5, 12, 3)), line(21.5, 10, 21.5, 14), line(6.25, 10, 6.25, 14), line(10.25, 10, 10.25, 14)],
  },
  binary: {
    tags: ['bits', 'digits'],
    draw: [
      rect(4.5, 3, 5, 7, 2.5),
      poly([[15, 4.5], [17, 3], [17, 10]]),
      poly([[5, 15.5], [7, 14], [7, 21]]),
      rect(14.5, 14, 5, 7, 2.5),
    ],
  },
  bluetooth: { tags: ['wireless'], draw: [poly([[7, 7.5], [17, 16.5], [12, 21], [12, 3], [17, 7.5], [7, 16.5]], { r: 0.5 })] },
  'bluetooth-connected': {
    tags: ['wireless', 'paired'],
    draw: [poly([[7, 7.5], [17, 16.5], [12, 21], [12, 3], [17, 7.5], [7, 16.5]], { r: 0.5 }), dot(3.75, 12), dot(20.25, 12)],
  },
  'bluetooth-searching': {
    tags: ['wireless', 'pairing'],
    draw: [
      poly([[4, 7.5], [14, 16.5], [9, 21], [9, 3], [14, 7.5], [4, 16.5]], { r: 0.5 }),
      ...draw([A(12.5, 12, 4.5, 4.5, -40, 40), A(12.5, 12, 8, 8, -45, 45)]),
    ],
  },
  bug: { tags: ['debug', 'issue'], draw: draw(bug()) },
  cable: {
    tags: ['connector', 'wire'],
    draw: [
      ...body(rect(3, 5.5, 6, 5.5, 1.5), rect(15, 13, 6, 5.5, 1.5)),
      line(4.75, 2.5, 4.75, 5.5), line(7.25, 2.5, 7.25, 5.5),
      line(16.75, 18.5, 16.75, 21.5), line(19.25, 18.5, 19.25, 21.5),
      path('M6 11C6 17.5 18 6.5 18 13'),
    ],
  },
  calculator: {
    tags: ['math'],
    draw: [
      ...body(rect(4.5, 2.5, 15, 19, 3)),
      rect(7.5, 5.5, 9, 4, 1),
      dot(8.5, 13.5), dot(12, 13.5), dot(15.5, 13.5), dot(8.5, 17.5), dot(12, 17.5), dot(15.5, 17.5),
    ],
  },
  'card-sim': {
    tags: ['sim', 'mobile'],
    draw: [
      ...body(poly([[5, 2.5, 2.5], [14, 2.5, 0.75], [19, 7.5, 0.75], [19, 21.5, 2.5], [5, 21.5, 2.5]], { closed: true })),
      rect(8.5, 11, 7, 7.5, 1.5),
      line(8.5, 14.75, 15.5, 14.75),
    ],
  },
  cctv: { tags: ['camera', 'surveillance'], draw: draw(cctv()) },
  'cctv-off': { tags: ['camera', 'surveillance'], draw: off(cctv()) },
  'circuit-board': {
    tags: ['pcb', 'electronics'],
    draw: [
      ...body(rect(3, 3, 18, 18, 3)),
      circle(8, 8, 1.5),
      poly([[8, 9.5], [8, 12.5, 1], [12, 16.5, 1], [12, 21]]),
      circle(16, 12, 1.5),
      poly([[16, 10.5], [16, 7.5, 1], [13, 4.5, 1], [13, 3]]),
    ],
  },
  code: { draw: [poly([[8, 7], [3, 12], [8, 17]]), poly([[16, 7], [21, 12], [16, 17]]), line(14, 4.5, 10, 19.5)] },
  'code-panel': {
    tags: ['editor', 'source'],
    draw: [...body(rect(3, 3, 18, 18, 3)), poly([[10, 8.5], [6.5, 12], [10, 15.5]]), poly([[14, 8.5], [17.5, 12], [14, 15.5]])],
  },
  'code-xml': {
    tags: ['markup', 'html', 'tag'],
    draw: [poly([[7.5, 5.5], [2, 12], [7.5, 18.5]]), poly([[16.5, 5.5], [22, 12], [16.5, 18.5]]), line(13.5, 8, 10.5, 16)],
  },
  'computer-classic': {
    tags: ['retro', 'desktop'],
    draw: [
      ...body(rect(4.5, 2.5, 15, 16.5, 3)),
      rect(7.5, 5.5, 9, 7, 1.5),
      line(12.5, 15.75, 16, 15.75),
      poly([[6.5, 19], [6.5, 21.5], [17.5, 21.5], [17.5, 19]]),
    ],
  },
  cpu: {
    tags: ['processor', 'chip'],
    draw: [
      ...body(rect(5.5, 5.5, 13, 13, 2.5)),
      rect(9, 9, 6, 6, 1),
      line(9.5, 2.5, 9.5, 5.5), line(14.5, 2.5, 14.5, 5.5),
      line(9.5, 18.5, 9.5, 21.5), line(14.5, 18.5, 14.5, 21.5),
      line(2.5, 9.5, 5.5, 9.5), line(2.5, 14.5, 5.5, 14.5),
      line(18.5, 9.5, 21.5, 9.5), line(18.5, 14.5, 21.5, 14.5),
    ],
  },
  database: { tags: ['storage', 'data'], draw: dbWhole() },
  'database-arrow-down': { tags: ['import'], draw: badge(db(), g.down(), dbPlate()) },
  'database-arrow-left': { draw: badge(db(), g.left(), dbPlate()) },
  'database-arrow-right': { draw: badge(db(), g.right(), dbPlate()) },
  'database-arrow-up': { tags: ['export'], draw: badge(db(), g.up(), dbPlate()) },
  'database-check': { draw: badge(db(), g.check(), dbPlate()) },
  'database-cog': { tags: ['settings'], draw: badge(db(), g.cog(), dbPlate()) },
  'database-minus': { draw: badge(db(), g.minus(), dbPlate()) },
  'database-off': { draw: off(db(), undefined, dbPlate()) },
  'database-plus': { tags: ['add'], draw: badge(db(), g.plus(), dbPlate()) },
  'database-x': { tags: ['delete'], draw: badge(db(), g.x(), dbPlate()) },
  'database-zap': { tags: ['fast', 'cache'], draw: badge(db(), g.zap(), dbPlate()) },
  'ethernet-port': {
    tags: ['network', 'lan', 'rj45'],
    draw: [
      ...body(poly([[3, 4, 2.5], [21, 4, 2.5], [21, 16, 2.5], [17, 16, 0.5], [17, 20, 0.5], [7, 20, 0.5], [7, 16, 0.5], [3, 16, 2.5]], { closed: true })),
      line(7.5, 8, 7.5, 10.5), line(10.5, 8, 10.5, 10.5), line(13.5, 8, 13.5, 10.5), line(16.5, 8, 16.5, 10.5),
    ],
  },
  fax: {
    tags: ['machine'],
    draw: [
      ...body(rect(3, 9.5, 18, 11.5, 2.5)),
      poly([[7, 9.5], [7, 3, 1], [17, 3, 1], [17, 9.5]]),
      rect(6, 12.5, 5.5, 5.5, 1),
      dot(14.5, 13.25), dot(17.5, 13.25), dot(14.5, 17), dot(17.5, 17),
    ],
  },
  focus: { tags: ['target', 'aim'], draw: [...draw(corners()), ...body(circle(12, 12, 3))] },
  gamepad: { tags: ['controller', 'game'], draw: draw(gamepad()) },
  'gamepad-directional': {
    tags: ['d-pad', 'controller'],
    draw: [
      ...body(
        poly(
          [[9, 3, 1.5], [15, 3, 1.5], [15, 9, 0.75], [21, 9, 1.5], [21, 15, 1.5], [15, 15, 0.75], [15, 21, 1.5], [9, 21, 1.5], [9, 15, 0.75], [3, 15, 1.5], [3, 9, 1.5], [9, 9, 0.75]],
          { closed: true },
        ),
      ),
      dot(12, 12),
    ],
  },
  'gamepad-off': { tags: ['controller', 'game'], draw: off(gamepad()) },
  'hard-drive': {
    tags: ['storage'],
    draw: [
      ...body(rect(2.5, 12, 19, 8.5, 2.5)),
      poly([[3, 12.5], [5.6, 5.25, 1.5], [18.4, 5.25, 1.5], [21, 12.5]]),
      dot(6.5, 16.25),
      dot(9.5, 16.25),
    ],
  },
  'hard-drive-download': {
    tags: ['storage', 'save'],
    draw: [
      line(12, 2.5, 12, 9.5),
      poly([[8.5, 6], [12, 9.5], [15.5, 6]]),
      ...body(rect(2.5, 13, 19, 8.5, 2.5)),
      dot(6.5, 17.25),
      dot(9.5, 17.25),
    ],
  },
  'hard-drive-upload': {
    tags: ['storage', 'backup'],
    draw: [
      line(12, 9.5, 12, 2.5),
      poly([[8.5, 6], [12, 2.5], [15.5, 6]]),
      ...body(rect(2.5, 13, 19, 8.5, 2.5)),
      dot(6.5, 17.25),
      dot(9.5, 17.25),
    ],
  },
  network: {
    tags: ['topology', 'tree', 'lan'],
    draw: [
      ...body(rect(9, 2.5, 6, 6, 1.5), rect(2.5, 15.5, 6, 6, 1.5), rect(15.5, 15.5, 6, 6, 1.5)),
      line(12, 8.5, 12, 12),
      poly([[5.5, 15.5], [5.5, 12, 1.5], [18.5, 12, 1.5], [18.5, 15.5]]),
    ],
  },
  joystick: {
    tags: ['game', 'controller'],
    draw: [...body(rect(3.5, 15.5, 17, 6, 2), circle(12, 6.5, 3)), line(12, 15.5, 12, 9.5)],
  },
  keyboard: { tags: ['typing', 'keys'], draw: draw(keyboard()) },
  'keyboard-lock': { draw: badge(keyboard(), g.lock()) },
  'keyboard-off': { draw: off(keyboard()) },
  laptop: { tags: ['computer', 'notebook'], draw: draw(laptop()) },
  'laptop-off': { draw: off(laptop()) },
  'laptop-smartphone': { tags: ['devices', 'responsive'], draw: draw(laptopPhone()) },
  'laptop-smartphone-off': { tags: ['devices'], draw: off(mirror(laptopPhone())) },
  monitor: { tags: ['desktop', 'screen'], draw: [...body(rect(2.5, 3.5, 19, 13, 2.5)), line(8, 20.5, 16, 20.5), line(12, 16.5, 12, 20.5)] },
  'monitor-2': { tags: ['desktop', 'screen'], draw: mon2() },
  'monitor-2-activity': { tags: ['pulse'], draw: mon2([poly([[6.5, 10], [9, 10], [10.5, 7], [13.5, 13], [15, 10], [17.5, 10]], { r: 0.5 })]) },
  'monitor-2-arrow-down': { tags: ['download'], draw: mon2([line(12, 6.5, 12, 13.5), poly([[9, 10.5], [12, 13.5], [15, 10.5]])]) },
  'monitor-2-arrow-in-up-right': { tags: ['share', 'open'], draw: mon2([line(9, 13, 15, 7), poly([[10.5, 7], [15, 7], [15, 11.5]])]) },
  'monitor-2-arrow-up': { tags: ['upload'], draw: mon2([line(12, 13.5, 12, 6.5), poly([[9, 9.5], [12, 6.5], [15, 9.5]])]) },
  'monitor-2-check': { draw: mon2([poly([[8.5, 10], [11, 12.5], [15.5, 7.5]])]) },
  'monitor-2-cog': { tags: ['settings'], draw: mon2([poly(radial(12, 10, [3.75, 3.75, 2.5, 2.5], 6, -15), { closed: true, r: 0.3 })]) },
  'monitor-2-dot': {
    tags: ['notification'],
    draw: [
      ...plate(path('M14.15 3H5A2.5 2.5 0 0 0 2.5 5.5V14.5A2.5 2.5 0 0 0 5 17H19A2.5 2.5 0 0 0 21.5 14.5V9.62A5.25 5.25 0 0 1 14.15 3Z', { sharp: 'M14.15 3H2.5V17H21.5V9.62A5.25 5.25 0 0 1 14.15 3Z' })),
      ...draw(cut(B(R(2.5, 3, 19, 14, 2.5)), outCircle(19, 5, 2.75), 'edge')),
      ...body(poly([[10, 17], [9, 21, 0.5], [15, 21, 0.5], [14, 17]], { closed: true })),
      ...body(circle(19, 5, 2.75)),
    ],
  },
  'monitor-2-minus': { draw: mon2([line(9, 10, 15, 10)]) },
  'monitor-2-pause': { draw: mon2([line(10, 7.5, 10, 12.5), line(14, 7.5, 14, 12.5)]) },
  'monitor-2-play': { tags: ['video'], draw: mon2([poly([[10, 7], [15, 10], [10, 13]], { closed: true, r: 0.75 })]) },
  'monitor-2-plus': { draw: mon2([line(12, 7, 12, 13), line(9, 10, 15, 10)]) },
  'monitor-2-return': { tags: ['enter'], draw: mon2([poly([[15.5, 6.5], [15.5, 10.5, 1.5], [8.5, 10.5]]), poly([[11, 8], [8.5, 10.5], [11, 13]])]) },
  'monitor-2-stop': { draw: mon2([rect(9.5, 7.5, 5, 5, 1)]) },
  'monitor-2-user': { tags: ['remote', 'session'], draw: mon2([circle(12, 7.75, 2), path('M7.75 17A4.25 4.25 0 0 1 16.25 17')]) },
  'monitor-2-x': { draw: mon2([line(9.5, 7.5, 14.5, 12.5), line(14.5, 7.5, 9.5, 12.5)]) },
  'monitor-2-zap': { draw: mon2([poly([[13, 6.5], [9.75, 10.5], [14.25, 9.75], [11, 13.75]])]) },
  'monitor-off': { draw: off(mon()) },
  'monitor-smartphone': {
    tags: ['devices', 'responsive'],
    draw: draw([
      ...cut([...B(R(2.5, 3, 16, 11.5, 2.5)), L(9, 14.5, 9, 18.5), L(5.5, 18.5, 12.5, 18.5)], outBox(15.5, 9, 22, 21.5, 2.5)),
      ...B(R(15.5, 9, 6.5, 12.5, 2)),
      L(17.75, 18.5, 19.75, 18.5),
    ]),
  },
  'monitor-speaker': {
    tags: ['audio', 'desktop'],
    draw: [
      ...body(rect(2, 4, 10.5, 10, 2)),
      line(7.25, 14, 7.25, 17.5),
      line(4.5, 17.5, 10, 17.5),
      rect(15.5, 3.5, 6, 17, 2),
      circle(18.5, 15, 1.5),
      dot(18.5, 8),
    ],
  },
  mouse: { tags: ['pointer'], draw: draw(mouse()) },
  'mouse-lock': { draw: badge(mouse(), g.lock()) },
  'mouse-off': { draw: off(mouse()) },
  phone: { tags: ['call', 'telephone'], draw: draw(handsetS()) },
  'phone-call': { tags: ['ringing'], draw: [...draw(handsetS()), ...draw([A(13.5, 10.5, 3.5, 3.5, 270, 360), A(13.5, 10.5, 7, 7, 270, 360)])] },
  'phone-forwarded': { tags: ['redirect'], draw: [...draw(handsetS()), line(14, 6.5, 20.5, 6.5), poly([[17.5, 3.5], [20.5, 6.5], [17.5, 9.5]])] },
  'phone-incoming': { tags: ['received'], draw: [...draw(handsetS()), line(20.5, 3.5, 14.5, 9.5), poly([[14.5, 5], [14.5, 9.5], [19, 9.5]])] },
  'phone-missed': { draw: [...draw(handsetS()), line(15, 4, 20, 9), line(20, 4, 15, 9)] },
  'phone-off': { tags: ['hang up'], draw: off(hangUp()) },
  'phone-outgoing': { tags: ['dial'], draw: [...draw(handsetS()), line(14.5, 9.5, 20.5, 3.5), poly([[16, 3.5], [20.5, 3.5], [20.5, 8]])] },
  'phone-pause': { tags: ['hold'], draw: [...draw(handsetS()), line(15.5, 3.5, 15.5, 9.5), line(19.5, 3.5, 19.5, 9.5)] },
  'play-bug': { tags: ['debug', 'run'], draw: [...draw(scaleSh(bug().slice(0, 8), 0.66, 8.75, 9)), ...g.play()] },
  plug: {
    tags: ['integration', 'connect'],
    draw: [...body(path('M6.5 9H17.5V12A5.5 5.5 0 0 1 6.5 12Z')), line(9, 3, 9, 9), line(15, 3, 15, 9), line(12, 17.5, 12, 21.5)],
  },
  'plug-circle': {
    tags: ['power', 'connect'],
    draw: inCircle([path('M6.5 9H17.5V12A5.5 5.5 0 0 1 6.5 12Z'), line(9, 3, 9, 9), line(15, 3, 15, 9), line(12, 17.5, 12, 21.5)]),
  },
  'plug-zap': { tags: ['power', 'charge'], draw: badge(plug(), g.zap()) },
  printer: {
    draw: [
      poly([[6.5, 9], [6.5, 3.5, 1], [17.5, 3.5, 1], [17.5, 9]]),
      poly([[6.5, 17.5], [3, 17.5, 2.5], [3, 9, 2.5], [21, 9, 2.5], [21, 17.5, 2.5], [17.5, 17.5]]),
      ...body(rect(6.5, 13.5, 11, 8, 1)),
    ],
  },
  'printer-off': { draw: off(printer()) },
  'qr-code': {
    tags: ['scan', 'barcode'],
    draw: [
      ...body(rect(3, 3, 7, 7, 1.5), rect(14, 3, 7, 7, 1.5), rect(3, 14, 7, 7, 1.5)),
      dot(6.5, 6.5), dot(17.5, 6.5), dot(6.5, 17.5),
      dot(14.5, 14.5), line(17.5, 14.5, 20.5, 14.5), line(14.5, 17.5, 14.5, 20.5), dot(18, 18), line(17.5, 20.5, 20.5, 20.5),
    ],
  },
  'rectangle-goggles': { tags: ['vr', 'headset'], draw: draw(goggles()) },
  'rectangle-goggles-off': { tags: ['vr', 'headset'], draw: off(goggles()) },
  regex: {
    tags: ['pattern', 'search'],
    draw: [line(16, 3.5, 16, 12.5), line(12.1, 5.75, 19.9, 10.25), line(12.1, 10.25, 19.9, 5.75), ...body(circle(6.5, 17.5, 2.5))],
  },
  'remote-control': {
    tags: ['tv', 'remote'],
    draw: [
      ...body(rect(6.5, 2.5, 11, 19, 3)),
      circle(12, 7, 1.75),
      dot(9.75, 12), dot(14.25, 12), dot(9.75, 15.5), dot(14.25, 15.5),
    ],
  },
  router: { tags: ['wifi', 'network'], draw: draw(router()) },
  'router-off': { tags: ['wifi', 'network'], draw: off(router()) },
  scan: { tags: ['frame', 'capture'], draw: draw(corners()) },
  'scan-barcode': { tags: ['product'], draw: [...draw(corners()), line(8, 8, 8, 16), line(12, 8, 12, 16), line(16, 8, 16, 16)] },
  'scan-box': {
    tags: ['package', '3d'],
    draw: [
      ...draw(corners()),
      ...body(poly(radial(12, 12, [4.75], 6), { closed: true, r: 0.75 })),
      line(12, 12, 12, 16.75), line(12, 12, 7.9, 9.65), line(12, 12, 16.1, 9.65),
    ],
  },
  'scan-box-off': {
    tags: ['package', '3d'],
    draw: off(
      [...corners(), ...B(P(radial(12, 12, [4.75], 6), true, 0.75)), L(12, 12, 12, 16.75), L(12, 12, 7.9, 9.65), L(12, 12, 16.1, 9.65)],
      [6, 6, 18, 18],
    ),
  },
  'scan-check': { tags: ['verify'], draw: [...draw(corners()), poly([[8, 12.25], [10.75, 15], [16, 9.25]])] },
  'scan-eye': {
    tags: ['view', 'inspect'],
    draw: [
      ...draw(corners()),
      ...place(body(path('M2.5 12C4.6 7.6 8 5.5 12 5.5S19.4 7.6 21.5 12C19.4 16.4 16 18.5 12 18.5S4.6 16.4 2.5 12Z')), 0.55),
      dot(12, 12),
    ],
  },
  'scan-line': { draw: [...draw(corners()), line(2.5, 12, 21.5, 12)] },
  'scan-plus': { draw: [...draw(corners()), line(12, 8.5, 12, 15.5), line(8.5, 12, 15.5, 12)] },
  'scan-qr-code': {
    tags: ['barcode'],
    draw: [...draw(corners()), rect(7.5, 7.5, 3, 3, 0.5), rect(13.5, 7.5, 3, 3, 0.5), rect(7.5, 13.5, 3, 3, 0.5), dot(15, 15)],
  },
  'scan-search': { tags: ['find', 'lens'], draw: [...draw(corners()), circle(11, 11, 3.5), line(13.75, 13.75, 16.5, 16.5)] },
  'scan-text': { tags: ['ocr', 'recognize'], draw: [...draw(corners()), line(8, 8.5, 16, 8.5), line(8, 12, 16, 12), line(8, 15.5, 13, 15.5)] },
  'scan-zap': { tags: ['quick'], draw: [...draw(corners()), poly([[13.5, 7.5], [9.5, 12.5], [14.5, 11.5], [10.5, 16.5]])] },
  'security-key': {
    tags: ['2fa', 'passkey', 'hardware'],
    draw: [
      ...body(rect(2.5, 7.5, 13.5, 9, 3)),
      poly([[16, 9.5], [21, 9.5, 1], [21, 14.5, 1], [16, 14.5]]),
      circle(8.25, 12, 2),
    ],
  },
  'serial-port': { tags: ['rs232', 'connector'], draw: draw(serial()) },
  'serial-port-off': { tags: ['rs232', 'connector'], draw: off(serial()) },
  server: { tags: ['hosting', 'rack'], draw: draw(server()) },
  'server-minus': { draw: badge(server(), g.minus()) },
  'server-off': { tags: ['down'], draw: off(server()) },
  'server-plus': { tags: ['add'], draw: badge(server(), g.plus()) },
  'server-zap': { tags: ['power'], draw: badge(server(), g.zap()) },
  shredder: {
    tags: ['destroy', 'paper'],
    draw: [
      poly([[6.5, 9.5], [6.5, 3, 1], [17.5, 3, 1], [17.5, 9.5]]),
      line(9.5, 6.25, 14.5, 6.25),
      ...body(rect(2.5, 9.5, 19, 6, 2)),
      line(7, 15.5, 7, 20.5), line(10.33, 15.5, 10.33, 21.5), line(13.67, 15.5, 13.67, 19.5), line(17, 15.5, 17, 21),
    ],
  },
  smartphone: { tags: ['mobile', 'phone'], draw: [...body(rect(6, 2.5, 12, 19, 3)), line(10.5, 18, 13.5, 18)] },
  'smartphone-arrow-down': { draw: badge(phone(), g.down()) },
  'smartphone-arrow-down-left': { draw: badge(phone(), g.downLeft()) },
  'smartphone-arrow-in-down-right': { draw: [...draw(phone()), line(9, 9, 15, 15), poly([[15, 10.5], [15, 15], [10.5, 15]])] },
  'smartphone-arrow-in-right': { draw: [...draw(phone()), line(8.5, 12, 15, 12), poly([[12, 9], [15, 12], [12, 15]])] },
  'smartphone-arrow-in-up': { draw: [...draw(phone()), line(12, 15.5, 12, 8.5), poly([[9, 11.5], [12, 8.5], [15, 11.5]])] },
  'smartphone-arrow-in-up-right': { draw: [...draw(phone()), line(9, 15, 15, 9), poly([[10.5, 9], [15, 9], [15, 13.5]])] },
  'smartphone-arrow-left': { draw: badge(phone(), g.left()) },
  'smartphone-arrow-up-left': { draw: badge(phone(), g.upLeft()) },
  'smartphone-cast': {
    tags: ['mirror', 'stream'],
    draw: [
      ...draw(cut([...B(R(9, 2.5, 12, 19, 3)), L(13.5, 18, 16.5, 18)], outCircle(3.5, 20.5, 6.5, 2.75), 'auto')),
      ...draw([A(3.5, 20.5, 3, 3, 270, 360), A(3.5, 20.5, 6.5, 6.5, 270, 360)]),
    ],
  },
  'smartphone-check': { draw: badge(phone(), g.check()) },
  'smartphone-horizontal': { tags: ['landscape', 'mobile'], draw: [...body(rect(2.5, 6, 19, 12, 3)), line(18, 10.5, 18, 13.5)] },
  'smartphone-minus': { draw: badge(phone(), g.minus()) },
  'smartphone-nfc': {
    tags: ['contactless', 'tap'],
    draw: [
      ...body(rect(3, 3, 10, 18, 2.5)),
      line(6.5, 18, 9.5, 18),
      ...draw([A(12, 12, 5, 5, -40, 40), A(12, 12, 8.5, 8.5, -40, 40)]),
    ],
  },
  'smartphone-plus': { draw: badge(phone(), g.plus()) },
  'smartphone-ringing': {
    tags: ['vibrate', 'call'],
    draw: [...body(rect(7, 2.5, 10, 19, 3)), line(10.5, 18, 13.5, 18), line(3.75, 9, 3.75, 15), line(20.25, 9, 20.25, 15)],
  },
  'smartphone-x': { draw: badge(phone(), g.x()) },
  'smartphone-zap': { tags: ['charging'], draw: badge(phone(), g.zap()) },
  tablet: { tags: ['ipad', 'device'], draw: [...draw(tablet()), line(10.5, 16.5, 13.5, 16.5)] },
  'tablet-arrow-down': { draw: badge(tablet(), g.down()) },
  'tablet-arrow-in-right': { draw: [...draw(tablet()), line(8, 12, 15.5, 12), poly([[12.5, 9], [15.5, 12], [12.5, 15]])] },
  'tablet-arrow-in-up': { draw: [...draw(tablet()), line(12, 15.5, 12, 8.5), poly([[9, 11.5], [12, 8.5], [15, 11.5]])] },
  'tablet-arrow-left': { draw: badge(tablet(), g.left()) },
  'tablet-check': { draw: badge(tablet(), g.check()) },
  'tablet-minus': { draw: badge(tablet(), g.minus()) },
  'tablet-plus': { draw: badge(tablet(), g.plus()) },
  'tablet-vertical': { tags: ['ipad', 'portrait'], draw: [...body(rect(4, 2.5, 16, 19, 2.5)), line(10.5, 18, 13.5, 18)] },
  'tablet-x': { draw: badge(tablet(), g.x()) },
  'tablet-zap': { tags: ['charging'], draw: badge(tablet(), g.zap()) },
  terminal: { draw: [poly([[4, 7], [9, 12], [4, 17]]), line(12, 17, 20, 17)] },
  'terminal-asterisk': {
    tags: ['password', 'prompt'],
    draw: [...chevron(), line(16, 11, 16, 18), line(12.97, 12.75, 19.03, 16.25), line(12.97, 16.25, 19.03, 12.75)],
  },
  'terminal-cursor': { tags: ['prompt', 'caret'], draw: [...chevron(), rect(12, 12.5, 7, 4.5, 1)] },
  'terminal-lock': { tags: ['secure', 'shell'], draw: [...chevron(), ...g.lock()] },
  'terminal-plus': { tags: ['new terminal'], draw: [...chevron(), ...g.plus()] },
  'touchpad-mouse': { tags: ['trackpad', 'pointer'], draw: draw(touchpadMouse()) },
  'touchpad-mouse-off': { tags: ['trackpad', 'pointer'], draw: off(mirror(touchpadMouse())) },
  tv: { tags: ['television', 'screen'], draw: [...body(rect(2.5, 7, 19, 13.5, 2.5)), poly([[7, 2.5], [12, 7], [17, 2.5]])] },
  unplug: { tags: ['disconnect'], draw: draw(unplug()) },
  usb: {
    tags: ['port', 'connector'],
    draw: [
      poly([[10, 5], [12, 2.5], [14, 5]]),
      line(12, 2.5, 12, 16.75),
      ...body(circle(12, 19, 2.25)),
      poly([[12, 15], [7, 12, 1], [7, 9.5]]),
      circle(7, 8, 1.5),
      poly([[12, 12.5], [17, 10, 1], [17, 8]]),
      rect(15.5, 5, 3, 3, 0.5),
    ],
  },
  'usb-drive': {
    tags: ['flash drive', 'stick'],
    draw: [
      poly([[8.5, 8.5], [8.5, 3, 1], [15.5, 3, 1], [15.5, 8.5]]),
      ...body(rect(6, 8.5, 12, 13, 3)),
      dot(10.5, 5.75),
      dot(13.5, 5.75),
    ],
  },
  'vision-pro': {
    tags: ['vr', 'headset', 'spatial'],
    draw: [...body(rect(2.5, 7, 19, 10, 5)), path('M9.5 17A2.5 2.5 0 0 1 14.5 17')],
  },
  watch: {
    tags: ['smartwatch', 'time'],
    draw: [
      ...body(rect(6, 6, 12, 12, 3.5)),
      poly([[8.5, 6], [9.25, 2.5, 1], [14.75, 2.5, 1], [15.5, 6]]),
      poly([[8.5, 18], [9.25, 21.5, 1], [14.75, 21.5, 1], [15.5, 18]]),
      poly([[12, 9.5], [12, 12], [14, 13]]),
    ],
  },
  webcam: {
    tags: ['camera', 'video call'],
    draw: [...body(circle(12, 10, 7.5)), circle(12, 10, 3), line(12, 17.5, 12, 21), line(7, 21, 17, 21)],
  },
});
