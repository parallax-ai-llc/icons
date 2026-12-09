import { body, circle, datan2, dcos, defineIcons, dhypot, dot, dsin, inCircle, line, path, place, poly, radial, rect, shift, type Point, type Prim } from '../core.ts';

type P2 = [number, number];
type Zone = (x: number, y: number) => boolean;

const n3 = (v: number) => String(Math.round(v * 100) / 100);

function arcPts(x1: number, y1: number, rx: number, ry: number, phi: number, fa: number, fs: number, x2: number, y2: number): P2[] {
  if (rx === 0 || ry === 0) return [[x2, y2]];
  const a = (phi * Math.PI) / 180;
  const cs = dcos(a);
  const sn = dsin(a);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const xp = cs * dx + sn * dy;
  const yp = -sn * dx + cs * dy;
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  const lam = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry);
  if (lam > 1) {
    rx *= Math.sqrt(lam);
    ry *= Math.sqrt(lam);
  }
  const num = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp;
  const den = rx * rx * yp * yp + ry * ry * xp * xp;
  let k = Math.sqrt(Math.max(0, num / den));
  if (fa === fs) k = -k;
  const cxp = (k * rx * yp) / ry;
  const cyp = (-k * ry * xp) / rx;
  const cx = cs * cxp - sn * cyp + (x1 + x2) / 2;
  const cy = sn * cxp + cs * cyp + (y1 + y2) / 2;
  const ang = (ux: number, uy: number, vx: number, vy: number) => datan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const t1 = ang(1, 0, (xp - cxp) / rx, (yp - cyp) / ry);
  let dt = ang((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
  if (!fs && dt > 0) dt -= 2 * Math.PI;
  if (fs && dt < 0) dt += 2 * Math.PI;
  const n = Math.max(2, Math.ceil((Math.abs(dt) * Math.max(rx, ry)) / 0.25));
  const out: P2[] = [];
  for (let i = 1; i <= n; i++) {
    const t = t1 + (dt * i) / n;
    const ex = rx * dcos(t);
    const ey = ry * dsin(t);
    out.push([cs * ex - sn * ey + cx, sn * ex + cs * ey + cy]);
  }
  return out;
}

function flatten(d: string): { pts: P2[]; closed: boolean }[] {
  const toks = [...d.matchAll(/([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/g)].map((m): string | number => m[1] ?? Number(m[2]));
  const subs: { pts: P2[]; closed: boolean }[] = [];
  let cur: P2[] = [];
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let lcx = 0;
  let lcy = 0;
  let cmd = '';
  let i = 0;
  const num = () => toks[i++] as number;
  while (i < toks.length) {
    if (typeof toks[i] === 'string') cmd = toks[i++] as string;
    const up = cmd.toUpperCase();
    const rel = cmd !== up;
    const ox = rel ? x : 0;
    const oy = rel ? y : 0;
    if (up === 'Z') {
      if (cur.length) subs.push({ pts: cur, closed: true });
      cur = [];
      x = sx;
      y = sy;
      continue;
    }
    if (up === 'M') {
      if (cur.length > 1) subs.push({ pts: cur, closed: false });
      x = num() + ox;
      y = num() + oy;
      sx = x;
      sy = y;
      cur = [[x, y]];
      cmd = rel ? 'l' : 'L';
      continue;
    }
    if (up === 'L') {
      x = num() + ox;
      y = num() + oy;
      cur.push([x, y]);
    } else if (up === 'H') {
      x = num() + ox;
      cur.push([x, y]);
    } else if (up === 'V') {
      y = num() + oy;
      cur.push([x, y]);
    } else if (up === 'A') {
      const rx = num();
      const ry = num();
      const ph = num();
      const fa = num();
      const fs = num();
      const nx = num() + ox;
      const ny = num() + oy;
      cur.push(...arcPts(x, y, rx, ry, ph, fa, fs, nx, ny));
      x = nx;
      y = ny;
    } else if (up === 'C' || up === 'S') {
      let c1x: number;
      let c1y: number;
      if (up === 'C') {
        c1x = num() + ox;
        c1y = num() + oy;
      } else {
        c1x = 2 * x - lcx;
        c1y = 2 * y - lcy;
      }
      const c2x = num() + ox;
      const c2y = num() + oy;
      const ex = num() + ox;
      const ey = num() + oy;
      for (let k = 1; k <= 16; k++) {
        const t = k / 16;
        const u = 1 - t;
        cur.push([
          u * u * u * x + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * ex,
          u * u * u * y + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * ey,
        ]);
      }
      lcx = c2x;
      lcy = c2y;
      x = ex;
      y = ey;
      continue;
    } else if (up === 'Q') {
      const qx = num() + ox;
      const qy = num() + oy;
      const ex = num() + ox;
      const ey = num() + oy;
      for (let k = 1; k <= 12; k++) {
        const t = k / 12;
        const u = 1 - t;
        cur.push([u * u * x + 2 * u * t * qx + t * t * ex, u * u * y + 2 * u * t * qy + t * t * ey]);
      }
      x = ex;
      y = ey;
    }
    lcx = x;
    lcy = y;
  }
  if (cur.length > 1) subs.push({ pts: cur, closed: false });
  return subs;
}

function rectD(x: number, y: number, w: number, h: number, r: number): string {
  if (r <= 0) return `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
}

function outline(p: Prim, sharp: boolean): { pts: P2[]; closed: boolean }[] {
  switch (p.kind) {
    case 'line':
      return [{ pts: [[p.x1, p.y1], [p.x2, p.y2]], closed: false }];
    case 'rect':
      return flatten(rectD(p.x, p.y, p.w, p.h, sharp ? 0 : p.r));
    case 'circle':
      return flatten(`M${p.cx - p.r} ${p.cy}A${p.r} ${p.r} 0 1 1 ${p.cx + p.r} ${p.cy}A${p.r} ${p.r} 0 1 1 ${p.cx - p.r} ${p.cy}Z`);
    case 'path':
      return flatten(sharp ? p.sharp : p.d);
  }
}

function clipRuns(sub: { pts: P2[]; closed: boolean }, out: Zone): P2[][] {
  const src = sub.closed ? [...sub.pts, sub.pts[0]] : sub.pts;
  const pts: P2[] = [src[0]];
  for (let i = 1; i < src.length; i++) {
    const [ax, ay] = src[i - 1];
    const [bx, by] = src[i];
    const n = Math.max(1, Math.ceil(dhypot(bx - ax, by - ay) / 0.2));
    for (let k = 1; k <= n; k++) pts.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
  }
  const runs: P2[][] = [];
  let run: P2[] = [];
  const edge = (a: P2, b: P2): P2 => {
    let lo = a;
    let hi = b;
    for (let k = 0; k < 24; k++) {
      const m: P2 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
      if (out(m[0], m[1]) === out(a[0], a[1])) lo = m;
      else hi = m;
    }
    return lo;
  };
  for (let i = 0; i < pts.length; i++) {
    const inside = out(pts[i][0], pts[i][1]);
    if (!inside) {
      if (!run.length && i > 0) run.push(edge(pts[i], pts[i - 1]));
      run.push(pts[i]);
    } else if (run.length) {
      run.push(edge(pts[i - 1], pts[i]));
      runs.push(run);
      run = [];
    }
  }
  if (run.length) runs.push(run);
  if (sub.closed && runs.length > 1 && !out(pts[0][0], pts[0][1])) {
    const last = runs.pop() as P2[];
    runs[0] = [...last, ...runs[0]];
  }
  const len = (r: P2[]) => r.slice(1).reduce((s, p, k) => s + dhypot(p[0] - r[k][0], p[1] - r[k][1]), 0);
  return runs.filter((r) => len(r) > 1.5);
}

const runD = (runs: P2[][]) =>
  runs.map((r) => r.filter((_, k) => k % 2 === 0 || k === r.length - 1).map((p, k) => `${k ? 'L' : 'M'}${n3(p[0])} ${n3(p[1])}`).join('')).join('');

function cut(prims: Prim[], zone: Zone): Prim[] {
  const res: Prim[] = [];
  for (const p of prims) {
    if (p.kind === 'circle' && p.r <= 0.6) {
      if (!zone(p.cx, p.cy)) res.push(p);
      continue;
    }
    const round = outline(p, false);
    const sharp = outline(p, true);
    const hit = [...round, ...sharp].some((s) => s.pts.some(([x, y]) => zone(x, y)));
    if (!hit) {
      res.push(p);
      continue;
    }
    const d = runD(round.flatMap((s) => clipRuns(s, zone)));
    if (!d) continue;
    const piece = path(d, { sharp: runD(sharp.flatMap((s) => clipRuns(s, zone))) || d });
    if (p.role === 'body') res.push({ ...p, role: 'plate' }, { ...piece, role: 'edge' });
    else res.push(piece);
  }
  return res;
}

function corner(x0: number, y0: number, sx: number, sy: number, r: number): Zone {
  return (x, y) => {
    const u = sx * (x - x0);
    const v = sy * (y - y0);
    if (u <= 0 || v <= 0) return false;
    if (u < r && v < r) return dhypot(r - u, r - v) <= r;
    return true;
  };
}

const roundZone = (cx: number, cy: number, r: number): Zone => (x, y) => dhypot(x - cx, y - cy) < r;
const band = (x1: number, y1: number, x2: number, y2: number, w: number): Zone => (x, y) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  return dhypot(x - x1 - t * dx, y - y1 - t * dy) < w;
};

const badge = (): Prim[] => [
  ...body(rect(13.5, 4.5, 9, 6.5, 2.25)),
  line(18, 4.5, 18, 2),
  circle(16.4, 7.75, 0.3),
  circle(19.6, 7.75, 0.3),
];
const BADGE_ZONE = corner(10.5, 14, 1, -1, 5.25);
const withBot = (obj: Prim[], s = 0.8, x = 9.75, y = 14.25): Prim[] => [...cut(place(obj, s, x, y), BADGE_ZONE), ...badge()];
const BADGE_ZONE_LOW = corner(10.5, 10, 1, 1, 5.25);
const withBotLow = (obj: Prim[], s = 0.8, x = 9.75, y = 9.75): Prim[] => [...cut(place(obj, s, x, y), BADGE_ZONE_LOW), ...shift(badge(), 0, 11)];

const mod = (obj: Prim[], glyph: Prim[]): Prim[] => [
  ...cut(place(obj, 0.8, 10.5, 10.5), roundZone(18, 18, 6.75)),
  ...place(glyph, 0.36, 18, 18),
];

const off = (obj: Prim[]): Prim[] => [...cut(obj, band(3.5, 3.5, 20.5, 20.5, 2.75)), line(3.5, 3.5, 20.5, 20.5)];

const axes = (): Prim[] => [poly([[3.5, 3.5], [3.5, 20.5, 2.5], [20.5, 20.5]])];
const ring = (): Prim[] => body(circle(12, 12, 9.5));
const page: Point[] = [[14, 2.5, 0], [19.5, 8, 0], [19.5, 21.5, 2.5], [4.5, 21.5, 2.5], [4.5, 2.5, 2.5]];
const folderShape: Point[] = [[3, 4, 2], [9.5, 4, 1], [11.5, 6.5, 1], [21, 6.5, 2.5], [21, 20, 2.5], [3, 20, 2.5]];
const shieldD = 'M12 2.5L19.5 5.25V11C19.5 15.75 16.5 19.5 12 21.5C7.5 19.5 4.5 15.75 4.5 11V5.25Z';
const heartD = 'M12 20.5C12 20.5 3 15.25 3 9A4.75 4.75 0 0 1 12 6.6A4.75 4.75 0 0 1 21 9C21 15.25 12 20.5 12 20.5Z';
const cloudD = 'M7 19A4.5 4.5 0 0 1 6.3 10.05A6 6 0 0 1 17.75 9.05A5 5 0 0 1 17.5 19Z';
const eyeD = 'M2.5 12C4.6 7.6 8 5.5 12 5.5S19.4 7.6 21.5 12C19.4 16.4 16 18.5 12 18.5S4.6 16.4 2.5 12Z';
const speaker: Point[] = [[3, 9.5, 1], [7, 9.5, 0], [12, 5, 1], [12, 19, 1], [7, 14.5, 0], [3, 14.5, 1]];

const botBase = (): Prim[] => [
  ...body(rect(4, 8, 16, 12.5, 3.5)),
  line(12, 8, 12, 5),
  dot(12, 3.75),
  line(2, 12.5, 2, 15.5),
  line(22, 12.5, 22, 15.5),
];
const botEyes = (): Prim[] => [line(9, 12.75, 9, 14.75), line(15, 12.75, 15, 14.75)];
const eyes = (y: number, a = 9.5, b = 14.5): Prim[] => [line(a, y - 1, a, y + 1), line(b, y - 1, b, y + 1)];

const brainLeft = 'M12 5.5A3 3 0 0 0 6.5 6.5A3 3 0 0 0 4 11A3 3 0 0 0 4.5 16.5A3 3 0 0 0 9 19.5A2.5 2.5 0 0 0 12 19';
const brainD = `${brainLeft}A2.5 2.5 0 0 0 15 19.5A3 3 0 0 0 19.5 16.5A3 3 0 0 0 20 11A3 3 0 0 0 17.5 6.5A3 3 0 0 0 12 5.5Z`;
const brain = (): Prim[] => [
  ...body(path(brainD)),
  line(12, 5.5, 12, 19),
  path('M8.5 9.5A2.5 2.5 0 0 0 8 14'),
  path('M15.5 9.5A2.5 2.5 0 0 1 16 14'),
];

const rot = (cx: number, cy: number, len: number, wid: number, deg: number, r: number): Point[] => {
  const a = (deg * Math.PI) / 180;
  const u: P2 = [dcos(a), dsin(a)];
  const v: P2 = [-u[1], u[0]];
  const h = len / 2;
  const w = wid / 2;
  return [
    [cx + u[0] * h + v[0] * w, cy + u[1] * h + v[1] * w, r],
    [cx - u[0] * h + v[0] * w, cy - u[1] * h + v[1] * w, r],
    [cx - u[0] * h - v[0] * w, cy - u[1] * h - v[1] * w, r],
    [cx + u[0] * h - v[0] * w, cy + u[1] * h - v[1] * w, r],
  ];
};

const dashedRing = (): Prim[] => {
  const out: Prim[] = [];
  for (let k = 0; k < 8; k++) {
    const a1 = ((k * 45 + 8) * Math.PI) / 180;
    const a2 = ((k * 45 + 37) * Math.PI) / 180;
    const p = (a: number) => `${n3(12 + 9.5 * dcos(a))} ${n3(12 + 9.5 * dsin(a))}`;
    out.push(path(`M${p(a1)}A9.5 9.5 0 0 1 ${p(a2)}`));
  }
  return out;
};

/** A vehicle outline whose floor arches over each wheel (centres on y 17.5, right to left), so the fill keeps the wheels apart. */
const wells = (outline: Point[], xs: number[]): Point[] => {
  const out: Point[] = [...outline];
  for (const x of xs) {
    out.push([x + 2.4, 17.5]);
    for (let k = 1; k < 12; k++) {
      const t = (-k / 12) * Math.PI;
      out.push([x + 2.4 * dcos(t), 17.5 + 2.4 * dsin(t)]);
    }
    out.push([x - 2.4, 17.5]);
  }
  return out;
};

const O = {
  activity: (): Prim[] => [poly([[2.5, 12], [6.5, 12], [9, 5], [15, 19], [17.5, 12], [21.5, 12]], { r: 0.75 })],
  appWindow: (): Prim[] => [...body(rect(2.5, 3.5, 19, 17, 3)), line(2.5, 9.5, 21.5, 9.5)],
  audioLines: (): Prim[] => [line(4, 10, 4, 14), line(8, 7, 8, 17), line(12, 3.5, 12, 20.5), line(16, 6, 16, 18), line(20, 10, 20, 14)],
  bandage: (): Prim[] => [
    ...body(poly(rot(12, 12, 21, 9, -45, 4), { closed: true })),
    poly(rot(12, 12, 6.5, 9, -45, 0), { closed: false }),
    dot(12, 12),
  ],
  battery: (): Prim[] => [...body(rect(2.5, 6.5, 17, 11, 2.5)), line(22, 10, 22, 14), line(6.5, 10.5, 6.5, 13.5), line(10, 10.5, 10, 13.5)],
  bell: (): Prim[] => [
    ...body(path('M6 9.5A6 6 0 0 1 18 9.5C18 13.5 19.5 15.5 20.5 16.5H3.5C4.5 15.5 6 13.5 6 9.5Z')),
    path('M10 19.75A2.3 2.3 0 0 0 14 19.75'),
  ],
  bookOpen: (): Prim[] => [
    ...body(poly([[2.5, 4.5, 1.5], [8, 4.5, 3], [12, 7.5, 1], [16, 4.5, 3], [21.5, 4.5, 1.5], [21.5, 18, 1.5], [15.5, 18, 2.5], [12, 20.5, 1], [8.5, 18, 2.5], [2.5, 18, 1.5]], { closed: true })),
    line(12, 7.5, 12, 20.5),
  ],
  broom: (): Prim[] => [
    line(12, 2.5, 12, 10.5),
    ...body(poly([[8, 10.5, 1], [16, 10.5, 1], [19, 21, 1], [5, 21, 1]], { closed: true })),
    line(7, 15, 17, 15),
  ],
  calculator: (): Prim[] => [
    ...body(rect(4.5, 2.5, 15, 19, 2.5)),
    rect(8, 6, 8, 3.5, 1),
    dot(9, 13.5), dot(15, 13.5), dot(9, 17.5), dot(15, 17.5),
  ],
  calendar: (): Prim[] => [...body(rect(3, 4.5, 18, 16.5, 3)), line(8, 2.5, 8, 6.5), line(16, 2.5, 16, 6.5), line(3, 10, 21, 10)],
  camera: (): Prim[] => [
    ...body(poly([[2.5, 7, 2.5], [7, 7, 0.5], [9, 4, 1], [15, 4, 1], [17, 7, 0.5], [21.5, 7, 2.5], [21.5, 20, 2.5], [2.5, 20, 2.5]], { closed: true })),
    circle(12, 13, 3.5),
  ],
  captions: (): Prim[] => [
    ...body(rect(2.5, 4.5, 19, 15, 3)),
    path('M10.5 9.6A2.6 2.6 0 1 0 10.5 14.4'),
    path('M17 9.6A2.6 2.6 0 1 0 17 14.4'),
  ],
  car: (): Prim[] => [
    ...body(poly(wells([[2.5, 17.5, 1.5], [2.5, 12.5, 1.5], [5.5, 11, 1], [7.5, 6.5, 1.5], [16.5, 6.5, 1.5], [18.5, 11, 1], [21.5, 12.5, 1.5], [21.5, 17.5, 1.5]], [17, 7]), { closed: true })),
    circle(7, 17.5, 2.4),
    circle(17, 17.5, 2.4),
    line(5.5, 11, 18.5, 11),
  ],
  chartArea: (): Prim[] => [...axes(), ...body(poly([[7.5, 16.5], [7.5, 12, 1], [11, 8.5, 1], [14.5, 13, 1], [18.5, 11.5, 1], [18.5, 16.5]], { closed: true, r: 0.75 }))],
  chartBar: (): Prim[] => [...axes(), line(7.5, 7.5, 12, 7.5), line(7.5, 12, 18.5, 12), line(7.5, 16.5, 15, 16.5)],
  chartColumn: (): Prim[] => [...axes(), line(8, 16.5, 8, 8), line(12.5, 16.5, 12.5, 12), line(17, 16.5, 17, 14)],
  chartGantt: (): Prim[] => [...axes(), line(7.5, 7.5, 10.5, 7.5), line(9.5, 12, 15, 12), line(13.5, 16.5, 19, 16.5)],
  chartLineUp: (): Prim[] => [
    ...axes(),
    poly([[7, 16.5], [10.5, 12], [13.5, 15], [18.5, 11]], { r: 0.75 }),
    poly([[15, 11], [18.5, 11], [18.5, 14.5]]),
  ],
  chartLine: (): Prim[] => [...axes(), poly([[7, 15], [10, 8.5], [14, 15.5], [18.5, 12]], { r: 0.75 })],
  chartCombined: (): Prim[] => [
    line(5, 20.5, 5, 17),
    line(12, 20.5, 12, 15),
    line(19, 20.5, 19, 16.5),
    poly([[3.5, 11.5], [8.5, 6.5], [13, 10], [19.5, 4.5]], { r: 0.75 }),
  ],
  chartBubble: (): Prim[] => [...axes(), ...body(circle(10, 9.5, 2.75), circle(15.5, 15, 2.25)), dot(8, 16)],
  chartScatter: (): Prim[] => [...axes(), dot(8, 15.5), dot(9.5, 8.5), dot(13.5, 12), dot(17.5, 15.5)],
  chartSpline: (): Prim[] => [...axes(), path('M7 15.5C9 15.5 9 8 11 8S13 15 15 15S17 12 19 12')],
  circleCheck: (): Prim[] => [...ring(), poly([[8, 12.25], [10.75, 15], [16, 9.25]])],
  circleDashed: dashedRing,
  circleTrend: (): Prim[] => [...ring(), poly([[7, 15], [10.5, 11.5], [13, 14], [17, 10]]), poly([[13.75, 10], [17, 10], [17, 13.25]])],
  clock: (): Prim[] => [...body(circle(12, 12, 9.5)), poly([[12, 7], [12, 12], [15.5, 14]])],
  cloud: (): Prim[] => body(path(cloudD)),
  cpu: (): Prim[] => [
    ...body(rect(5, 5, 14, 14, 2.5)),
    rect(9, 9, 6, 6, 1),
    line(9.5, 2.5, 9.5, 5), line(14.5, 2.5, 14.5, 5),
    line(9.5, 19, 9.5, 21.5), line(14.5, 19, 14.5, 21.5),
    line(2.5, 9.5, 5, 9.5), line(2.5, 14.5, 5, 14.5),
    line(19, 9.5, 21.5, 9.5), line(19, 14.5, 21.5, 14.5),
  ],
  creditCard: (): Prim[] => [...body(rect(2.5, 5, 19, 14, 3)), line(2.5, 10, 21.5, 10), line(6, 15, 9, 15)],
  creditCard2: (): Prim[] => [...body(rect(2.5, 5, 19, 14, 3)), rect(6, 9, 5, 3.5, 1), line(6, 15.5, 13, 15.5)],
  cursor: (): Prim[] => body(poly([[4, 4, 1], [20, 10.5, 1], [13, 13, 0.75], [10.5, 20, 1]], { closed: true })),
  database: (): Prim[] => [
    ...body(path('M4.5 5.5A7.5 3 0 1 1 19.5 5.5A7.5 3 0 1 1 4.5 5.5Z')),
    path('M4.5 5.5V18.5A7.5 3 0 0 0 19.5 18.5V5.5'),
    path('M4.5 12A7.5 3 0 0 0 19.5 12'),
  ],
  dollar: (): Prim[] => [line(12, 2.5, 12, 21.5), path('M16.5 6.5H10A3 3 0 0 0 10 12.5H14A3 3 0 0 1 14 18.5H7')],
  easel: (): Prim[] => [
    ...body(rect(3, 3.5, 18, 11.5, 2)),
    line(8, 15, 6, 21),
    line(16, 15, 18, 21),
    line(12, 15, 12, 18),
  ],
  eraser: (): Prim[] => [
    ...body(poly([[8, 20.5, 0.5], [3.5, 16, 2], [13.5, 6, 2], [20, 12.5, 2], [12, 20.5, 0.5]], { closed: true })),
    line(12, 20.5, 20.5, 20.5),
    line(8.75, 11, 15.25, 17.5),
  ],
  expand: (): Prim[] => [
    poly([[3.5, 9], [3.5, 3.5], [9, 3.5]]), line(3.5, 3.5, 9.5, 9.5),
    poly([[15, 3.5], [20.5, 3.5], [20.5, 9]]), line(20.5, 3.5, 14.5, 9.5),
    poly([[3.5, 15], [3.5, 20.5], [9, 20.5]]), line(3.5, 20.5, 9.5, 14.5),
    poly([[15, 20.5], [20.5, 20.5], [20.5, 15]]), line(20.5, 20.5, 14.5, 14.5),
  ],
  eye: (): Prim[] => [...body(path(eyeD)), circle(12, 12, 3)],
  file: (): Prim[] => [...body(poly(page, { closed: true })), poly([[14, 2.5], [14, 8, 1.5], [19.5, 8]])],
  film: (): Prim[] => [
    ...body(rect(3, 3, 18, 18, 3)),
    line(7.5, 3, 7.5, 21), line(16.5, 3, 16.5, 21), line(3, 12, 21, 12),
    line(3, 7.5, 7.5, 7.5), line(3, 16.5, 7.5, 16.5), line(16.5, 7.5, 21, 7.5), line(16.5, 16.5, 21, 16.5),
  ],
  folder: (): Prim[] => body(poly(folderShape, { closed: true })),
  gift: (): Prim[] => [
    ...body(rect(3, 8, 18, 4.5, 1.5)),
    poly([[4.5, 12.5], [4.5, 21, 2], [19.5, 21, 2], [19.5, 12.5]]),
    line(12, 8, 12, 21),
    path('M12 8C10.5 8 7 8 7 5.5A2.2 2.2 0 0 1 9.3 3.4C11 3.6 12 6 12 8Z'),
    path('M12 8C13.5 8 17 8 17 5.5A2.2 2.2 0 0 0 14.7 3.4C13 3.6 12 6 12 8Z'),
  ],
  handPointer: (): Prim[] => body(path('M9.5 13V4.75A1.75 1.75 0 0 1 13 4.75V10.5H16.5A3 3 0 0 1 19.5 13.5V15.5A5.5 5.5 0 0 1 14 21H12.5A5 5 0 0 1 8.6 19.1L4.9 14.6A1.6 1.6 0 0 1 7.3 12.5L9.5 15Z')),
  hand: (): Prim[] => body(path('M7 13V6A1.5 1.5 0 0 1 10 6V11.5V4.5A1.5 1.5 0 0 1 13 4.5V11.5V5.5A1.5 1.5 0 0 1 16 5.5V11.5V8A1.5 1.5 0 0 1 19 8V15A6.5 6.5 0 0 1 12.5 21.5H12A6 6 0 0 1 7.2 19.1L3.8 14.6A1.6 1.6 0 0 1 6.3 12.6L7 13.5Z')),
  handbag: (): Prim[] => [
    ...body(poly([[4, 9, 1.5], [20, 9, 1.5], [19, 21, 2.5], [5, 21, 2.5]], { closed: true })),
    path('M8.5 9V7A3.5 3.5 0 0 1 15.5 7V9'),
  ],
  heart: (): Prim[] => body(path(heartD)),
  house: (): Prim[] => [
    ...body(poly([[3.5, 10, 1], [12, 3, 1], [20.5, 10, 1], [20.5, 21, 2.5], [3.5, 21, 2.5]], { closed: true })),
    poly([[9.5, 21], [9.5, 15, 1], [14.5, 15, 1], [14.5, 21]]),
  ],
  idCard: (): Prim[] => [
    ...body(rect(2.5, 4.5, 19, 15, 3)),
    circle(8.5, 10.5, 2),
    path('M5.5 16.5A3 3 0 0 1 11.5 16.5'),
    line(14.5, 10, 18, 10),
    line(14.5, 14, 17, 14),
  ],
  image: (): Prim[] => [...body(rect(3, 3, 18, 18, 3)), circle(9, 9, 2), poly([[21, 15.5], [16, 10.5, 1.5], [5.5, 21]])],
  inbox: (): Prim[] => [
    ...body(poly([[2.5, 12], [5.5, 5, 1.5], [18.5, 5, 1.5], [21.5, 12], [21.5, 19, 2.5], [2.5, 19, 2.5]], { closed: true })),
    poly([[2.5, 12], [8, 12], [9.5, 14.5, 0.75], [14.5, 14.5, 0.75], [16, 12], [21.5, 12]]),
  ],
  input: (): Prim[] => [...body(rect(2.5, 6.5, 19, 11, 2.5)), line(6.5, 12, 10, 12), line(14, 9.5, 14, 14.5)],
  language: (): Prim[] => [
    line(3.5, 5.5, 12.5, 5.5),
    line(8, 3, 8, 5.5),
    poly([[10.5, 5.5], [9.75, 8.5], [8, 11.25], [4, 14]], { r: 3 }),
    poly([[5.5, 8.5], [7.75, 11.5], [11, 13.5]], { r: 3 }),
    poly([[12.5, 21], [16.75, 11], [21, 21]]),
    line(14, 17.5, 19.5, 17.5),
  ],
  laptop: (): Prim[] => [...body(rect(4.5, 4.5, 15, 11, 2)), line(2.5, 19.5, 21.5, 19.5)],
  layers: (): Prim[] => [
    ...body(poly([[12, 3], [21, 8], [12, 13], [3, 8]], { closed: true, r: 0.75 })),
    poly([[3, 12], [12, 17, 0.75], [21, 12]]),
    poly([[3, 16], [12, 21, 0.75], [21, 16]]),
  ],
  lightbulb: (): Prim[] => [
    ...body(path('M9 17V15.5C9 14 6 12.5 6 9A6 6 0 0 1 18 9C18 12.5 15 14 15 15.5V17Z')),
    line(9.5, 20.5, 14.5, 20.5),
  ],
  list: (): Prim[] => [line(9, 6, 20.5, 6), line(9, 12, 20.5, 12), line(9, 18, 20.5, 18), dot(4.25, 6), dot(4.25, 12), dot(4.25, 18)],
  mail: (): Prim[] => [...body(rect(2.5, 4.5, 19, 15, 3)), poly([[3.5, 7.5], [12, 13, 1], [20.5, 7.5]])],
  mapPin: (): Prim[] => [...body(path('M12 21.5C12 21.5 19 15.5 19 10A7 7 0 0 0 5 10C5 15.5 12 21.5 12 21.5Z')), circle(12, 10, 2.5)],
  menu: (): Prim[] => [line(3.5, 6, 20.5, 6), line(3.5, 12, 20.5, 12), line(3.5, 18, 20.5, 18)],
  message: (): Prim[] => body(path('M3.5 20.5L4.75 16.4A8.5 8.5 0 1 1 7.6 19.3Z')),
  messageSquare: (): Prim[] => body(poly([[3, 4, 3], [21, 4, 3], [21, 17, 3], [8, 17, 0.5], [3, 21, 0.5]], { closed: true })),
  mic: (): Prim[] => [...body(rect(8.5, 2.5, 7, 12, 3.5)), path('M5 11A7 7 0 0 0 19 11'), line(12, 18, 12, 21.5)],
  monitor: (): Prim[] => [...body(rect(2.5, 3.5, 19, 13, 2.5)), line(8, 20.5, 16, 20.5), line(12, 16.5, 12, 20.5)],
  moon: (): Prim[] => body(path('M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5A6.75 6.75 0 0 0 20.5 14.5Z')),
  palette: (): Prim[] => [
    ...body(path('M12 2.5A9.5 9.5 0 0 0 12 21.5C13.4 21.5 14 20.5 14 19.5C14 18 12.8 17.5 12.8 16.2C12.8 15 13.8 14 15 14H17.5A4 4 0 0 0 21.5 10C21.5 5.8 17.2 2.5 12 2.5Z')),
    dot(7.5, 11), dot(9.75, 7), dot(14.5, 6.75), dot(17.25, 10),
  ],
  panelLeft: (): Prim[] => [...body(rect(3, 3, 18, 18, 3)), line(9, 3, 9, 21)],
  panelRight: (): Prim[] => [...body(rect(3, 3, 18, 18, 3)), line(15, 3, 15, 21)],
  paperBag: (): Prim[] => [
    ...body(poly([[4.5, 7, 1], [19.5, 7, 1], [19.5, 21, 2.5], [4.5, 21, 2.5]], { closed: true })),
    path('M9 11V7A3 3 0 0 1 15 7V11'),
  ],
  pen: (): Prim[] => body(poly([[16, 4, 1.5], [20, 8, 1.5], [8, 20, 0.5], [3.5, 20.5, 0.5], [4, 16, 0.5]], { closed: true })),
  phone: (): Prim[] => body(poly([[3.5, 4, 2], [8.5, 3.5, 1], [10.5, 8.5, 1], [8, 10.5, 0.75], [13.5, 16, 0.75], [15.5, 13.5, 1], [20.5, 15.5, 1], [20, 20.5, 2], [16, 20.5, 4], [3.5, 8, 4]], { closed: true })),
  refreshCw: (): Prim[] => [
    path('M3.5 12A8.5 8.5 0 0 1 19.5 8'),
    poly([[19.5, 3.5], [19.5, 8], [15, 8]]),
    path('M20.5 12A8.5 8.5 0 0 1 4.5 16'),
    poly([[4.5, 20.5], [4.5, 16], [9, 16]]),
  ],
  refreshCcw: (): Prim[] => [
    path('M20.5 12A8.5 8.5 0 0 0 4.5 8'),
    poly([[4.5, 3.5], [4.5, 8], [9, 8]]),
    path('M3.5 12A8.5 8.5 0 0 0 19.5 16'),
    poly([[19.5, 20.5], [19.5, 16], [15, 16]]),
  ],
  scan: (): Prim[] => [
    poly([[3.5, 8.5], [3.5, 3.5, 2.5], [8.5, 3.5]]),
    poly([[15.5, 3.5], [20.5, 3.5, 2.5], [20.5, 8.5]]),
    poly([[3.5, 15.5], [3.5, 20.5, 2.5], [8.5, 20.5]]),
    poly([[15.5, 20.5], [20.5, 20.5, 2.5], [20.5, 15.5]]),
  ],
  search: (): Prim[] => [...body(circle(10.5, 10.5, 7)), line(15.75, 15.75, 20.5, 20.5)],
  search2: (): Prim[] => [...body(circle(13.5, 10.5, 7)), line(8.25, 15.75, 3.5, 20.5)],
  send: (): Prim[] => [
    ...body(poly([[21, 3, 1], [14.5, 21, 1], [11, 13, 0.5], [3, 9.5, 1]], { closed: true })),
    line(11, 13, 20.5, 3.5),
  ],
  sendH: (): Prim[] => [
    ...body(poly([[3.5, 4, 1], [21, 12, 1], [3.5, 20, 1], [6.5, 12, 0.5]], { closed: true })),
    line(6.5, 12, 13, 12),
  ],
  shapes: (): Prim[] => [
    ...body(poly([[7.5, 3], [12, 10.5], [3, 10.5]], { closed: true, r: 1 }), circle(7.5, 17, 4), rect(13.5, 13, 7.5, 8, 2)),
  ],
  shield: (): Prim[] => body(path(shieldD)),
  shirt: (): Prim[] => [
    ...body(poly([[8.5, 3.5, 0.5], [3, 6.5, 1], [4.5, 11, 1], [6.5, 10.5], [6.5, 20.5, 1.5], [17.5, 20.5, 1.5], [17.5, 10.5], [19.5, 11, 1], [21, 6.5, 1], [15.5, 3.5, 0.5]], { closed: true })),
    path('M9 3.6A3 3 0 0 0 15 3.6'),
  ],
  cart: (): Prim[] => [
    poly([[2.5, 3.5], [5, 3.5, 1], [7.5, 15.5, 1], [18, 15.5, 1], [20.5, 7, 1], [6, 7]]),
    ...body(circle(9, 19.5, 1.5), circle(17, 19.5, 1.5)),
  ],
  shuffle: (): Prim[] => [
    path('M2.5 17.5H6C9.5 17.5 11 6.5 15 6.5H20.5'),
    path('M2.5 6.5H6C7.5 6.5 8.7 8 9.6 9.7'),
    path('M14.4 14.3C15.3 16 16.5 17.5 18 17.5H20.5'),
    poly([[17.5, 3.5], [20.5, 6.5], [17.5, 9.5]]),
    poly([[17.5, 14.5], [20.5, 17.5], [17.5, 20.5]]),
  ],
  signal: (): Prim[] => [line(4, 20.5, 4, 17), line(9, 20.5, 9, 13), line(14, 20.5, 14, 9), line(19, 20.5, 19, 4.5)],
  sliders: (): Prim[] => [
    line(3.5, 6, 10.5, 6), line(15.5, 6, 20.5, 6), ...body(circle(13, 6, 2.5)),
    line(3.5, 12, 5.5, 12), line(10.5, 12, 20.5, 12), ...body(circle(8, 12, 2.5)),
    line(3.5, 18, 13.5, 18), line(18.5, 18, 20.5, 18), ...body(circle(16, 18, 2.5)),
  ],
  smartphone: (): Prim[] => [...body(rect(6, 2.5, 12, 19, 3)), line(10.5, 18, 13.5, 18)],
  square: (): Prim[] => body(rect(4.5, 4.5, 15, 15, 3)),
  sticky: (): Prim[] => [
    ...body(poly([[3.5, 3.5, 2.5], [20.5, 3.5, 2.5], [20.5, 14.5, 0.5], [14.5, 20.5, 0.5], [3.5, 20.5, 2.5]], { closed: true })),
    poly([[14.5, 20.5], [14.5, 14.5, 1], [20.5, 14.5]]),
  ],
  subtitles: (): Prim[] => [
    ...body(rect(2.5, 4.5, 19, 15, 3)),
    line(6.5, 11.5, 10, 11.5), line(13, 11.5, 17.5, 11.5),
    line(6.5, 15.5, 14, 15.5),
  ],
  tagStart: (): Prim[] => [
    ...body(poly([[2.5, 12, 1], [7.5, 5.5, 1.5], [21.5, 5.5, 2.5], [21.5, 18.5, 2.5], [7.5, 18.5, 1.5]], { closed: true })),
    circle(8.5, 12, 1.25),
  ],
  tag: (): Prim[] => [
    ...body(poly([[3, 3, 2], [11.5, 3, 1], [21, 12.5, 1.5], [12.5, 21, 1.5], [3, 11.5, 1]], { closed: true })),
    circle(7.75, 7.75, 1.25),
  ],
  terminal: (): Prim[] => [poly([[4, 7], [9, 12], [4, 17]]), line(12, 17, 20, 17)],
  truck: (): Prim[] => [
    ...body(poly(wells([[2.5, 17.5, 1.5], [2.5, 5.5, 2], [14.5, 5.5, 2], [14.5, 9], [18, 9, 1], [21.5, 12.5, 1], [21.5, 17.5, 1.5]], [17.5, 7]), { closed: true })),
    circle(7, 17.5, 2.4),
    circle(17.5, 17.5, 2.4),
  ],
  user: (): Prim[] => [...body(circle(12, 7.5, 4)), path('M4.5 20.5V19.5A5 5 0 0 1 9.5 14.5H14.5A5 5 0 0 1 19.5 19.5V20.5')],
  video: (): Prim[] => [...body(rect(2.5, 6, 13, 12, 3)), poly([[15.5, 10.5], [21.5, 7], [21.5, 17], [15.5, 13.5]], { closed: true, r: 1 })],
  wallet: (): Prim[] => [...body(rect(2.5, 5, 19, 15, 3)), path('M21.5 10H17A2.5 2.5 0 0 0 17 15H21.5')],
  wand: (): Prim[] => [...body(poly(rot(12.5, 12.5, 21, 4.5, 45, 1.5), { closed: true })), line(4.6, 8.8, 8.8, 4.6)],
  wrench: (): Prim[] =>
    body(path('M12.15 9.33L20.22 17.4A2 2 0 0 1 17.4 20.22L9.33 12.15A5 5 0 0 1 2.95 5.43L5.56 8.03L8.03 5.56L5.43 2.95A5 5 0 0 1 12.15 9.33Z')),
  zap: (): Prim[] => body(poly([[13, 2.5], [4, 13.5], [12, 13.5], [11, 21.5], [20, 10.5], [12, 10.5]], { closed: true, r: 1 })),
  scanText: (): Prim[] => [...O.scan(), line(7.5, 9.5, 16.5, 9.5), line(7.5, 14.5, 13.5, 14.5)],
};

const heartGlyph = (): Prim[] => body(path(heartD));
const starGlyph = (): Prim[] => body(poly(radial(12, 12.6, [10.25, 5.1], 5), { closed: true, r: 1 }));

export const ai = defineIcons('ai', {
  'activity-ai': { tags: ['pulse'], draw: withBot(O.activity()) },
  'app-window-ai': { tags: ['application'], draw: withBot(O.appWindow()) },
  'audio-lines-ai': { tags: ['voice', 'sound'], draw: withBot(O.audioLines()) },
  'bandage-ai': { tags: ['health', 'fix'], draw: withBot(O.bandage()) },
  'battery-ai': { tags: ['power'], draw: withBot(O.battery(), 0.8, 10.5, 17) },
  'bell-ai': { tags: ['notification'], draw: withBot(O.bell()) },
  'book-open-ai': { tags: ['read', 'learn'], draw: withBot(O.bookOpen()) },
  bot: {
    tags: ['ai', 'assistant', 'agent'],
    draw: [
      ...body(rect(4, 8, 16, 12.5, 3.5)),
      line(12, 8, 12, 5),
      dot(12, 3.75),
      line(9, 12.75, 9, 14.75),
      line(15, 12.75, 15, 14.75),
      line(2, 12.5, 2, 15.5),
      line(22, 12.5, 22, 15.5),
    ],
  },
  'bot-circle': {
    tags: ['assistant', 'agent'],
    draw: [...body(circle(12, 13.5, 8)), line(12, 5.5, 12, 4), dot(12, 2.75), ...eyes(13.25, 9, 15)],
  },
  'bot-cloud': { tags: ['assistant', 'online'], draw: [...body(path(cloudD)), ...eyes(14.25, 9.5, 14.5)] },
  'bot-droplet': {
    tags: ['assistant'],
    draw: [...body(path('M12 2.5C12 2.5 19 9.5 19 14.5A7 7 0 0 1 5 14.5C5 9.5 12 2.5 12 2.5Z')), ...eyes(14.5, 9.5, 14.5)],
  },
  'bot-frown': {
    tags: ['sad', 'error'],
    draw: [...botBase(), line(9, 11.5, 9, 13), line(15, 11.5, 15, 13), path('M9.5 17.5A3.5 3.5 0 0 1 14.5 17.5')],
  },
  'bot-heart': { tags: ['assistant', 'favorite'], draw: mod([...botBase(), ...botEyes()], heartGlyph()) },
  'bot-message': {
    tags: ['chat', 'assistant'],
    draw: [...O.messageSquare(), line(12, 4, 12, 2), ...eyes(10.5, 9, 15)],
  },
  'bot-network': {
    tags: ['agents', 'connect'],
    draw: [
      ...body(rect(6, 5.5, 12, 8.5, 2.5)),
      line(12, 5.5, 12, 3),
      dot(9.5, 9.75),
      dot(14.5, 9.75),
      line(12, 14, 12, 17.75),
      poly([[5, 17.75], [5, 16.25, 1], [19, 16.25, 1], [19, 17.75]]),
      circle(5, 19.75, 1.5),
      circle(12, 19.75, 1.5),
      circle(19, 19.75, 1.5),
    ],
  },
  'bot-off': { tags: ['disabled'], draw: off([...botBase(), ...botEyes()]) },
  'bot-simple': { tags: ['assistant'], draw: [...body(rect(3, 5.5, 18, 13, 4)), ...eyes(12, 9, 15)] },
  'bot-square': {
    tags: ['assistant', 'robot'],
    draw: [...body(rect(4.5, 7, 15, 14, 1.5)), line(12, 7, 12, 4.5), dot(12, 3.25), ...eyes(13.5, 9, 15)],
  },
  'bot-star': { tags: ['assistant', 'favorite'], draw: mod([...botBase(), ...botEyes()], starGlyph()) },
  'brain-circuit': {
    tags: ['neural', 'mind'],
    draw: [
      ...body(path(`${brainLeft}Z`)),
      path('M8.5 9.5A2.5 2.5 0 0 0 8 14'),
      poly([[12, 8.5], [15, 8.5, 1], [17, 6.5]]),
      circle(18.25, 5.25, 1.5),
      line(12, 12.5, 18, 12.5),
      circle(19.75, 12.5, 1.5),
      poly([[12, 16], [15, 16, 1], [17, 18]]),
      circle(18.25, 19.25, 1.5),
    ],
  },
  'brain-cog': { tags: ['thinking', 'settings'], draw: mod(brain(), body(poly(radial(12, 12, [10, 10, 6.5, 6.5], 6, -15), { closed: true, r: 1.5 }))) },
  'brain-ai': { tags: ['mind', 'intelligence'], draw: withBot(brain()) },
  'broom-ai': { tags: ['clean', 'sweep'], draw: withBot(O.broom()) },
  'calculator-ai': { tags: ['math'], draw: withBot(O.calculator()) },
  'calendar-ai': { tags: ['schedule', 'date'], draw: withBot(O.calendar()) },
  'camera-ai': { tags: ['photo'], draw: withBot(O.camera()) },
  'captions-ai': { tags: ['cc', 'transcribe'], draw: withBot(O.captions()) },
  'car-ai': { tags: ['vehicle', 'drive'], draw: withBot(O.car(), 0.8, 9.75, 15.5) },
  'chart-area-ai': { tags: ['graph', 'analytics'], draw: withBot(O.chartArea()) },
  'chart-bar-ai': { tags: ['graph', 'analytics'], draw: withBot(O.chartBar()) },
  'chart-column-ai': { tags: ['graph', 'analytics'], draw: withBot(O.chartColumn()) },
  'chart-gantt-ai': { tags: ['timeline', 'project'], draw: withBot(O.chartGantt()) },
  'chart-line-increasing-ai': { tags: ['growth', 'forecast'], draw: withBot(O.chartLineUp()) },
  'chart-line-ai': { tags: ['graph', 'analytics'], draw: withBot(O.chartLine()) },
  'chart-no-axes-combined-ai': { tags: ['graph', 'analytics'], draw: withBot(O.chartCombined()) },
  'chart-scatter-bubble-ai': { tags: ['graph', 'analytics'], draw: withBot(O.chartBubble()) },
  'chart-scatter-ai': { tags: ['graph', 'analytics'], draw: withBot(O.chartScatter()) },
  'chart-spline-ai': { tags: ['graph', 'curve'], draw: withBot(O.chartSpline()) },
  'circle-check-ai': { tags: ['done', 'verify'], draw: withBot(O.circleCheck()) },
  'circle-dashed-ai': { tags: ['draft', 'pending'], draw: withBot(O.circleDashed()) },
  'circle-trending-up-ai': { tags: ['growth'], draw: withBot(O.circleTrend()) },
  'clock-ai': { tags: ['time'], draw: withBot(O.clock()) },
  'cloud-ai': { tags: ['online'], draw: withBot(O.cloud(), 0.8, 9.75, 15.5) },
  'cpu-ai': { tags: ['chip', 'processor'], draw: withBot(O.cpu()) },
  'credit-card-2-ai': { tags: ['payment'], draw: withBot(O.creditCard2(), 0.8, 9.75, 15.5) },
  'credit-card-ai': { tags: ['payment'], draw: withBot(O.creditCard(), 0.8, 9.75, 15.5) },
  'cursor-ai': { tags: ['pointer', 'click'], draw: withBot(O.cursor()) },
  'database-ai': { tags: ['data', 'storage'], draw: withBot(O.database()) },
  'dollar-sign-ai': { tags: ['money', 'price'], draw: withBot(O.dollar()) },
  'easel-ai': { tags: ['art', 'board'], draw: withBot(O.easel()) },
  'eraser-ai': { tags: ['remove', 'clean'], draw: withBot(O.eraser()) },
  'expand-ai': { tags: ['upscale', 'enlarge'], draw: withBot(O.expand()) },
  'eye-ai': { tags: ['vision', 'view'], draw: withBot(O.eye()) },
  'file-ai': { tags: ['document'], draw: withBotLow(O.file()) },
  'film-ai': { tags: ['video', 'movie'], draw: withBot(O.film()) },
  'folder-ai': { tags: ['directory'], draw: withBot(O.folder()) },
  'gift-ai': { tags: ['present'], draw: withBot(O.gift()) },
  'hand-pointer-ai': { tags: ['click', 'tap'], draw: withBot(O.handPointer()) },
  'hand-ai': { tags: ['gesture', 'palm'], draw: withBot(O.hand()) },
  'handbag-ai': { tags: ['shopping', 'fashion'], draw: withBot(O.handbag(), 0.72, 8, 15.5) },
  'heart-ai': { tags: ['like', 'favorite'], draw: withBot(O.heart()) },
  'house-ai': { tags: ['home'], draw: withBot(O.house()) },
  'id-card-ai': { tags: ['identity', 'badge'], draw: withBot(O.idCard()) },
  'image-ai': { tags: ['photo', 'generate'], draw: withBot(O.image()) },
  'inbox-ai': { tags: ['mail'], draw: withBot(O.inbox()) },
  'input-ai': { tags: ['field', 'prompt'], draw: withBot(O.input()) },
  'language-ai': { tags: ['translate'], draw: withBot(O.language()) },
  'laptop-ai': { tags: ['computer'], draw: withBot(O.laptop()) },
  'layers-ai': { tags: ['stack'], draw: withBot(O.layers()) },
  'lightbulb-ai': { tags: ['idea'], draw: withBot(O.lightbulb()) },
  'list-ai': { tags: ['items'], draw: withBot(O.list()) },
  'mail-ai': { tags: ['email'], draw: withBot(O.mail()) },
  'map-pin-ai': { tags: ['location'], draw: withBot(O.mapPin()) },
  'menu-ai': { tags: ['navigation'], draw: withBot(O.menu()) },
  'message-ai': { tags: ['chat'], draw: withBot(O.message()) },
  'message-square-ai': { tags: ['chat'], draw: withBot(O.messageSquare()) },
  'mic-ai': { tags: ['voice'], draw: withBot(O.mic()) },
  'monitor-ai': { tags: ['screen', 'desktop'], draw: withBot(O.monitor()) },
  'moon-ai': { tags: ['night', 'dark'], draw: withBot(O.moon()) },
  'palette-ai': { tags: ['color', 'design'], draw: withBot(O.palette()) },
  'panel-left-ai': { tags: ['sidebar'], draw: withBot(O.panelLeft()) },
  'panel-right-ai': { tags: ['sidebar'], draw: withBot(O.panelRight()) },
  'paper-bag-ai': { tags: ['shopping'], draw: withBot(O.paperBag(), 0.72, 8, 15.5) },
  'pen-ai': { tags: ['write', 'edit'], draw: withBot(O.pen()) },
  'phone-ai': { tags: ['call'], draw: withBot(O.phone()) },
  'refresh-ccw-ai': { tags: ['regenerate', 'sync'], draw: withBot(O.refreshCcw()) },
  'refresh-cw-ai': { tags: ['regenerate', 'sync'], draw: withBotLow(O.refreshCw()) },
  'scan-ai': { tags: ['detect'], draw: withBot(O.scan()) },
  'scan-text-ai': { tags: ['ocr', 'read'], draw: withBot(O.scanText()) },
  'search-2-ai': { tags: ['find'], draw: withBot(O.search2()) },
  'search-ai': { tags: ['find'], draw: withBot(O.search()) },
  'send-horizontal-ai': { tags: ['submit'], draw: withBot(O.sendH()) },
  'send-ai': { tags: ['submit'], draw: withBotLow(O.send()) },
  'shapes-ai': { tags: ['generate', 'design'], draw: withBot(O.shapes()) },
  'shield-ai': { tags: ['security', 'safety'], draw: withBot(O.shield()) },
  'shirt-ai': { tags: ['fashion', 'try on'], draw: withBot(O.shirt()) },
  'shopping-cart-ai': { tags: ['shop', 'buy'], draw: withBot(O.cart()) },
  'shuffle-ai': { tags: ['random', 'mix'], draw: withBot(O.shuffle()) },
  'signal-ai': { tags: ['strength'], draw: withBot(O.signal()) },
  'sliders-horizontal-ai': { tags: ['adjust', 'tune'], draw: withBot(O.sliders()) },
  'smartphone-ai': { tags: ['mobile'], draw: withBot(O.smartphone()) },
  'ai-badge': { tags: ['bot', 'assistant'], draw: inCircle([...body(rect(3, 7.5, 18, 13.5, 4)), line(12, 7.5, 12, 4.5), dot(12, 3), circle(8.75, 14, 0.7), circle(15.25, 14, 0.7)]) },
  ai: {
    tags: ['bot', 'assistant', 'artificial intelligence'],
    draw: [...body(rect(3, 7.5, 18, 13.5, 4)), line(12, 7.5, 12, 4.5), dot(12, 3), circle(8.75, 14, 0.7), circle(15.25, 14, 0.7)],
  },
  'square-ai': { tags: ['shape'], draw: withBot(O.square()) },
  'sticky-note-ai': { tags: ['note', 'memo'], draw: withBot(O.sticky()) },
  'subtitles-ai': { tags: ['captions', 'transcribe'], draw: withBot(O.subtitles()) },
  'tag-horizontal-start-ai': { tags: ['label'], draw: withBot(O.tagStart()) },
  'tag-ai': { tags: ['label', 'classify'], draw: withBot(O.tag()) },
  'terminal-ai': { tags: ['console', 'code'], draw: withBot(O.terminal()) },
  'truck-ai': { tags: ['delivery', 'shipping'], draw: withBot(O.truck()) },
  'user-ai': { tags: ['account', 'avatar'], draw: withBot(O.user()) },
  'video-ai': { tags: ['camera', 'generate'], draw: withBot(O.video(), 0.8, 9.75, 17) },
  'wallet-ai': { tags: ['money', 'payment'], draw: withBot(O.wallet(), 0.8, 9.75, 15.5) },
  'wand-ai': { tags: ['magic', 'edit'], draw: withBot(O.wand()) },
  'wrench-ai': { tags: ['tool', 'fix'], draw: withBot(O.wrench()) },
  'zap-ai': { tags: ['fast', 'automation'], draw: withBot(O.zap()) },
});
