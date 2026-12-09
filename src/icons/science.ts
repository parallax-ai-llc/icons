import { body, circle, datan2, dcos, defineIcons, detail, dhypot, dsin, edge, line, path, plate, poly, rect, type Point, type Prim } from '../core.ts';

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
    const cut = path(d, { sharp: clipSegs(segsOf(p, true).segs, hide) });
    return p.role === 'body' ? [...plate(p), ...edge(cut)] : [cut];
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

/** Draws `back` as if it sat behind `front`, with a gap around the front shapes. With `keepBody` a cut body keeps its plate. */
function behind(back: Prim[], front: Prim[], gap = 2.25, keepBody = false): Prim[] {
  const shapes = front.map(outline);
  return clip(keepBody ? back : detail(back), (x, y) => shapes.some((o) => (o.closed && inside(o.pts, x, y)) || near(o.pts, x, y, gap)));
}

/** The `-off` slash from top left to bottom right, with the drawing cut around it. */
function off(prims: Prim[], gap = 2.5): Prim[] {
  return [...clip(prims, (x, y) => near([[3.5, 3.5], [20.5, 20.5]], x, y, gap)), line(3.5, 3.5, 20.5, 20.5)];
}

/** Rotates a drawing by `deg` degrees clockwise around (cx, cy). */
function turn(prims: Prim[], deg: number, cx = 12, cy = 12): Prim[] {
  const a = (deg * Math.PI) / 180, c = dcos(a), s = dsin(a);
  const R = (x: number, y: number): Pt => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
  const rot = (segs: Seg[]): Seg[] => segs.map((g) => {
    if (g.k === 'A') { const [x, y] = R(g.cx, g.cy); return { ...g, cx: x, cy: y, a0: g.a0 + a, a1: g.a1 + a }; }
    const p: number[] = [];
    for (let i = 0; i < g.p.length; i += 2) p.push(...R(g.p[i], g.p[i + 1]));
    return { k: g.k, p };
  });
  return prims.map((p) => {
    const one = (sharp: boolean) => { const { segs, closed } = segsOf(p, sharp); return clipSegs(rot(segs), () => false) + (closed ? 'Z' : ''); };
    return { ...path(one(false), { sharp: one(true) }), role: p.role };
  });
}

const FLASK: Point[] = [[9.5, 2.5, 0], [14.5, 2.5, 0], [14.5, 8.5, 1], [20.5, 21, 2], [3.5, 21, 2], [9.5, 8.5, 1]];
const flask = () => [...body(poly(FLASK, { closed: true })), line(8, 2.5, 16, 2.5), line(6.38, 15, 17.62, 15)];
const ban = () => [...body(circle(18, 18, 3.75)), line(15.35, 15.35, 20.65, 20.65)];

const ellipse = (rx: number, ry: number, deg: number) => {
  const a = (deg * Math.PI) / 180, c = dcos(a), s = dsin(a);
  const [x1, y1, x2, y2] = [12 + rx * c, 12 + rx * s, 12 - rx * c, 12 - rx * s].map(f);
  return path(`M${x1} ${y1}A${rx} ${ry} ${deg} 1 1 ${x2} ${y2}A${rx} ${ry} ${deg} 1 1 ${x1} ${y1}Z`);
};

const tube = (cx: number, top: number, bottom: number, w = 3) =>
  body(path(`M${cx - w} ${top}V${bottom}A${w} ${w} 0 0 0 ${cx + w} ${bottom}V${top}Z`));
const testTube = () => [...tube(12, 3, 17.5), line(7.5, 3, 16.5, 3), line(9, 12, 15, 12)];

const ring = (): Prim[] => {
  const a = (-22 * Math.PI) / 180, c = dcos(a), s = dsin(a), pts: Point[] = [];
  for (let k = 0; k <= 96; k++) {
    const t = (k / 96) * 2 * Math.PI, u = 10 * dcos(t), v = 3.6 * dsin(t);
    pts.push([f2(12 + u * c - v * s), f2(12 + u * s + v * c)]);
  }
  const back = (x: number, y: number) => -(x - 12) * s + (y - 12) * c < 0;
  return clip([poly(pts)], (x, y) => back(x, y) && dhypot(x - 12, y - 12) < 6.5 + 2);
};
const f2 = (v: number) => Math.round(v * 1000) / 1000;

export const science = defineIcons('science', {
  atom: { tags: ['physics', 'nuclear'], draw: [ellipse(9.5, 3.75, 0), ellipse(9.5, 3.75, 60), ellipse(9.5, 3.75, 120), circle(12, 12, 1)] },
  binoculars: {
    tags: ['search', 'explore'],
    draw: [
      ...body(rect(2.5, 9, 8, 12.5, 3), rect(13.5, 9, 8, 12.5, 3)),
      rect(4.5, 3, 4, 6, 1.25), rect(15.5, 3, 4, 6, 1.25),
      line(10.5, 13, 13.5, 13),
    ],
  },
  dna: {
    tags: ['genetics', 'biology'],
    draw: [
      path('M7 2.5C7 7.5 17 7 17 12C17 17 7 16.5 7 21.5'),
      path('M17 2.5C17 7.5 7 7 7 12C7 17 17 16.5 17 21.5'),
      line(9.5, 4.25, 14.5, 4.25), line(9.5, 10.25, 14.5, 10.25), line(9.5, 13.75, 14.5, 13.75), line(9.5, 19.75, 14.5, 19.75),
    ],
  },
  'flask-conical': { tags: ['lab', 'chemistry'], draw: flask() },
  'flask-conical-ban': { tags: ['lab', 'chemistry'], draw: [...ban(), ...behind(flask(), ban(), 1.75, true)] },
  'flask-conical-off': { tags: ['lab', 'chemistry'], draw: off(flask()) },
  'flask-round': {
    tags: ['lab', 'chemistry'],
    draw: [...body(path('M10 2.5V8.82A6.5 6.5 0 1 0 14 8.82V2.5Z')), line(8.5, 2.5, 15.5, 2.5), line(5.5, 15, 18.5, 15)],
  },
  magnet: {
    tags: ['attract'],
    draw: [...body(path('M4 3.5H9V12A3 3 0 0 0 15 12V3.5H20V12A8 8 0 0 1 4 12Z')), line(4, 7.5, 9, 7.5), line(15, 7.5, 20, 7.5)],
  },
  microscope: {
    tags: ['lab', 'biology'],
    draw: [
      ...body(poly([[9.1, 2.24], [12.6, 10.74], [8.9, 12.26], [5.4, 3.76]], { closed: true, r: 1 })),
      line(11.6, 12.4, 12.3, 14.1),
      path('M12.5 7.25C16.5 8 18.5 11 18.5 14.75V21.5'),
      line(6.5, 17, 13.5, 17),
      line(4, 21.5, 20, 21.5),
    ],
  },
  planet: { tags: ['space', 'saturn'], draw: [...body(circle(12, 12, 6.5)), ...ring()] },
  telescope: {
    tags: ['astronomy', 'space'],
    draw: [
      ...body(poly([[17.85, 3.29], [19.75, 7.37], [6.15, 13.71], [4.25, 9.63]], { closed: true, r: 1 })),
      line(12.75, 10.75, 8.25, 21.5), line(12.75, 10.75, 17.25, 21.5),
    ],
  },
  'test-tube': { tags: ['lab', 'chemistry'], draw: testTube() },
  'test-tube-diagonal': { tags: ['lab', 'chemistry'], draw: turn(testTube(), 45) },
  'test-tubes': {
    tags: ['lab', 'chemistry'],
    draw: [...tube(7, 3, 17, 2.5), ...tube(17, 3, 17, 2.5), line(3.5, 3, 10.5, 3), line(13.5, 3, 20.5, 3), line(4.5, 12, 9.5, 12), line(14.5, 9.5, 19.5, 9.5)],
  },
});
