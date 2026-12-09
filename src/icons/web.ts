import { body, circle, dacos, datan2, dcos, defineIcons, detail, dhypot, dot, dsin, dtan, edge, line, path, place, plate, poly, radial, rect, type Point, type Prim } from '../core.ts';

type P = [number, number];
type Seg = { k: 'L'; a: P; b: P } | { k: 'A'; c: P; r: number; t0: number; t1: number };
type Shape = { r: Seg[]; s: Seg[]; closed: boolean };

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const ang = (c: P, p: P) => datan2(p[1] - c[1], p[0] - c[0]);
const at = (s: Seg, u: number): P => {
  if (s.k === 'L') return [s.a[0] + (s.b[0] - s.a[0]) * u, s.a[1] + (s.b[1] - s.a[1]) * u];
  const t = s.t0 + (s.t1 - s.t0) * u;
  return [s.c[0] + s.r * dcos(t), s.c[1] + s.r * dsin(t)];
};
const sub = (s: Seg, u0: number, u1: number): Seg =>
  s.k === 'L' ? { k: 'L', a: at(s, u0), b: at(s, u1) } : { ...s, t0: s.t0 + (s.t1 - s.t0) * u0, t1: s.t0 + (s.t1 - s.t0) * u1 };
const num = (v: number) => String(Math.round(v * 100) / 100);

function toD(chain: Seg[], close: boolean): string {
  const p0 = at(chain[0], 0);
  let d = `M${num(p0[0])} ${num(p0[1])}`;
  for (const s of chain) {
    const e = at(s, 1);
    d += s.k === 'L'
      ? `L${num(e[0])} ${num(e[1])}`
      : `A${num(s.r)} ${num(s.r)} 0 ${Math.abs(s.t1 - s.t0) > Math.PI ? 1 : 0} ${s.t1 > s.t0 ? 1 : 0} ${num(e[0])} ${num(e[1])}`;
  }
  return close ? d + 'Z' : d;
}

const L = (a: P, b: P): Seg => ({ k: 'L', a, b });
const arc = (cx: number, cy: number, r: number, a0: number, a1: number): Seg => ({ k: 'A', c: [cx, cy], r, t0: a0 * RAD, t1: a1 * RAD });
const ring = (cx: number, cy: number, r: number): Seg[] => [arc(cx, cy, r, -90, 90), arc(cx, cy, r, 90, 270)];

function arcFrom(p1: P, p2: P, r: number, large: 0 | 1, sweep: 0 | 1): Seg {
  const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2;
  const dx = p2[0] - p1[0], dy = p2[1] - p1[1], d = dhypot(dx, dy);
  const h = Math.sqrt(Math.max(0, r * r - (d / 2) ** 2));
  for (const sign of [1, -1]) {
    const c: P = [mx - (dy / d) * h * sign, my + (dx / d) * h * sign];
    const t0 = ang(c, p1);
    let t1 = ang(c, p2);
    if (sweep) while (t1 <= t0) t1 += TAU;
    else while (t1 >= t0) t1 -= TAU;
    if ((Math.abs(t1 - t0) > Math.PI) === (large === 1)) return { k: 'A', c, r: Math.max(r, d / 2), t0, t1 };
  }
  throw new Error('arc');
}

function polySegs(pts: Point[], closed: boolean, sharp: boolean): Seg[] {
  const m = pts.length;
  const cs = pts.map((pt, i) => {
    if (sharp || (!closed && (i === 0 || i === m - 1))) return null;
    const r = pt[2] ?? 0;
    if (r <= 0) return null;
    const pr = pts[(i - 1 + m) % m], nx = pts[(i + 1) % m];
    const v1: P = [pr[0] - pt[0], pr[1] - pt[1]], v2: P = [nx[0] - pt[0], nx[1] - pt[1]];
    const l1 = dhypot(...v1), l2 = dhypot(...v2);
    const theta = dacos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (l1 * l2))));
    if (theta > Math.PI - 1e-3) return null;
    const t = Math.min(r / dtan(theta / 2), Math.min(l1, l2) / 2);
    const rr = t * dtan(theta / 2);
    const a: P = [pt[0] + (v1[0] / l1) * t, pt[1] + (v1[1] / l1) * t];
    const b: P = [pt[0] + (v2[0] / l2) * t, pt[1] + (v2[1] / l2) * t];
    const bx = v1[0] / l1 + v2[0] / l2, by = v1[1] / l1 + v2[1] / l2, bl = dhypot(bx, by);
    const k = t / dcos(theta / 2);
    const c: P = [pt[0] + (bx / bl) * k, pt[1] + (by / bl) * k];
    const t0 = ang(c, a);
    let t1 = ang(c, b);
    while (t1 - t0 > Math.PI) t1 -= TAU;
    while (t1 - t0 < -Math.PI) t1 += TAU;
    return { a, b, seg: { k: 'A', c, r: rr, t0, t1 } as Seg };
  });
  const start = (i: number): P => cs[i]?.b ?? [pts[i][0], pts[i][1]];
  const end = (i: number): P => cs[i]?.a ?? [pts[i][0], pts[i][1]];
  const segs: Seg[] = [];
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const j = (i + 1) % m;
    const a = start(i), b = end(j);
    if (dhypot(b[0] - a[0], b[1] - a[1]) > 1e-6) segs.push(L(a, b));
    const c = cs[j];
    if (c) segs.push(c.seg);
  }
  return segs;
}

function intervals(s: Seg, inside: (p: P) => boolean): [number, number][] {
  const N = 96;
  const edge = (u0: number, u1: number, in0: boolean) => {
    for (let i = 0; i < 40; i++) {
      const m = (u0 + u1) / 2;
      if (inside(at(s, m)) === in0) u0 = m;
      else u1 = m;
    }
    return (u0 + u1) / 2;
  };
  const out: [number, number][] = [];
  let prev = inside(at(s, 0));
  let open = prev ? -1 : 0;
  for (let i = 1; i <= N; i++) {
    const u = i / N;
    const cur = inside(at(s, u));
    if (cur !== prev) {
      const e = edge((i - 1) / N, u, prev);
      if (cur) out.push([open, e]);
      else open = e;
      prev = cur;
    }
  }
  if (!prev) out.push([open, 1]);
  return out.filter(([a, b]) => a >= 0 && b - a > 1e-4);
}

function cut(segs: Seg[], inside: (p: P) => boolean, closed: boolean): Seg[][] {
  const out: Seg[][] = [];
  let open = false;
  let firstAtZero = false;
  segs.forEach((s, i) => {
    const iv = intervals(s, inside);
    if (i === 0) firstAtZero = iv.length > 0 && iv[0][0] === 0;
    if (!iv.length) open = false;
    for (const [a, b] of iv) {
      if (!(a === 0 && open)) out.push([]);
      out[out.length - 1].push(sub(s, a, b));
      open = b === 1;
    }
  });
  if (closed && out.length > 1 && open && firstAtZero) out[0] = [...(out.pop() as Seg[]), ...out[0]];
  return out;
}

const shape = (pts: Point[], closed = true): Shape => ({ r: polySegs(pts, closed, false), s: polySegs(pts, closed, true), closed });
const segs = (s: Seg[], closed = false): Shape => ({ r: s, s, closed });

function trim(sh: Shape, inside: (p: P) => boolean): Prim[] {
  const a = cut(sh.r, inside, sh.closed);
  const b = cut(sh.s, inside, sh.closed);
  if (!a.length) return [];
  const da = a.map((c) => toD(c, false)).join('');
  return [path(da, { sharp: b.length === a.length ? b.map((c) => toD(c, false)).join('') : da })];
}

const BX = 18, BY = 18, BR = 6.25;
const inBadge = (p: P) => dhypot(p[0] - BX, p[1] - BY) < BR;
const nearBadge = (p: P) => dhypot(p[0] - BX, p[1] - BY) < BR + 1.75;
const onSlash = (p: P) => Math.abs(p[0] - p[1]) < 3.9;
const slash = () => line(3.5, 3.5, 20.5, 20.5);
/** A main outline cut open: its uncut shape as the plate, the cut pieces as edges. */
const opened = (whole: Prim, pieces: Prim[]): Prim[] => [...plate(whole), ...edge(...pieces)];

function notchD(s: Seg[]): string {
  const ch = cut(s, inBadge, true)[0];
  const e = at(ch[ch.length - 1], 1), s0 = at(ch[0], 0);
  const t0 = ang([BX, BY], e);
  const t1 = ang([BX, BY], s0);
  let up = t1, down = t1;
  while (up <= t0) up += TAU;
  while (down >= t0) down -= TAU;
  const mid = (t: number) => dhypot(BX + BR * dcos((t0 + t) / 2) - 12, BY + BR * dsin((t0 + t) / 2) - 12);
  return toD([...ch, { k: 'A', c: [BX, BY], r: BR, t0, t1: mid(up) < mid(down) ? up : down }], true);
}
const notched = (sh: Shape): Prim[] => body(path(notchD(sh.r), { sharp: notchD(sh.s) }));

function inPoly(pts: Point[], p: P, margin: number): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) hit = !hit;
    const dx = xj - xi, dy = yj - yi;
    const u = Math.max(0, Math.min(1, ((p[0] - xi) * dx + (p[1] - yi) * dy) / (dx * dx + dy * dy)));
    if (dhypot(p[0] - xi - u * dx, p[1] - yi - u * dy) < margin) return true;
  }
  return hit;
}
const behind = (back: Point[], front: Point[]) => trim(shape(back), (p) => inPoly(front, p, 2.6));

const fit = (pts: Point[], s: number, x: number, y: number): Point[] =>
  pts.map((p) => [(p[0] - 12) * s + x, (p[1] - 12) * s + y, ...(p[2] !== undefined ? [p[2] * s] : [])] as Point);
const turn = (pts: Point[], deg: number, s = 1, cx = 12, cy = 12): Point[] => {
  const c = dcos(deg * RAD), n = dsin(deg * RAD);
  return pts.map((p) => {
    const x = (p[0] - cx) * s, y = (p[1] - cy) * s;
    return [12 + x * c - y * n, 12 + x * n + y * c, ...(p[2] !== undefined ? [p[2]] : [])] as Point;
  });
};
const fitSegs = (list: Seg[], s: number, x: number, y: number): Seg[] => {
  const fp = (p: P): P => [(p[0] - 12) * s + x, (p[1] - 12) * s + y];
  return list.map((g) => (g.k === 'L' ? L(fp(g.a), fp(g.b)) : { ...g, c: fp(g.c), r: g.r * s }));
};
const turnSegs = (list: Seg[], deg: number): Seg[] => {
  const c = dcos(deg * RAD), n = dsin(deg * RAD);
  const rp = (p: P): P => [12 + (p[0] - 12) * c - (p[1] - 12) * n, 12 + (p[0] - 12) * n + (p[1] - 12) * c];
  return list.map((s) => (s.k === 'L' ? L(rp(s.a), rp(s.b)) : { ...s, c: rp(s.c), t0: s.t0 + deg * RAD, t1: s.t1 + deg * RAD }));
};

/* Badges at the bottom right, centred on (18, 18). */
const badge = {
  check: () => [poly([[14.75, 18.25], [16.9, 20.4], [21.25, 16]])],
  x: () => [line(15.5, 15.5, 20.5, 20.5), line(20.5, 15.5, 15.5, 20.5)],
  plus: () => [line(18, 14.75, 18, 21.25), line(14.75, 18, 21.25, 18)],
  alert: () => [line(18, 14.75, 18, 18.25), dot(18, 21)],
  info: () => [dot(18, 15), line(18, 17.75, 18, 21.25)],
  clock: () => [circle(18, 18, 3.75), poly([[18, 16], [18, 18], [19.5, 19]])],
  cog: () => [...detail(place([poly(COG_PTS, { closed: true })], 0.42, 18, 18)), dot(18, 18)],
  search: () => [circle(17.25, 17.25, 2.75), line(19.25, 19.25, 21.25, 21.25)],
  shield: () => [path('M18 14L21 15.1V17.4C21 19.3 19.8 20.8 18 21.6C16.2 20.8 15 19.3 15 17.4V15.1Z')],
  play: () => [poly([[15.75, 14.5], [21.5, 18], [15.75, 21.5]], { closed: true, r: 0.75 })],
  package: () => [poly(radial(18, 18, [3.75], 6), { closed: true, r: 0.5 }), poly([[14.75, 16.1], [18, 18], [21.25, 16.1]]), line(18, 18, 18, 21.75)],
  terminal: () => [poly([[14.75, 15], [17.5, 17.75], [14.75, 20.5]]), line(18.75, 20.75, 21.5, 20.75)],
  signal: () => [line(15, 21, 15, 19.5), line(18, 21, 18, 17.25), line(21, 21, 21, 15)],
  sync: () => [
    path('M14.6 17A3.5 3.5 0 0 1 20.9 15.75'), poly([[21.1, 13.75], [21.1, 16], [18.85, 16]]),
    path('M21.4 19A3.5 3.5 0 0 1 15.1 20.25'), poly([[14.9, 22.25], [14.9, 20], [17.15, 20]]),
  ],
  cursor: () => [poly([[14.5, 14.5], [21.75, 17.1], [18.4, 18.4], [17.1, 21.75]], { closed: true, r: 0.6 })],
};

/* Glyphs that sit inside a container. */
const g = {
  check: (x: number, y: number) => [poly([[x - 3.25, y], [x - 1, y + 2.25], [x + 3.25, y - 2]])],
  plus: (x: number, y: number) => [line(x, y - 3, x, y + 3), line(x - 3, y, x + 3, y)],
  minus: (x: number, y: number) => [line(x - 3, y, x + 3, y)],
  x: (x: number, y: number) => [line(x - 2.4, y - 2.4, x + 2.4, y + 2.4), line(x + 2.4, y - 2.4, x - 2.4, y + 2.4)],
  heart: (x: number, y: number, s = 0.4) => detail(place([path('M12 20.5C12 20.5 3 15.25 3 9A4.75 4.75 0 0 1 12 6.6A4.75 4.75 0 0 1 21 9C21 15.25 12 20.5 12 20.5Z')], s, x, y, 12, 12.5)),
  play: (x: number, y: number) => [poly([[x - 2, y - 3.25], [x + 3, y], [x - 2, y + 3.25]], { closed: true, r: 1 })],
  zap: (x: number, y: number, s = 0.5) => detail(place([poly([[13, 2.5], [4, 13.5], [12, 13.5], [11, 21.5], [20, 10.5], [12, 10.5]], { closed: true, r: 1 })], s, x, y)),
  cog: (x: number, y: number) => [...detail(place([poly(COG_PTS, { closed: true })], 0.5, x, y)), dot(x, y)],
};

const BOOK: Point[] = [[5.5, 21], [5.5, 3, 2.5], [18.5, 3, 2.5], [18.5, 21], [12, 16.5, 0.75]];
const book = () => body(poly(BOOK, { closed: true }));

const CLOUD = 'M7 19A4.5 4.5 0 0 1 6.3 10.05A6 6 0 0 1 17.75 9.05A5 5 0 0 1 17.5 19Z';
const cloudSegs = (): Seg[] => [
  arcFrom([7, 19], [6.3, 10.05], 4.5, 0, 1),
  arcFrom([6.3, 10.05], [17.75, 9.05], 6, 0, 1),
  arcFrom([17.75, 9.05], [17.5, 19], 5, 0, 1),
  L([17.5, 19], [7, 19]),
];
const cloudWith = (b: Prim[]) => [...notched(segs(cloudSegs(), true)), ...b];
const cloudOpen = () => path('M8 19H7A4.5 4.5 0 0 1 6.3 10.05A6 6 0 0 1 17.75 9.05A5 5 0 0 1 17.5 19H16');

const EQUATOR = () => segs([L([2.5, 12], [21.5, 12])]);
const LENS_R = (): Seg => ({ k: 'A', c: [2.71875, 12], r: 13.28125, t0: ang([2.71875, 12], [12, 2.5]), t1: ang([2.71875, 12], [12, 21.5]) });
const LENS_L = (): Seg => ({ k: 'A', c: [21.28125, 12], r: 13.28125, t0: ang([21.28125, 12], [12, 2.5]), t1: ang([21.28125, 12], [12, 21.5]) - TAU });
const globeFull = (): Prim[] => [
  ...body(circle(12, 12, 9.5)),
  line(2.5, 12, 21.5, 12),
  path('M12 2.5C9.25 5.25 8 8.5 8 12S9.25 18.75 12 21.5C14.75 18.75 16 15.5 16 12S14.75 5.25 12 2.5Z'),
];
const globeWith = (b: Prim[]) => [
  ...notched(segs(ring(12, 12, 9.5), true)),
  ...trim(EQUATOR(), nearBadge),
  ...trim(segs([LENS_L()]), nearBadge),
  ...trim(segs([LENS_R()]), nearBadge),
  ...b,
];

const net = (top: number) => [line(12, top, 12, 17.5), circle(12, 19.5, 2), line(2.5, 19.5, 10, 19.5), line(14, 19.5, 21.5, 19.5)];

const HOME: Point[] = [[3.5, 10, 1], [12, 3, 1], [20.5, 10, 1], [20.5, 21, 2.5], [3.5, 21, 2.5]];
const home = () => body(poly(HOME, { closed: true }));
const HX = 12, HY = 14.75;

const HOUSE: Point[] = [[2.5, 11.5, 1], [12, 3.25, 1], [21.5, 11.5, 1], [19, 11.5], [19, 21, 2.5], [5, 21, 2.5], [5, 11.5]];
const house = () => body(poly(HOUSE, { closed: true }));
const houseDoor = () => poly([[10, 21], [10, 16, 1], [14, 16, 1], [14, 21]]);
const SX = 12, SY = 15.25;

const wifiArcs = (n: number): Seg[][] => [4, 8, 12].slice(0, n).map((r) => [arc(12, 19.5, r, -135, -45)]);
const wifi = (n: number) => [dot(12, 19.5), ...wifiArcs(n).map((s) => path(toD(s, false)))];
const wifiWith = (b: Prim[]) => [dot(12, 19.5), ...wifiArcs(3).flatMap((s) => trim(segs(s), inBadge)), ...b];

const linkParts = (): Seg[][] => [
  [L([9.5, 7.5], [7.5, 7.5]), arc(7.5, 12, 4.5, -90, -270), L([7.5, 16.5], [9.5, 16.5])],
  [L([14.5, 7.5], [16.5, 7.5]), arc(16.5, 12, 4.5, -90, 90), L([16.5, 16.5], [14.5, 16.5])],
  [L([8.5, 12], [15.5, 12])],
];
const oldLink = () => [
  path('M9.5 7.5H7.5A4.5 4.5 0 0 0 7.5 16.5H9.5'),
  path('M14.5 7.5H16.5A4.5 4.5 0 0 1 16.5 16.5H14.5'),
  line(8.5, 12, 15.5, 12),
];

const NAV: Point[] = [[12, 2.5, 1], [19.5, 20.5, 1.25], [12, 16.5, 0.75], [4.5, 20.5, 1.25]];
const NAV_UR = turn(NAV, 45, 0.86, 12, 12.6);

const FRAME: Point[] = [[2.5, 3.5, 3], [21.5, 3.5, 3], [21.5, 20.5, 3], [2.5, 20.5, 3]];
const INNER: Point[] = [[6.5, 11.5, 1.25], [17.5, 11.5, 1.25], [17.5, 17, 1.25], [6.5, 17, 1.25]];

const lens = () => body(circle(10.5, 10.5, 7));
const handle = () => line(15.75, 15.75, 20.5, 20.5);
const lens2 = () => body(circle(13.5, 10.5, 7));
const handle2 = () => line(8.25, 15.75, 3.5, 20.5);
const GEAR = () => [...body(poly(radial(12, 12, [9.75, 9.75, 7.25, 7.25], 8, -9), { closed: true, r: 0.9 })), circle(12, 12, 3)];
const COG_PTS: Point[] = [0, 1, 2, 3, 4, 5].flatMap((k) => {
  const a = k * 60 - 90;
  const p = (r: number, d: number, c: number): Point => [12 + r * dcos((a + d) * RAD), 12 + r * dsin((a + d) * RAD), c];
  return [p(6.75, -21, 1.5), p(9.5, -10, 0.6), p(9.5, 10, 0.6), p(6.75, 21, 1.5)];
});
const COG = () => [...body(poly(COG_PTS, { closed: true })), circle(12, 12, 3)];
const withDot = (prims: Prim[]) => [...place(prims, 0.76, 10.5, 13.5), ...body(circle(19.25, 4.75, 2.5))];

const lockBadge = () => [rect(15, 17.5, 6, 4.25, 1), path('M16.25 17.5V16.25A1.75 1.75 0 0 1 19.75 16.25V17.5')];
const OCTOCAT =
  'M9.5 21.5V17.75C9.5 16.75 9.8 16 10.3 15.4C6.5 15 4 12.9 4 9.4C4 8.1 4.4 7 5.1 6.1L4.9 3L8.1 4.65C10.6 3.95 13.4 3.95 15.9 4.65L19.1 3L18.9 6.1C19.6 7 20 8.1 20 9.4C20 12.9 17.5 15 13.7 15.4C14.2 16 14.5 16.75 14.5 17.75V21.5Z';

export const web = defineIcons('web', {
  bookmark: { draw: body(poly([[5.5, 21], [5.5, 3, 2.5], [18.5, 3, 2.5], [18.5, 21], [12, 16.5, 0.75]], { closed: true })) },
  'bookmark-check': { tags: ['saved'], draw: [...book(), ...g.check(12, 9.5)] },
  'bookmark-plus': { tags: ['save'], draw: [...book(), ...g.plus(12, 9.5)] },
  'bookmark-x': { tags: ['unsave'], draw: [...book(), ...g.x(12, 9.5)] },
  'bookmark-star': { tags: ['favorite'], draw: [...book(), poly(radial(12, 10, [3.75, 1.7], 5), { closed: true, r: 0.4 })] },
  'bookmark-off': { draw: [...opened(poly(BOOK, { closed: true }), trim(shape(BOOK), onSlash)), slash()] },
  bookmarks: {
    tags: ['saved', 'collection'],
    draw: [
      ...behind(fit(BOOK, 0.8, 14.5, 9.5), fit(BOOK, 0.8, 9.5, 14.5)),
      ...body(poly(fit(BOOK, 0.8, 9.5, 14.5), { closed: true })),
    ],
  },

  'cloud-alert': { tags: ['warning', 'error'], draw: cloudWith(badge.alert()) },
  'cloud-check': { tags: ['synced', 'saved'], draw: cloudWith(badge.check()) },
  'cloud-clock': { tags: ['pending', 'scheduled'], draw: cloudWith(badge.clock()) },
  'cloud-cog': { tags: ['settings'], draw: cloudWith(badge.cog()) },
  'cloud-download': {
    draw: [...opened(path(CLOUD), [cloudOpen()]), line(12, 12.5, 12, 20.5), poly([[9, 17.5], [12, 20.5], [15, 17.5]])],
  },
  'cloud-network': { tags: ['server', 'hosting'], draw: [...place([...body(path(CLOUD))], 0.72, 12, 8.75), ...net(13.75)] },
  'cloud-off': { tags: ['offline'], draw: [...opened(path(CLOUD), trim(segs(cloudSegs(), true), onSlash)), slash()] },
  'cloud-package': { tags: ['deploy', 'release'], draw: cloudWith(badge.package()) },
  'cloud-play': { tags: ['stream'], draw: cloudWith(badge.play()) },
  'cloud-plus': { tags: ['add'], draw: cloudWith(badge.plus()) },
  'cloud-search': { tags: ['find'], draw: cloudWith(badge.search()) },
  'cloud-shield': { tags: ['security', 'backup'], draw: cloudWith(badge.shield()) },
  'cloud-signal': { tags: ['connection'], draw: cloudWith(badge.signal()) },
  'cloud-sync': { tags: ['refresh', 'backup'], draw: cloudWith(badge.sync()) },
  'cloud-terminal': { tags: ['console', 'shell'], draw: cloudWith(badge.terminal()) },
  'cloud-upload': {
    draw: [
      ...opened(path(CLOUD), [cloudOpen()]),
      line(12, 20.5, 12, 12.5),
      poly([[9, 15.5], [12, 12.5], [15, 15.5]]),
    ],
  },
  'cloud-x': { tags: ['failed'], draw: cloudWith(badge.x()) },

  cog: { tags: ['gear', 'settings'], draw: COG() },
  'cog-dot': { tags: ['gear', 'update'], draw: withDot(COG()) },
  settings: {
    tags: ['gear', 'preferences'],
    draw: [...body(poly(radial(12, 12, [9.75, 9.75, 7.25, 7.25], 8, -9), { closed: true, r: 0.9 })), circle(12, 12, 3)],
  },
  'settings-dot': { tags: ['gear', 'update'], draw: withDot(GEAR()) },

  connection: {
    tags: ['link', 'node'],
    draw: [...body(circle(5.5, 6, 2.75), circle(18.5, 18, 2.75)), poly([[8.25, 6], [12, 6, 2.5], [12, 18, 2.5], [15.75, 18]])],
  },
  connections: {
    tags: ['network', 'nodes'],
    draw: [
      ...body(circle(5.5, 5.5, 2.75), circle(5.5, 18.5, 2.75), circle(18.5, 12, 2.75)),
      poly([[8.25, 5.5], [12, 5.5, 2.5], [12, 18.5, 2.5], [8.25, 18.5]]),
      line(12, 12, 15.75, 12),
    ],
  },

  earth: {
    tags: ['world', 'planet'],
    draw: [
      ...body(circle(12, 12, 9.5)),
      poly([[2.75, 9.5], [6.5, 9.5, 1.5], [8.5, 12, 1.5], [8.5, 14, 1.5], [10.5, 16, 1.5], [10.5, 21.4]]),
      poly([[14.5, 2.85], [14.5, 5, 1.5], [12.5, 7, 1.5], [14, 9.5, 1.5], [17.5, 9.5, 1.5], [19.5, 6.2]]),
      poly([[21.4, 13], [18, 13, 1.5], [16, 15.5, 1.5], [17.5, 19.4]]),
    ],
  },
  globe: {
    tags: ['web', 'language'],
    draw: globeFull(),
  },
  'globe-check': { tags: ['verified', 'online'], draw: globeWith(badge.check()) },
  'globe-clock': { tags: ['timezone'], draw: globeWith(badge.clock()) },
  'globe-cog': { tags: ['settings', 'network'], draw: globeWith(badge.cog()) },
  'globe-cursor': { tags: ['click', 'browse'], draw: globeWith(badge.cursor()) },
  'globe-network': { tags: ['internet', 'server'], draw: [...place(globeFull(), 0.68, 12, 8.75), ...net(15.25)] },
  'globe-off': {
    tags: ['offline'],
    draw: [
      ...opened(circle(12, 12, 9.5), trim(segs(ring(12, 12, 9.5), true), onSlash)),
      ...trim(EQUATOR(), onSlash),
      ...trim(segs([LENS_L()]), onSlash),
      ...trim(segs([LENS_R()]), onSlash),
      slash(),
    ],
  },
  'globe-plus': { tags: ['add'], draw: globeWith(badge.plus()) },
  'globe-search': { tags: ['browse', 'find'], draw: globeWith(badge.search()) },
  'globe-shield': { tags: ['security', 'vpn'], draw: globeWith(badge.shield()) },
  'globe-x': { tags: ['offline', 'error'], draw: globeWith(badge.x()) },

  home: {
    draw: [
      ...body(poly([[3.5, 10, 1], [12, 3, 1], [20.5, 10, 1], [20.5, 21, 2.5], [3.5, 21, 2.5]], { closed: true })),
      poly([[9.5, 21], [9.5, 15, 1], [14.5, 15, 1], [14.5, 21]]),
    ],
  },
  'home-check': { draw: [...home(), ...g.check(HX, HY)] },
  'home-heart': { tags: ['family'], draw: [...home(), ...g.heart(HX, HY)] },
  'home-play': { tags: ['media'], draw: [...home(), ...g.play(HX, HY)] },
  'home-plus': { tags: ['add'], draw: [...home(), ...g.plus(HX, HY)] },
  'home-simple': { draw: home() },
  'home-smile': { tags: ['happy'], draw: [...home(), path('M8.5 14.5C9.4 16.2 10.6 17 12 17S14.6 16.2 15.5 14.5')] },
  'home-x': { draw: [...home(), ...g.x(HX, HY)] },
  'home-zap': { tags: ['energy', 'power'], draw: [...home(), ...g.zap(HX, HY)] },
  homes: {
    tags: ['neighborhood', 'real estate'],
    draw: [...behind(fit(HOME, 0.74, 8.75, 9.25), fit(HOME, 0.74, 15, 14.75)), ...body(poly(fit(HOME, 0.74, 15, 14.75), { closed: true }))],
  },

  house: { draw: [...house(), houseDoor()] },
  'house-cast': {
    tags: ['chromecast', 'screen'],
    draw: [...house(), path('M8.5 16A3 3 0 0 1 11.5 19'), path('M8.5 12.75A6.25 6.25 0 0 1 14.75 19'), dot(8.75, 18.75)],
  },
  'house-check': { draw: [...house(), ...g.check(SX, SY)] },
  'house-chimney': {
    draw: [
      ...body(poly([[2.5, 11.5, 1], [12, 3.25, 1], [15.5, 6.29], [15.5, 3.5, 0.75], [18, 3.5, 0.75], [18, 8.46], [21.5, 11.5, 1], [19, 11.5], [19, 21, 2.5], [5, 21, 2.5], [5, 11.5]], { closed: true })),
      houseDoor(),
    ],
  },
  'house-cog': { tags: ['settings', 'smart home'], draw: [...house(), ...g.cog(SX, SY)] },
  'house-crack': { tags: ['damage', 'insurance'], draw: [...house(), poly([[12.5, 7.5], [10.5, 11], [13.5, 14], [11, 17.5], [12, 20.25]], { r: 0.5 })] },
  'house-heart': { tags: ['family'], draw: [...house(), ...g.heart(SX, SY)] },
  'house-play': { tags: ['media'], draw: [...house(), ...g.play(SX, SY)] },
  'house-plug': {
    tags: ['energy', 'power'],
    draw: [...house(), path('M9.25 12.5H14.75V14.25A2.75 2.75 0 0 1 9.25 14.25Z'), line(10.75, 10.5, 10.75, 12.5), line(13.25, 10.5, 13.25, 12.5), line(12, 17, 12, 19)],
  },
  'house-plus': { tags: ['add'], draw: [...house(), ...g.plus(SX, SY)] },
  'house-simple': { draw: house() },
  'house-wifi': {
    tags: ['smart home', 'internet'],
    draw: [...house(), dot(12, 18.5), path(toD([arc(12, 18.5, 2.75, -135, -45)], false)), path(toD([arc(12, 18.5, 5.5, -135, -45)], false))],
  },
  'house-x': { draw: [...house(), ...g.x(SX, SY)] },
  'house-zap': { tags: ['energy', 'power'], draw: [...house(), ...g.zap(SX, SY)] },
  houses: {
    tags: ['neighborhood', 'real estate'],
    draw: [...behind(fit(HOUSE, 0.72, 8.75, 9.25), fit(HOUSE, 0.72, 14.85, 14.6)), ...body(poly(fit(HOUSE, 0.72, 14.85, 14.6), { closed: true }))],
  },

  iframe: { tags: ['embed', 'frame'], draw: [...body(poly(FRAME, { closed: true })), line(2.5, 8, 21.5, 8), poly(INNER, { closed: true })] },
  'iframe-off': {
    draw: [...opened(poly(FRAME, { closed: true }), trim(shape(FRAME), onSlash)), ...trim(segs([L([2.5, 8], [21.5, 8])]), onSlash), ...trim(shape(INNER), onSlash), slash()],
  },

  link: {
    draw: [
      path('M9.5 7.5H7.5A4.5 4.5 0 0 0 7.5 16.5H9.5'),
      path('M14.5 7.5H16.5A4.5 4.5 0 0 1 16.5 16.5H14.5'),
      line(8.5, 12, 15.5, 12),
    ],
  },
  'link-2': { tags: ['chain', 'url'], draw: linkParts().map((p) => path(toD(turnSegs(p, -45), false))) },
  'link-2-off': { tags: ['unlink'], draw: [...linkParts().flatMap((p) => trim(segs(turnSegs(p, -45)), onSlash)), slash()] },
  'link-plus': { tags: ['add', 'url'], draw: [...linkParts().flatMap((p) => trim(segs(fitSegs(p, 0.9, 10.75, 9)), inBadge)), ...badge.plus()] },
  unlink: {
    tags: ['broken', 'detach'],
    draw: [...oldLink().slice(0, 2), line(12, 3.5, 12, 5.5), line(12, 18.5, 12, 20.5)],
  },

  navigation: { tags: ['direction', 'gps'], draw: body(poly(NAV, { closed: true })) },
  'navigation-line': { tags: ['route', 'gps'], draw: [...body(poly(fit(NAV, 0.8, 12, 10), { closed: true })), line(4, 21, 20, 21)] },
  'navigation-off': { draw: [...opened(poly(NAV, { closed: true }), trim(shape(NAV), onSlash)), slash()] },
  'navigation-up-right': { tags: ['direction', 'gps'], draw: body(poly(NAV_UR, { closed: true })) },

  nfc: { tags: ['contactless', 'tap'], draw: [...body(rect(3, 3, 18, 18, 4)), poly([[8.5, 16.5], [8.5, 8, 1.25], [15.5, 16, 1.25], [15.5, 7.5]])] },
  rss: {
    tags: ['feed', 'subscribe'],
    draw: [...body(circle(5.5, 18.5, 1.75)), path('M4 11A9 9 0 0 1 13 20'), path('M4 4A16 16 0 0 1 20 20')],
  },

  search: { tags: ['find'], draw: [...body(circle(10.5, 10.5, 7)), line(15.75, 15.75, 20.5, 20.5)] },
  'search-check': { tags: ['found'], draw: [...lens(), handle(), poly([[7.75, 10.75], [9.75, 12.75], [13.25, 8.75]])] },
  'search-list': {
    tags: ['text', 'find'],
    draw: [line(3.5, 5, 20.5, 5), line(3.5, 11, 10, 11), line(3.5, 17, 8, 17), ...body(circle(15.5, 15, 4)), line(18.5, 18, 21, 20.5)],
  },
  'search-minus': { tags: ['zoom out'], draw: [...lens(), handle(), line(8, 10.5, 13, 10.5)] },
  'search-plus': { tags: ['zoom in'], draw: [...lens(), handle(), line(10.5, 8, 10.5, 13), line(8, 10.5, 13, 10.5)] },
  'search-x': { tags: ['clear'], draw: [...lens(), handle(), line(8.5, 8.5, 12.5, 12.5), line(12.5, 8.5, 8.5, 12.5)] },
  'search-slash': { tags: ['shortcut'], draw: [...lens(), handle(), line(12, 8, 9, 13)] },
  'search-activity': {
    tags: ['monitor', 'pulse'],
    draw: [...lens(), handle(), poly([[6.75, 10.75], [8.25, 10.75], [9.5, 8.25], [11.5, 13], [12.75, 10.75], [14.25, 10.75]], { r: 0.4 })],
  },
  'search-2': { tags: ['find'], draw: [...lens2(), handle2()] },
  'search-2-check': { tags: ['found'], draw: [...lens2(), handle2(), poly([[10.75, 10.75], [12.75, 12.75], [16.25, 8.75]])] },
  'search-2-list': {
    tags: ['text', 'find'],
    draw: [line(3.5, 5, 20.5, 5), line(14, 11, 20.5, 11), line(16, 17, 20.5, 17), ...body(circle(8.5, 15, 4)), line(5.5, 18, 3, 20.5)],
  },
  'search-2-minus': { tags: ['zoom out'], draw: [...lens2(), handle2(), line(11, 10.5, 16, 10.5)] },
  'search-2-plus': { tags: ['zoom in'], draw: [...lens2(), handle2(), line(13.5, 8, 13.5, 13), line(11, 10.5, 16, 10.5)] },
  'search-2-x': { tags: ['clear'], draw: [...lens2(), handle2(), line(11.5, 8.5, 15.5, 12.5), line(15.5, 8.5, 11.5, 12.5)] },

  share: {
    draw: [
      ...body(circle(18, 5, 2.75), circle(6, 12, 2.75), circle(18, 19, 2.75)),
      line(8.4, 10.6, 15.6, 6.4),
      line(8.4, 13.4, 15.6, 17.6),
    ],
  },
  'share-2': {
    tags: ['export'],
    draw: [poly([[8, 9.5], [5, 9.5, 2.5], [5, 21, 2.5], [19, 21, 2.5], [19, 9.5, 2.5], [16, 9.5]]), line(12, 14.5, 12, 2.5), poly([[8, 6.5], [12, 2.5], [16, 6.5]])],
  },
  tab: {
    tags: ['browser'],
    draw: [
      ...body(rect(2.5, 3.5, 19, 17, 3)),
      line(10.5, 3.5, 10.5, 9),
      line(10.5, 9, 21.5, 9),
    ],
  },
  webhook: {
    tags: ['api', 'integration'],
    draw: [
      ...body(circle(12, 5.25, 2.5), circle(5.25, 17, 2.5), circle(18.75, 17, 2.5)),
      ...[[-61, 1], [59, 121], [179, 241]].map(([a, b]) => path(toD([arc(12, 13.1, 7.8, a, b)], false))),
    ],
  },

  wifi: { tags: ['internet', 'wireless'], draw: wifi(3) },
  'wifi-low': { tags: ['weak signal'], draw: wifi(1) },
  'wifi-medium': { tags: ['signal'], draw: wifi(2) },
  'wifi-exclamation': { tags: ['no internet', 'error'], draw: wifiWith(badge.alert()) },
  'wifi-info': { draw: wifiWith(badge.info()) },
  'wifi-plus': { tags: ['add network'], draw: wifiWith(badge.plus()) },
  'wifi-x': { tags: ['disconnected'], draw: wifiWith(badge.x()) },
  facebook: {
    tags: ['social', 'brand', 'logo'],
    draw: [...body(circle(12, 12, 9.5)), path('M13 21.45V10.75A3.25 3.25 0 0 1 16.25 7.5H16.75'), line(9.5, 13, 16, 13)],
  },
  github: {
    tags: ['git', 'brand', 'logo', 'code'],
    draw: [...body(path(OCTOCAT)), path('M9.5 18.75C6.5 19.5 5.5 17 3 17')],
  },
  gitlab: {
    tags: ['git', 'brand', 'logo', 'code'],
    draw: body(poly([[12, 21, 1], [2.75, 14, 1], [5, 3.75, 0.75], [7.75, 10.5, 0.5], [16.25, 10.5, 0.5], [19, 3.75, 0.75], [21.25, 14, 1]], { closed: true })),
  },
  youtube: {
    tags: ['video', 'brand', 'logo'],
    draw: [...body(rect(2, 5, 20, 14, 4.5)), poly([[10, 9], [15, 12], [10, 15]], { closed: true, r: 1 })],
  },
  'globe-lock': { tags: ['secure', 'private', 'vpn'], draw: globeWith(lockBadge()) },
  'wifi-off': { tags: ['offline', 'disconnected'], draw: [dot(12, 19.5), ...wifiArcs(3).flatMap((s) => trim(segs(s), onSlash)), slash()] },
  'text-search': {
    tags: ['find', 'lookup'],
    draw: [...lens(), handle(), line(7.25, 9, 13.75, 9), line(7.25, 12.5, 11.5, 12.5)],
  },
});
