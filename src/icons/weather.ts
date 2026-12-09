import { body, circle, datan2, dcos, defineIcons, detail, dhypot, dot, dsin, edge, line, path, place, plate, poly, radial, type Prim } from '../core.ts';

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

const CLOUD = 'M7 19A4.5 4.5 0 0 1 6.3 10.05A6 6 0 0 1 17.75 9.05A5 5 0 0 1 17.5 19Z';
const MOON = 'M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5A6.75 6.75 0 0 0 20.5 14.5Z';
const cloudAt = (s: number, x: number, y: number) => place(body(path(CLOUD)), s, x, y);
const moonAt = (s: number, x: number, y: number) => place(body(path(MOON)), s, x, y);
const rainCloud = () => cloudAt(0.85, 11.75, 8.25);
const sideCloud = () => cloudAt(0.75, 13.75, 14.25);
const smallCloud = () => cloudAt(0.7, 13.5, 10.75);

const rays = (cx: number, cy: number, r1: number, r2: number, angles = [0, 45, 90, 135, 180, 225, 270, 315]) =>
  angles.map((a) => {
    const c = dcos((a * Math.PI) / 180), s = dsin((a * Math.PI) / 180);
    return line(cx + c * r1, cy + s * r1, cx + c * r2, cy + s * r2);
  });
const sunAt = (cx: number, cy: number, r: number, r1: number, r2: number) => [circle(cx, cy, r), ...rays(cx, cy, r1, r2)];
const halfSun = (cx: number, cy: number, r: number) => path(`M${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}`);

const bolt = (x: number, y: number) => [poly([[x + 1.5, y], [x - 1.5, y + 3], [x + 2, y + 3], [x - 1, y + 6]], { r: 0.5 })];

const rain = [line(8, 17, 8, 20), line(12, 18.25, 12, 21.5), line(16, 17, 16, 20)];
const heavyRain = [line(6.5, 17, 6.5, 20.5), line(10.17, 18, 10.17, 21.5), line(13.83, 17, 13.83, 20.5), line(17.5, 18, 17.5, 21.5)];
const windRain = [line(9, 17, 7, 21), line(13, 17, 11, 21), line(17, 17, 15, 21)];
const drizzle = [line(8, 17, 8, 18.5), line(12, 17, 12, 18.5), line(16, 17, 16, 18.5), line(10, 20, 10, 21.5), line(14, 20, 14, 21.5)];
const snow = [dot(8, 17.5), dot(12, 17.5), dot(16, 17.5), dot(10, 20.75), dot(14, 20.75)];
const sleet = [line(8, 17, 8, 21), dot(12, 17.5), dot(12, 21), line(16, 17, 16, 21)];
const hail = [circle(8, 18, 1), circle(16, 18, 1), circle(12, 20.75, 1)];
const fog = [line(4, 17.75, 20, 17.75), line(7, 21.25, 17, 21.25)];
const smallRain = [line(10.5, 18.25, 10.5, 21.5), line(14, 18.25, 14, 21.5), line(17.5, 18.25, 17.5, 21.5)];

const smallSun = () => sunAt(7.75, 7.5, 2.75, 4.5, 5.75);
const smallMoon = (s = 0.55, x = 7.5, y = 7.75) => place([path(MOON)], s, x, y);
const behindSide = (back: Prim[]) => [...sideCloud(), ...behind(back, sideCloud())];
const behindSmall = (back: Prim[], extra: Prim[]) => [...smallCloud(), ...behind(back, smallCloud()), ...extra];

const flake = (cx: number, cy: number, s: number, branches = true) => {
  const out: Prim[] = [];
  for (let k = 0; k < 6; k++) {
    const a = ((k * 60 - 90) * Math.PI) / 180, c = dcos(a), n = dsin(a);
    const P = (d: number, w: number): [number, number] => [cx + (c * d - n * w) * s, cy + (n * d + c * w) * s];
    if (k < 3) out.push(line(...P(9.5, 0), ...P(-9.5, 0)));
    if (branches) out.push(poly([P(9, -2.25), P(6.75, 0), P(9, 2.25)]));
  }
  return out;
};

const THERMO = (cx: number) => `M${cx - 3} 13.646V5.5A3 3 0 0 1 ${cx + 3} 5.5V13.646A4.5 4.5 0 1 1 ${cx - 3} 13.646Z`;
const thermo = (cx: number, level?: number) => [
  ...body(path(THERMO(cx))),
  circle(cx, 17, 1.5),
  ...(level === undefined ? [] : [line(cx, 15.5, cx, level)]),
];

const waveLines = (y1: number, y2: number) => [line(3, y1, 21, y1), line(6, y2, 18, y2)];
const arrowUp = (x: number, top: number, bottom: number) => [line(x, bottom, x, top), poly([[x - 3, top + 3], [x, top], [x + 3, top + 3]])];
const arrowDown = (x: number, top: number, bottom: number) => [line(x, top, x, bottom), poly([[x - 3, bottom - 3], [x, bottom], [x + 3, bottom - 3]])];

const DROP = 'M12 2.5L17.63 11.03A6.75 6.75 0 1 1 6.37 11.03Z';
const UMBRELLA = 'M2.5 11.5A9.5 9.5 0 0 1 21.5 11.5A4 4 0 0 0 15.17 11.5A4 4 0 0 0 8.83 11.5A4 4 0 0 0 2.5 11.5Z';

export const weather = defineIcons('weather', {
  cloud: { draw: body(path(CLOUD)) },
  'cloud-drizzle': { draw: [...rainCloud(), ...drizzle] },
  'cloud-fog': { tags: ['mist'], draw: [...rainCloud(), ...fog] },
  'cloud-hail': { draw: [...rainCloud(), ...hail] },
  'cloud-lightning': { tags: ['storm', 'thunder'], draw: [...rainCloud(), ...bolt(11.75, 16)] },
  'cloud-lightning-rain': { tags: ['storm', 'thunder'], draw: [...rainCloud(), ...bolt(11.75, 16), line(6.5, 17, 6.5, 20.5), line(17.5, 17, 17.5, 20.5)] },
  'cloud-moon': { tags: ['night', 'cloudy'], draw: behindSide(smallMoon(0.65, 7.75, 8)) },
  'cloud-moon-lightning': { tags: ['night', 'storm'], draw: behindSmall(smallMoon(), bolt(14, 17.25)) },
  'cloud-moon-rain': { tags: ['night'], draw: behindSmall(smallMoon(), smallRain) },
  'cloud-rain': { tags: ['weather'], draw: [...rainCloud(), ...rain] },
  'cloud-rain-heavy': { tags: ['downpour'], draw: [...rainCloud(), ...heavyRain] },
  'cloud-rain-wind': { tags: ['storm'], draw: [...rainCloud(), ...windRain] },
  'cloud-rainbow': {
    draw: [
      ...cloudAt(0.6, 15.75, 16.25),
      ...behind([halfSun(10, 15.5, 7.5), halfSun(10, 15.5, 4.25)], cloudAt(0.6, 15.75, 16.25)),
    ],
  },
  'cloud-sleet': { draw: [...rainCloud(), ...sleet] },
  'cloud-snow': { tags: ['winter'], draw: [...rainCloud(), ...snow] },
  'cloud-sun': { tags: ['partly cloudy'], draw: behindSide(sunAt(8.75, 8.75, 3.5, 5.5, 7)) },
  'cloud-sun-lightning': { tags: ['storm'], draw: behindSmall(smallSun(), bolt(14, 17.25)) },
  'cloud-sun-rain': { tags: ['showers'], draw: behindSmall(smallSun(), smallRain) },
  clouds: {
    tags: ['overcast'],
    draw: [...cloudAt(0.8, 10.75, 13.5), ...behind(cloudAt(0.6, 15.25, 8.75), cloudAt(0.8, 10.75, 13.5))],
  },
  'droplet-degree': { tags: ['dew point'], draw: [...place(body(path(DROP)), 0.85, 10.5, 12.75), circle(18.75, 5.25, 1.75)] },
  haze: { tags: ['mist', 'smog'], draw: [circle(12, 9.5, 3.25), ...rays(12, 9.5, 5.25, 6.75, [180, 225, 270, 315, 0]), ...waveLines(16.25, 19.75)] },
  humidity: { draw: [...body(path(DROP)), dot(9.75, 13.5), dot(14.25, 18), line(14.5, 13.25, 9.5, 18.25)] },
  moon: { tags: ['dark', 'theme'], draw: body(path('M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5A6.75 6.75 0 0 0 20.5 14.5Z')) },
  'moon-haze': { tags: ['night', 'mist'], draw: [...place(body(path(MOON)), 0.6, 12, 8.5), ...waveLines(16.25, 19.75)] },
  'moon-star': { tags: ['night'], draw: [...moonAt(0.85, 10.5, 13), ...body(poly(radial(17.5, 6.75, [4, 1.8], 5), { closed: true, r: 0.4 }))] },
  'moon-z': { tags: ['sleep', 'night'], draw: [...moonAt(0.85, 10.5, 13), poly([[15.5, 3.5], [20, 3.5], [15.5, 8.5], [20, 8.5]], { r: 0.5 })] },
  parasol: {
    tags: ['beach', 'shade'],
    draw: [
      ...body(path('M2.98 7.26A8 8 0 0 1 18.02 12.74Z')),
      line(10.5, 10, 13.24, 2.48),
      line(10.5, 10, 6.5, 21),
      line(3, 21, 21, 21),
    ],
  },
  rainbow: { draw: [halfSun(12, 17, 9.5), halfSun(12, 17, 6), halfSun(12, 17, 2.5)] },
  snowflake: { tags: ['winter', 'cold'], draw: flake(12, 12, 1) },
  sun: {
    tags: ['light', 'theme'],
    draw: [
      ...body(circle(12, 12, 4)),
      line(12, 2.5, 12, 4.5), line(12, 19.5, 12, 21.5), line(2.5, 12, 4.5, 12), line(19.5, 12, 21.5, 12),
      line(5.28, 5.28, 6.7, 6.7), line(18.72, 5.28, 17.3, 6.7), line(5.28, 18.72, 6.7, 17.3), line(18.72, 18.72, 17.3, 17.3),
    ],
  },
  'sun-dim': { tags: ['brightness'], draw: [...body(circle(12, 12, 4)), ...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => dot(12 + 7.75 * dcos((a * Math.PI) / 180), 12 + 7.75 * dsin((a * Math.PI) / 180)))] },
  'sun-horizon': {
    draw: [halfSun(12, 16, 4.5), ...rays(12, 16, 6.75, 8.5, [225, 270, 315]), line(2.5, 16, 21.5, 16), line(7, 20, 17, 20)],
  },
  'sun-medium': { tags: ['brightness'], draw: [...body(circle(12, 12, 4)), ...rays(12, 12, 7.5, 8.5)] },
  'sun-moon': {
    tags: ['theme', 'day night'],
    draw: [...moonAt(0.6, 15, 15), ...behind(sunAt(8, 8, 3, 4.75, 6.25), moonAt(0.6, 15, 15))],
  },
  'sun-rain': { tags: ['showers'], draw: [...body(circle(12, 8.25, 3.25)), ...rays(12, 8.25, 5.25, 6.75, [0, 45, 135, 180, 225, 270, 315]), ...rain] },
  sunrise: { tags: ['morning', 'dawn'], draw: [halfSun(12, 18, 4.5), ...rays(12, 18, 6.5, 8.25, [225, 315]), line(2.5, 18, 21.5, 18), ...arrowUp(12, 2.5, 11)] },
  'sunrise-2': { tags: ['morning', 'dawn'], draw: [halfSun(9, 17, 4), ...rays(9, 17, 6, 7.75, [225, 270, 315]), line(2.5, 17, 21.5, 17), ...arrowUp(18.5, 4, 13.5)] },
  sunset: { tags: ['evening', 'dusk'], draw: [halfSun(12, 18, 4.5), ...rays(12, 18, 6.5, 8.25, [225, 315]), line(2.5, 18, 21.5, 18), ...arrowDown(12, 2.5, 11)] },
  'sunset-2': { tags: ['evening', 'dusk'], draw: [halfSun(9, 17, 4), ...rays(9, 17, 6, 7.75, [225, 270, 315]), line(2.5, 17, 21.5, 17), ...arrowDown(18.5, 4, 13.5)] },
  'temperature-empty': { tags: ['thermometer', 'cold'], draw: thermo(12) },
  'temperature-full': { tags: ['thermometer', 'hot'], draw: thermo(12, 6.5) },
  'temperature-half': { tags: ['thermometer'], draw: thermo(12, 9.5) },
  'temperature-high': { tags: ['thermometer', 'hot'], draw: [...thermo(9, 6.5), ...arrowUp(18.5, 3.5, 12)] },
  'temperature-quarter': { tags: ['thermometer'], draw: thermo(12, 12) },
  'thermometer-snowflake': { tags: ['cold', 'freezing'], draw: [...thermo(8, 9.5), ...behind(flake(17.5, 7.5, 0.5, false), thermo(8), 2)] },
  'thermometer-sun': { tags: ['hot', 'heat'], draw: [...thermo(8, 9.5), ...behind(sunAt(17.25, 7.25, 2.25, 3.75, 5), thermo(8), 2)] },
  umbrella: { tags: ['rain'], draw: [...body(path(UMBRELLA)), path('M12 9.95V19A2 2 0 0 1 8 19')] },
  'umbrella-off': { draw: off([...body(path(UMBRELLA)), path('M12 9.95V19A2 2 0 0 1 8 19')]) },
  wind: { tags: ['air', 'breeze'], draw: [path('M2.5 8.5H14.5A2.5 2.5 0 1 0 12 6'), line(2.5, 12, 19.5, 12), path('M2.5 15.5H17.5A2.5 2.5 0 1 1 15 18')] },
});
