import { body, circle, datan2, dcos, defineIcons, detail, dhypot, dot, dsin, edge, line, path, place, plate, poly, rect, type Prim } from '../core.ts';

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

const DROP = 'M12 2.5L17.63 11.03A6.75 6.75 0 1 1 6.37 11.03Z';
const HEART = 'M12 20.5C12 20.5 3 15.25 3 9A4.75 4.75 0 0 1 12 6.6A4.75 4.75 0 0 1 21 9C21 15.25 12 20.5 12 20.5Z';
const FLAME = 'M12 21.5A7 7 0 0 1 5 14.5C5 10.5 8 8.5 9 5C11 6.5 11.5 8.5 11 10.5C13 9.5 14 7 13.5 2.5C17 5 19 9.5 19 14.5A7 7 0 0 1 12 21.5Z';

/** A leaf between two points: two arcs that bulge `b` to each side. */
const lens = (x1: number, y1: number, x2: number, y2: number, b = 2) => {
  const c = dhypot(x2 - x1, y2 - y1), r = (c * c) / 4 / (2 * b) + b / 2;
  return path(`M${x1} ${y1}A${f(r)} ${f(r)} 0 0 1 ${x2} ${y2}A${f(r)} ${f(r)} 0 0 1 ${x1} ${y1}Z`);
};

/** The outline of `n` overlapping circles of radius `r` set `d` from the centre. */
const scallop = (cx: number, cy: number, d: number, r: number, n: number, rot = 0) => {
  const C = (k: number): Pt => { const a = ((rot + (k * 360) / n - 90) * Math.PI) / 180; return [cx + d * dcos(a), cy + d * dsin(a)]; };
  const I = (k: number): Pt => {
    const [x1, y1] = C(k), [x2, y2] = C(k + 1), mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const h = Math.sqrt(r * r - (dhypot(x2 - x1, y2 - y1) / 2) ** 2), l = dhypot(mx - cx, my - cy);
    return [mx + ((mx - cx) / l) * h, my + ((my - cy) / l) * h];
  };
  let d0 = `M${f(I(n - 1)[0])} ${f(I(n - 1)[1])}`;
  for (let k = 0; k < n; k++) {
    const [px, py] = I(k - 1 < 0 ? n - 1 : k - 1), [qx, qy] = I(k), [ox, oy] = C(k);
    let da = datan2(qy - oy, qx - ox) - datan2(py - oy, px - ox);
    if (da < 0) da += 2 * Math.PI;
    d0 += `A${r} ${r} 0 ${da > Math.PI ? 1 : 0} 1 ${f(qx)} ${f(qy)}`;
  }
  return path(d0 + 'Z');
};

const leafAt = (cx: number, cy: number, s: number, gap: number, deg: number) =>
  body(...turn(place([path(HEART)], s, cx, cy - gap - (20.5 - 12) * s), deg, cx, cy));

const wave = (y: number, r: number, x0 = 2.5, x1 = 21.5, n = 4) => {
  const w = (x1 - x0) / n;
  let d = `M${x0} ${y}`;
  for (let k = 1; k <= n; k++) d += `A${r} ${r} 0 0 ${k % 2} ${f(x0 + w * k)} ${y}`;
  return path(d);
};

const pineShape = () => body(poly([[12, 2.5, 1], [17.5, 9.5, 1], [15, 9.5, 0.5], [20, 16, 1], [4, 16, 1], [9, 9.5, 0.5], [6.5, 9.5, 1]], { closed: true }));
const pine = () => [...pineShape(), line(12, 16, 12, 21.5)];

const sproutLeaves = (y: number) => [lens(12, y + 2.5, 5.5, y - 2.5), lens(12, y, 18.5, y - 5)];

const VANE = 'M12 18.5C8.5 17.5 7 14 7 10.5C7 6.5 9.5 3.5 12 2C14.5 3.5 17 6.5 17 10.5C17 14 15.5 17.5 12 18.5Z';

const recycleArrows = () => {
  const out: Prim[] = [];
  const P = (deg: number, r = 7.5): Pt => [12 + r * dcos((deg * Math.PI) / 180), 12 + r * dsin((deg * Math.PI) / 180)];
  for (const a0 of [-80, 40, 160]) {
    const [sx, sy] = P(a0), [ex, ey] = P(a0 + 92);
    out.push(path(`M${f(sx)} ${f(sy)}A7.5 7.5 0 0 1 ${f(ex)} ${f(ey)}`));
    const a = ((a0 + 92) * Math.PI) / 180, tx = -dsin(a), ty = dcos(a), nx = dcos(a), ny = dsin(a);
    out.push(poly([[ex - tx * 2.6 + nx * 2.6, ey - ty * 2.6 + ny * 2.6], [ex, ey], [ex - tx * 2.6 - nx * 2.6, ey - ty * 2.6 - ny * 2.6]].map(([x, y]) => [f2(x), f2(y)] as Pt)));
  }
  return out;
};

const wreathSide = (dir: 1 | -1) => {
  const P = (deg: number, r: number): Pt => { const a = ((90 + dir * (deg - 90)) * Math.PI) / 180; return [12 + r * dcos(a), 11 + r * dsin(a)]; };
  const [sx, sy] = P(100, 7.5), [ex, ey] = P(198, 7.5);
  const out: Prim[] = [path(`M${f(sx)} ${f(sy)}A7.5 7.5 0 0 ${dir === 1 ? 1 : 0} ${f(ex)} ${f(ey)}`)];
  for (const [t, u, r] of [[128, 150, 10.75], [163, 185, 10.75], [198, 232, 8.25]]) {
    const [bx, by] = P(t, 7.5), [tx, ty] = P(u, r);
    out.push(lens(f2(bx), f2(by), f2(tx), f2(ty), 1.4));
  }
  return out;
};
const f2 = (v: number) => Math.round(v * 1000) / 1000;

export const nature = defineIcons('nature', {
  clover: {
    tags: ['luck', 'four leaf'],
    draw: [...[45, 135, 225, 315].flatMap((d) => leafAt(12, 10.5, 0.38, 1.75, d)), path('M12 13C12 16.5 13 19 15 21.5')],
  },
  droplet: { tags: ['water', 'liquid'], draw: body(path(DROP)) },
  'droplet-half': { tags: ['water', 'level'], draw: [...body(path(DROP)), line(5.25, 14.75, 18.75, 14.75)] },
  'droplet-off': { tags: ['water'], draw: off(body(path(DROP))) },
  droplets: { tags: ['water', 'liquid'], draw: [...place(body(path(DROP)), 0.75, 9.5, 13.5), ...place(body(path(DROP)), 0.45, 18, 6.75)] },
  feather: {
    tags: ['light', 'quill'],
    // Notches in the vane and a quill through it set it apart from `leaf`.
    draw: turn(
      [
        ...body(
          path(
            'M12 18.5C9.25 17.75 7.25 15.25 7.05 12L9.25 11L7.25 9.25C7.75 6 9.75 3.5 12 2C14.5 3.5 17 6.5 17 10.5C17 11.25 16.9 12 16.75 12.75L14.75 13.5L16.1 15.25C15.25 16.9 13.9 18 12 18.5Z',
          ),
        ),
        line(12, 22, 12, 6),
      ],
      45,
    ),
  },
  'feather-2': {
    tags: ['light', 'quill'],
    draw: turn([...body(path(VANE)), line(12, 22, 12, 6), line(12, 14.5, 8.75, 12), line(12, 10.5, 15.25, 8)], 45),
  },
  flower: { tags: ['bloom', 'plant'], draw: [...body(scallop(12, 12, 5.25, 3.75, 5)), circle(12, 12, 2.25)] },
  leaf: { tags: ['plant', 'eco'], draw: [...body(path('M4.5 19.5C4.5 10 9 4.5 19.5 4.5C19.5 15 14 19.5 4.5 19.5Z')), line(2.5, 21.5, 13, 11)] },
  lotus: {
    tags: ['yoga', 'calm'],
    draw: [
      ...body(path('M12 19.5C8.75 17 8.25 10.5 12 5.5C15.75 10.5 15.25 17 12 19.5Z')),
      ...behind([path('M12 19.5C7 19.5 3.5 15.5 2.5 10.5C7 10.75 10.5 14 12 19.5Z'), path('M12 19.5C17 19.5 20.5 15.5 21.5 10.5C17 10.75 13.5 14 12 19.5Z')], body(path('M12 19.5C8.75 17 8.25 10.5 12 5.5C15.75 10.5 15.25 17 12 19.5Z')), 2),
    ],
  },
  'mountain-snow': {
    tags: ['peak', 'alps'],
    draw: [
      ...body(poly([[2, 20, 1], [10, 4.5, 1.5], [14.5, 13.5, 0.5], [16.75, 10.5, 1], [22, 20, 1]], { closed: true })),
      poly([[7.16, 10], [8.6, 11.75, 0.5], [10, 10.25, 0.5], [11.4, 11.75, 0.5], [12.75, 10]]),
    ],
  },
  mushroom: {
    tags: ['fungus'],
    draw: [...body(path('M2.5 12.5A9.5 9.5 0 0 1 21.5 12.5Z')), poly([[9.25, 12.5], [9, 21, 1.5], [15, 21, 1.5], [14.75, 12.5]]), dot(7.5, 9.75), dot(12, 6.5), dot(16.5, 9.75)],
  },
  'plant-pot': {
    tags: ['houseplant'],
    draw: [...body(poly([[4.5, 13.5], [19.5, 13.5], [18, 21.5], [6, 21.5]], { closed: true, r: 1.5 })), line(12, 13.5, 12, 7), lens(12, 9.5, 6, 5.5, 1.75), lens(12, 7.5, 18, 3.5, 1.75)],
  },
  recycle: { tags: ['eco', 'reuse'], draw: recycleArrows() },
  shamrock: {
    tags: ['luck', 'irish'],
    draw: [...[0, 120, 240].flatMap((d) => leafAt(12, 11, 0.44, 1.5, d)), path('M12 13.5C12 16.5 12.75 19 14.5 21.5')],
  },
  solar: {
    tags: ['energy', 'sun'],
    draw: [
      ...body(poly([[6, 12.5], [18, 12.5], [21, 21], [3, 21]], { closed: true, r: 1 })),
      line(10, 12.5, 9, 21), line(14, 12.5, 15, 21), line(4.6, 16.75, 19.4, 16.75),
      ...behind([circle(17, 6.75, 2.25), ...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const c = dcos((a * Math.PI) / 180), s = dsin((a * Math.PI) / 180); return line(17 + c * 3.75, 6.75 + s * 3.75, 17 + c * 5, 6.75 + s * 5); })], body(poly([[6, 12.5], [18, 12.5], [21, 21], [3, 21]], { closed: true, r: 1 })), 2),
    ],
  },
  'solar-panel': {
    tags: ['energy'],
    draw: [...body(rect(2.5, 3.5, 19, 12, 2)), line(8.83, 3.5, 8.83, 15.5), line(15.17, 3.5, 15.17, 15.5), line(2.5, 9.5, 21.5, 9.5), line(12, 15.5, 12, 20.5), line(8, 20.5, 16, 20.5)],
  },
  sprout: { tags: ['plant', 'grow'], draw: [line(12, 21.5, 12, 9.5), ...sproutLeaves(11.5), line(7, 21.5, 17, 21.5)] },
  'tree-deciduous': { tags: ['tree', 'park'], draw: [...body(scallop(12, 9.25, 3.25, 4, 6)), line(12, 13, 12, 21.5), line(12, 16.5, 14.5, 14)] },
  'tree-palm': {
    tags: ['beach', 'tropical'],
    draw: [path('M10 21.5C11 17.5 12 13.5 12 9.5'), path('M12 9.5C10 6 6 5 3 6.5'), path('M12 9.5C14 6 18 5 21 6.5'), path('M12 9.5C9 9 5.5 10.5 4 13.5'), path('M12 9.5C15 9 18.5 10.5 20 13.5')],
  },
  'tree-pine': { tags: ['forest', 'christmas'], draw: pine() },
  'tree-pine-flame': {
    tags: ['wildfire', 'forest'],
    draw: [...place(body(path(FLAME)), 0.5, 17.25, 16), ...behind(place(pine(), 0.9, 9.75, 12), place(body(path(FLAME)), 0.5, 17.25, 16), 2, true)],
  },
  tulip: {
    tags: ['flower', 'spring'],
    draw: [...body(path('M6.5 4L9.25 7L12 3.5L14.75 7L17.5 4V9.5A5.5 5.5 0 0 1 6.5 9.5Z')), line(12, 15, 12, 21.5), lens(12, 20.5, 18, 15.5, 1.5)],
  },
  volcano: {
    tags: ['eruption', 'mountain'],
    draw: [...body(poly([[2.5, 21, 1], [8.5, 10.5, 1], [10, 12, 0.5], [14, 12, 0.5], [15.5, 10.5, 1], [21.5, 21, 1]], { closed: true })), line(12, 8.5, 12, 4.5), line(8.75, 8, 6.75, 4.75), line(15.25, 8, 17.25, 4.75)],
  },
  waves: { tags: ['water', 'sea'], draw: [wave(6.5, 3.5), wave(12, 3.5), wave(17.5, 3.5)] },
  'waves-2': { tags: ['water', 'sea'], draw: [wave(8.75, 2.75), wave(15.25, 2.75)] },
  'wind-turbine': {
    tags: ['energy', 'renewable'],
    draw: [
      circle(12, 9, 1.5),
      ...[-90, 30, 150].map((a) => { const c = dcos((a * Math.PI) / 180), s = dsin((a * Math.PI) / 180); return lens(f2(12 + c * 2.75), f2(9 + s * 2.75), f2(12 + c * 8.5), f2(9 + s * 8.5), 1.25); }),
      line(12, 11.25, 12, 21.5), line(8, 21.5, 16, 21.5),
    ],
  },
  wreath: { tags: ['laurel', 'award'], draw: [...wreathSide(1), ...wreathSide(-1)] },
});
