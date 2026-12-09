import { body, circle, datan2, dcos, defineIcons, detail, dhypot, dot, dsin, line, path, poly, radial, rect, type Prim } from '../core.ts';

type Pt = [number, number];
type Seg = { k: 'L'; p: number[] } | { k: 'A'; cx: number; cy: number; r: number; a0: number; a1: number } | { k: 'C'; p: number[] };

function arcSeg(x1: number, y1: number, r: number, large: number, sweep: number, x2: number, y2: number): Seg {
  const hx = (x1 - x2) / 2, hy = (y1 - y2) / 2;
  const d2 = hx * hx + hy * hy;
  const rr = Math.max(r, Math.sqrt(d2));
  const k = (large !== sweep ? 1 : -1) * Math.sqrt(Math.max(0, (rr * rr - d2) / d2));
  const cx = k * hy + (x1 + x2) / 2, cy = -k * hx + (y1 + y2) / 2;
  const a0 = datan2(y1 - cy, x1 - cx);
  let da = datan2(y2 - cy, x2 - cx) - a0;
  if (sweep && da < 0) da += 2 * Math.PI;
  if (!sweep && da > 0) da -= 2 * Math.PI;
  return { k: 'A', cx, cy, r: rr, a0, a1: a0 + da };
}

function parse(d: string): { segs: Seg[]; closed: boolean } {
  const tok: (string | number)[] = [...d.matchAll(/([MLHVCAZ])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/gi)].map((m) => (m[1] !== undefined ? m[1] : Number(m[2])));
  const segs: Seg[] = [];
  let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, closed = false;
  const n = () => tok[i++] as number;
  while (i < tok.length) {
    if (typeof tok[i] === 'string') cmd = tok[i++] as string;
    if (cmd === 'M') { x = sx = n(); y = sy = n(); cmd = 'L'; continue; }
    if (cmd === 'Z') { if (dhypot(x - sx, y - sy) > 1e-6) segs.push({ k: 'L', p: [x, y, sx, sy] }); x = sx; y = sy; closed = true; continue; }
    let nx = x, ny = y;
    if (cmd === 'L') { nx = n(); ny = n(); segs.push({ k: 'L', p: [x, y, nx, ny] }); }
    else if (cmd === 'H') { nx = n(); segs.push({ k: 'L', p: [x, y, nx, ny] }); }
    else if (cmd === 'V') { ny = n(); segs.push({ k: 'L', p: [x, y, nx, ny] }); }
    else if (cmd === 'C') { const c = [n(), n(), n(), n(), n(), n()]; nx = c[4]; ny = c[5]; segs.push({ k: 'C', p: [x, y, ...c] }); }
    else if (cmd === 'A') { const r = n(); n(); n(); const lg = n(), sw = n(); nx = n(); ny = n(); segs.push(arcSeg(x, y, r, lg, sw, nx, ny)); }
    x = nx; y = ny;
  }
  return { segs, closed };
}

function segsOf(p: Prim, sharp = false): { segs: Seg[]; closed: boolean } {
  if (p.kind === 'line') return { segs: [{ k: 'L', p: [p.x1, p.y1, p.x2, p.y2] }], closed: false };
  if (p.kind === 'circle') return { segs: [{ k: 'A', cx: p.cx, cy: p.cy, r: p.r, a0: -Math.PI / 2, a1: 1.5 * Math.PI }], closed: true };
  if (p.kind === 'rect') {
    const r = sharp ? 0 : Math.min(p.r, p.w / 2, p.h / 2), { x, y, w, h } = p;
    return parse(`M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`);
  }
  return parse(sharp ? p.sharp : p.d);
}

function at(s: Seg, t: number): Pt {
  if (s.k === 'A') { const a = s.a0 + (s.a1 - s.a0) * t; return [s.cx + s.r * dcos(a), s.cy + s.r * dsin(a)]; }
  const p = s.p;
  if (s.k === 'L') return [p[0] + (p[2] - p[0]) * t, p[1] + (p[3] - p[1]) * t];
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t;
  return [a * p[0] + b * p[2] + c * p[4] + e * p[6], a * p[1] + b * p[3] + c * p[5] + e * p[7]];
}

const f = (v: number) => String(Math.round(v * 1000) / 1000);

function piece(s: Seg, t0: number, t1: number): string {
  const [x, y] = at(s, t1);
  if (s.k === 'L') return `L${f(x)} ${f(y)}`;
  if (s.k === 'A') {
    const da = (s.a1 - s.a0) * (t1 - t0);
    if (Math.abs(da) > Math.PI * 1.9) return piece(s, t0, (t0 + t1) / 2) + piece(s, (t0 + t1) / 2, t1);
    return `A${f(s.r)} ${f(s.r)} 0 ${Math.abs(da) > Math.PI ? 1 : 0} ${da > 0 ? 1 : 0} ${f(x)} ${f(y)}`;
  }
  const q = (t: number) => at(s, t0 + (t1 - t0) * t);
  const [p0, p3] = [q(0), q(1)], d = (t1 - t0) / 3, h = 1e-4;
  const tan = (t: number): Pt => { const a = at(s, Math.max(0, t - h)), b = at(s, Math.min(1, t + h)); const k = (Math.min(1, t + h) - Math.max(0, t - h)); return [(b[0] - a[0]) / k, (b[1] - a[1]) / k]; };
  const d0 = tan(t0), d1 = tan(t1);
  return `C${f(p0[0] + d0[0] * d)} ${f(p0[1] + d0[1] * d)} ${f(p3[0] - d1[0] * d)} ${f(p3[1] - d1[1] * d)} ${f(x)} ${f(y)}`;
}

function clipSegs(segs: Seg[], hide: (x: number, y: number) => boolean): string {
  let out = '';
  let last: Pt | null = null;
  for (const s of segs) {
    const vis = (t: number) => { const [x, y] = at(s, t); return !hide(x, y); };
    const edge = (a: number, b: number) => { const va = vis(a); for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (vis(m) === va) a = m; else b = m; } return (a + b) / 2; };
    const emit = (t0: number, t1: number) => {
      const p0 = at(s, t0), p1 = at(s, t1);
      let len = 0, prev = p0;
      for (let k = 1; k <= 8; k++) { const q = at(s, t0 + ((t1 - t0) * k) / 8); len += dhypot(q[0] - prev[0], q[1] - prev[1]); prev = q; }
      if (len < 0.6 && t0 > 0 && t1 < 1) return;
      if (!last || dhypot(last[0] - p0[0], last[1] - p0[1]) > 1e-3) out += `M${f(p0[0])} ${f(p0[1])}`;
      out += piece(s, t0, t1);
      last = p1;
    };
    const steps = 160;
    let v = vis(0), start = v ? 0 : -1, prev = 0;
    for (let k = 1; k <= steps; k++) {
      const t = k / steps, vt = vis(t);
      if (vt !== v) { const b = edge(prev, t); if (vt) start = b; else { emit(start, b); start = -1; } }
      v = vt; prev = t;
    }
    if (start >= 0) emit(start, 1);
  }
  return out;
}

function clip(prims: Prim[], hide: (x: number, y: number) => boolean): Prim[] {
  return prims.flatMap((p) => {
    const { segs } = segsOf(p);
    const steps = segs.flatMap((s) => Array.from({ length: 41 }, (_, k) => at(s, k / 40)));
    if (!steps.some(([x, y]) => hide(x, y))) return [p];
    const d = clipSegs(segs, hide);
    if (!d) return [];
    return [path(d, { sharp: clipSegs(segsOf(p, true).segs, hide) })];
  });
}

function outline(p: Prim): { pts: Pt[]; closed: boolean } {
  const { segs, closed } = segsOf(p);
  return { pts: segs.flatMap((s) => Array.from({ length: 48 }, (_, k) => at(s, k / 47))), closed: closed && p.kind !== 'line' };
}

function near(pts: Pt[], x: number, y: number, m: number): boolean {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
    if (dhypot(ax + dx * t - x, ay + dy * t - y) < m) return true;
  }
  return false;
}

function inside(pts: Pt[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Draws `back` as if it sat behind `front`, with a gap around the front shapes. */
function behind(back: Prim[], front: Prim[], gap = 2.25): Prim[] {
  const shapes = front.map(outline);
  return clip(detail(back), (x, y) => shapes.some((o) => (o.closed && inside(o.pts, x, y)) || near(o.pts, x, y, gap)));
}

const wave = (y: number, r: number, x0 = 2.5, x1 = 21.5, n = 4) => {
  const w = (x1 - x0) / n;
  let d = `M${x0} ${y}`;
  for (let k = 1; k <= n; k++) d += `A${r} ${r} 0 0 ${k % 2} ${f(x0 + w * k)} ${y}`;
  return path(d);
};

const lens = (x1: number, y1: number, x2: number, y2: number, b = 2) => {
  const c = dhypot(x2 - x1, y2 - y1), r = (c * c) / 4 / (2 * b) + b / 2;
  return path(`M${x1} ${y1}A${f(r)} ${f(r)} 0 0 1 ${x2} ${y2}A${f(r)} ${f(r)} 0 0 1 ${x1} ${y1}Z`);
};

const beeBody = () => body(rect(8.5, 7, 7, 14.5, 3.5));
const pigHead = () => body(circle(12, 13, 8));

const CAT = 'M5 9.5L4.5 3.5L9.5 6.25C11.1 5.75 12.9 5.75 14.5 6.25L19.5 3.5L19 9.5C20 10.75 20.5 12.4 20.5 14C20.5 18.25 16.75 21 12 21C7.25 21 3.5 18.25 3.5 14C3.5 12.4 4 10.75 5 9.5Z';
const dogHead = () => body(circle(12, 13, 7));
const RAT = 'M7 18C6 13.5 8.5 9.75 12.5 9.75C15.75 9.75 18.25 12.25 21.25 15.75C22 16.6 21.4 18 20.25 18Z';
const rabbitHead = () => body(circle(12, 15.5, 5.75));
const shell = () => body(path('M12 6.25A6 6.25 0 0 1 12 18.75A6 6.25 0 0 1 12 6.25Z'));

export const animals = defineIcons('animals', {
  bee: {
    tags: ['honey', 'insect'],
    draw: [
      ...beeBody(),
      line(8.5, 12.25, 15.5, 12.25), line(8.5, 16.25, 15.5, 16.25),
      line(10.5, 7, 9.5, 3.5), line(13.5, 7, 14.5, 3.5),
      ...behind([lens(10, 11.5, 2.5, 6, 3.25), lens(14, 11.5, 21.5, 6, 3.25)], beeBody(), 1.75),
    ],
  },
  beehouse: {
    tags: ['beehive', 'hive', 'honey'],
    draw: [...body(path('M4 20.5V12A8 8 0 0 1 20 12V20.5Z')), line(5.2, 8, 18.8, 8), line(4, 13, 20, 13), path('M9.5 20.5A2.5 2.5 0 0 1 14.5 20.5')],
  },
  bird: {
    tags: ['animal', 'tweet'],
    draw: [
      ...body(path('M13 8.5A3.5 3.5 0 0 1 19.8 7L22 8.5L19.6 9.6C19 15.5 14.5 19 8 19H2.5L7 15.5C7.5 12 9.5 9.5 13 8.5Z')),
      path('M8.5 15.5C11.5 15.5 14 13.5 14.5 11'),
      dot(16.75, 7.75),
    ],
  },
  fish: {
    tags: ['animal', 'sea'],
    draw: [...body(path('M21.5 12A7.2 7.2 0 0 0 7.5 12L3 7.5V16.5L7.5 12A7.2 7.2 0 0 0 21.5 12Z')), dot(16.75, 10.5)],
  },
  'paw-print': {
    tags: ['pet', 'dog', 'cat'],
    draw: body(
      circle(5.5, 10.5, 1.9), circle(9.25, 5.25, 1.9), circle(14.75, 5.25, 1.9), circle(18.5, 10.5, 1.9),
      path('M12 12C14.5 12 18 15.5 18 18.2C18 20.5 16 21.2 14.5 20.6C13 20 11 20 9.5 20.6C8 21.2 6 20.5 6 18.2C6 15.5 9.5 12 12 12Z'),
    ),
  },
  pig: {
    tags: ['animal', 'farm'],
    draw: [
      ...pigHead(),
      ...behind([poly([[5, 9.5], [4, 3.5], [10, 5.5]], { closed: true, r: 1 }), poly([[19, 9.5], [20, 3.5], [14, 5.5]], { closed: true, r: 1 })], pigHead(), 1.75),
      rect(8.5, 13.5, 7, 5, 2.5), dot(10.75, 16), dot(13.25, 16), dot(8.75, 10.5), dot(15.25, 10.5),
    ],
  },
  'whale-tail': {
    tags: ['ocean', 'sea'],
    draw: [
      ...body(path('M12 17.5C12 14.5 11.5 12.75 10 11.25C8 9.25 4.5 9.25 3 5C6 5 9.5 5.75 12 8.75C14.5 5.75 18 5 21 5C19.5 9.25 16 9.25 14 11.25C12.5 12.75 12 14.5 12 17.5Z')),
      wave(20.25, 3.5),
    ],
  },
  cat: {
    tags: ['kitten', 'pet', 'animal'],
    draw: [...body(path(CAT)), dot(9, 13.25), dot(15, 13.25), path('M9.75 16.25A2.25 2.25 0 0 0 12 16.25A2.25 2.25 0 0 0 14.25 16.25')],
  },
  dog: {
    tags: ['puppy', 'pet', 'animal'],
    draw: [
      ...dogHead(),
      ...behind([poly([[8.5, 6.5, 1], [4, 5, 2], [2.5, 12.5, 1.5], [5.5, 15.5, 1]], { closed: true }), poly([[15.5, 6.5, 1], [20, 5, 2], [21.5, 12.5, 1.5], [18.5, 15.5, 1]], { closed: true })], dogHead(), 1.75),
      dot(9.5, 11.5), dot(14.5, 11.5),
      poly([[10.5, 14.25], [13.5, 14.25], [12, 16]], { closed: true, r: 0.5 }),
      line(12, 16, 12, 17.75),
    ],
  },
  rat: {
    tags: ['mouse', 'rodent', 'animal'],
    draw: [
      ...body(path(RAT)),
      ...behind([circle(14.5, 8.75, 2.5)], body(path(RAT)), 1.75),
      dot(17.5, 14),
      path('M6.75 16.25C3.5 16.5 2 14 3.25 11.25'),
      line(10.5, 18, 10.5, 20), line(16, 18, 16, 20),
    ],
  },
  rabbit: {
    tags: ['bunny', 'hare', 'animal'],
    draw: [
      ...rabbitHead(),
      ...behind([lens(9.75, 11, 7.25, 2.5, 2.25), lens(14.25, 11, 16.75, 2.5, 2.25)], rabbitHead(), 1.75),
      dot(9.75, 15), dot(14.25, 15),
      poly([[11, 17.25], [12, 18.25], [13, 17.25]]),
    ],
  },
  turtle: {
    tags: ['tortoise', 'slow', 'animal'],
    draw: [
      ...shell(),
      ...behind([circle(12, 3.75, 2)], shell(), 1.75),
      poly(radial(12, 12.5, [3], 6), { closed: true, r: 0.5 }),
      line(7, 8.75, 4.75, 6.5), line(17, 8.75, 19.25, 6.5), line(7, 16.25, 4.75, 18.5), line(17, 16.25, 19.25, 18.5),
      line(12, 18.75, 12, 21),
    ],
  },
});
