import { body, circle, datan2, dcos, defineIcons, dhypot, dot, dsin, line, path, place, plate, poly, rect, type Point, type Prim } from '../core.ts';

type Pt = [number, number];
type Run = { pts: Pt[]; closed: boolean };
type Hole = { x: number; y: number; r: number; x2?: number; y2?: number };

const TOKEN = /([MLHVCQAZ])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/gi;
const f3 = (v: number) => String(Math.round(v * 1000) / 1000);

function arcOf(x0: number, y0: number, rx: number, ry: number, fa: number, fs: number, x2: number, y2: number) {
  const hx = (x0 - x2) / 2;
  const hy = (y0 - y2) / 2;
  const lam = (hx * hx) / (rx * rx) + (hy * hy) / (ry * ry);
  if (lam > 1) {
    rx *= Math.sqrt(lam);
    ry *= Math.sqrt(lam);
  }
  const num = rx * rx * ry * ry - rx * rx * hy * hy - ry * ry * hx * hx;
  const den = rx * rx * hy * hy + ry * ry * hx * hx;
  const co = Math.sqrt(Math.max(0, num / den)) * (fa === fs ? -1 : 1);
  const cxp = (co * rx * hy) / ry;
  const cyp = (-co * ry * hx) / rx;
  const t1 = datan2((hy - cyp) / ry, (hx - cxp) / rx);
  let dt = datan2((-hy - cyp) / ry, (-hx - cxp) / rx) - t1;
  if (!fs && dt > 0) dt -= 2 * Math.PI;
  if (fs && dt < 0) dt += 2 * Math.PI;
  return { cx: cxp + (x0 + x2) / 2, cy: cyp + (y0 + y2) / 2, rx, ry, t1, dt };
}

function sample(d: string): Run[] {
  const t = [...d.matchAll(TOKEN)].map((m): string | number => m[1] ?? Number(m[2]));
  const out: Run[] = [];
  let cur: Pt[] = [];
  let cmd = '';
  let i = 0;
  let x = 0;
  let y = 0;
  const n = () => t[i++] as number;
  const seg = (f: (s: number) => Pt, len: number) => {
    const k = Math.max(1, Math.ceil(len / 0.2));
    for (let j = 1; j <= k; j++) cur.push(f(j / k));
    [x, y] = cur[cur.length - 1];
  };
  const lineTo = (x1: number, y1: number) => {
    const x0 = x;
    const y0 = y;
    seg((s) => [x0 + (x1 - x0) * s, y0 + (y1 - y0) * s], dhypot(x1 - x0, y1 - y0));
  };
  while (i < t.length) {
    if (typeof t[i] === 'string') cmd = (t[i++] as string).toUpperCase();
    if (cmd === 'M') {
      if (cur.length > 1) out.push({ pts: cur, closed: false });
      x = n();
      y = n();
      cur = [[x, y]];
      cmd = 'L';
    } else if (cmd === 'L') lineTo(n(), n());
    else if (cmd === 'H') lineTo(n(), y);
    else if (cmd === 'V') lineTo(x, n());
    else if (cmd === 'C') {
      const [x0, y0, a, b, c, e, g, h] = [x, y, n(), n(), n(), n(), n(), n()];
      seg((s) => {
        const u = 1 - s;
        return [u * u * u * x0 + 3 * u * u * s * a + 3 * u * s * s * c + s * s * s * g, u * u * u * y0 + 3 * u * u * s * b + 3 * u * s * s * e + s * s * s * h];
      }, dhypot(a - x0, b - y0) + dhypot(c - a, e - b) + dhypot(g - c, h - e));
    } else if (cmd === 'Q') {
      const [x0, y0, a, b, g, h] = [x, y, n(), n(), n(), n()];
      seg((s) => {
        const u = 1 - s;
        return [u * u * x0 + 2 * u * s * a + s * s * g, u * u * y0 + 2 * u * s * b + s * s * h];
      }, dhypot(a - x0, b - y0) + dhypot(g - a, h - b));
    } else if (cmd === 'A') {
      const rx = n();
      const ry = n();
      n();
      const fa = n();
      const fs = n();
      const a = arcOf(x, y, rx, ry, fa, fs, n(), n());
      seg((s) => [a.cx + a.rx * dcos(a.t1 + a.dt * s), a.cy + a.ry * dsin(a.t1 + a.dt * s)], Math.abs(a.dt) * Math.max(a.rx, a.ry));
    } else if (cmd === 'Z') {
      const [sx, sy] = cur[0];
      lineTo(sx, sy);
      cur.pop();
      out.push({ pts: cur, closed: true });
      cur = [];
      x = sx;
      y = sy;
      cmd = '';
    } else i++;
  }
  if (cur.length > 1) out.push({ pts: cur, closed: false });
  return out;
}

function rrect(x: number, y: number, w: number, h: number, r: number): string {
  if (r <= 0) return `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
  const a = `A${r} ${r} 0 0 1`;
  return `M${x + r} ${y}H${x + w - r}${a} ${x + w} ${y + r}V${y + h - r}${a} ${x + w - r} ${y + h}H${x + r}${a} ${x} ${y + h - r}V${y + r}${a} ${x + r} ${y}Z`;
}

function shapes(p: Prim): [string, string] {
  switch (p.kind) {
    case 'rect':
      return [rrect(p.x, p.y, p.w, p.h, p.r), rrect(p.x, p.y, p.w, p.h, 0)];
    case 'circle': {
      const c = `M${p.cx - p.r} ${p.cy}A${p.r} ${p.r} 0 1 0 ${p.cx + p.r} ${p.cy}A${p.r} ${p.r} 0 1 0 ${p.cx - p.r} ${p.cy}Z`;
      return [c, c];
    }
    case 'line': {
      const l = `M${p.x1} ${p.y1}L${p.x2} ${p.y2}`;
      return [l, l];
    }
    case 'path':
      return [p.d, p.sharp];
  }
}

function inHole([px, py]: Pt, h: Hole): boolean {
  if (h.x2 === undefined || h.y2 === undefined) return dhypot(px - h.x, py - h.y) < h.r;
  const dx = h.x2 - h.x;
  const dy = h.y2 - h.y;
  const s = Math.max(0, Math.min(1, ((px - h.x) * dx + (py - h.y) * dy) / (dx * dx + dy * dy)));
  return dhypot(px - h.x - dx * s, py - h.y - dy * s) < h.r;
}

function simplify(pts: Pt[], eps = 0.03): Pt[] {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const len = dhypot(b[0] - a[0], b[1] - a[1]) || 1;
  let far = 0;
  let at = 0;
  for (let k = 1; k < pts.length - 1; k++) {
    const p = pts[k];
    const dist = Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / len;
    if (dist > far) {
      far = dist;
      at = k;
    }
  }
  if (far <= eps) return [a, b];
  return [...simplify(pts.slice(0, at + 1), eps).slice(0, -1), ...simplify(pts.slice(at), eps)];
}

const toD = (pts: Pt[], closed: boolean) =>
  pts.map((p, k) => `${k ? 'L' : 'M'}${f3(p[0])} ${f3(p[1])}`).join('') + (closed ? 'Z' : '');

function cutD(d: string, gone: (p: Pt) => boolean): string | null {
  let touched = false;
  let out = '';
  for (const run of sample(d)) {
    const keep = run.pts.map((p) => !gone(p));
    if (keep.every(Boolean)) {
      out += toD(run.closed ? run.pts : simplify(run.pts), run.closed);
      continue;
    }
    touched = true;
    const pieces: Pt[][] = [];
    let cur: Pt[] = [];
    run.pts.forEach((p, k) => {
      if (keep[k]) cur.push(p);
      else {
        if (cur.length) pieces.push(cur);
        cur = [];
      }
    });
    if (cur.length) pieces.push(cur);
    if (run.closed && keep[0] && keep[keep.length - 1] && pieces.length > 1) pieces[0] = [...(pieces.pop() as Pt[]), ...pieces[0]];
    for (const pc of pieces) if (pc.length > 2 && pc.reduce((l, p, k) => (k ? l + dhypot(p[0] - pc[k - 1][0], p[1] - pc[k - 1][1]) : 0), 0) > 1) out += toD(simplify(pc), false);
  }
  return touched ? out : null;
}

function cutBy(prims: Prim[], gone: (p: Pt) => boolean): Prim[] {
  const out: Prim[] = [];
  for (const p of prims) {
    if (p.role === 'plate') {
      out.push(p);
      continue;
    }
    if (p.kind === 'circle' && p.r < 1) {
      if (!gone([p.cx, p.cy])) out.push(p);
      continue;
    }
    const [d, s] = shapes(p);
    const cd = cutD(d, gone);
    if (cd === null) {
      out.push(p);
      continue;
    }
    // A cut body keeps its uncut shape as the plate; its cut outline becomes edge lines.
    const solid = p.role === 'body' && (p.kind === 'rect' || p.kind === 'circle' || (p.kind === 'path' && p.closed));
    if (solid) out.push(...plate(p));
    if (cd) out.push(path(cd, { sharp: cutD(s, gone) || cd, role: solid || p.role === 'edge' ? 'edge' : 'detail' }));
  }
  return out;
}

const cut = (prims: Prim[], holes: Hole[]): Prim[] => cutBy(prims, (p) => holes.some((h) => inHole(p, h)));

function clear(details: Prim[], bodies: Prim[]): Prim[] {
  const ring = bodies.flatMap((b) => sample(shapes(b)[0]).flatMap((r) => r.pts));
  return cutBy(details, (p) => ring.some((q) => dhypot(p[0] - q[0], p[1] - q[1]) < 1.75));
}

const off = (prims: Prim[]): Prim[] => [...cut(prims, [{ x: 3, y: 3, x2: 21, y2: 21, r: 2.75 }]), line(3, 3, 21, 21)];
const badge = (prims: Prim[], mark: Prim[]): Prim[] => [...cut(prims, [{ x: 18, y: 18, r: 5.75 }]), ...mark];

const PIN = 'M12 21.5C12 21.5 19 15.5 19 10A7 7 0 0 0 5 10C5 15.5 12 21.5 12 21.5Z';
const HEART = 'M12 20.5C12 20.5 3 15.25 3 9A4.75 4.75 0 0 1 12 6.6A4.75 4.75 0 0 1 21 9C21 15.25 12 20.5 12 20.5Z';
const stuck = (bodies: Prim[], ...details: Prim[]): Prim[] => [...bodies, ...clear(details, bodies)];
const pin = (): Prim[] => [...body(path(PIN)), circle(12, 10, 2.5)];

const PLUS = [line(15.25, 18, 20.75, 18), line(18, 15.25, 18, 20.75)];
const MINUS = [line(15.25, 18, 20.75, 18)];
const CROSS = [line(16, 16, 20, 20), line(20, 16, 16, 20)];
const CHECK = [poly([[15.5, 18], [17.25, 19.75], [20.5, 16.25]])];
const LOVE = place([path(HEART)], 0.33, 18, 18.1);
const SEARCH = [circle(17, 17, 2.5), line(18.9, 18.9, 20.75, 20.75)];

const flag = (): Prim[] => [...body(poly([[5, 4], [19.5, 4], [16, 9], [19.5, 14], [5, 14]], { closed: true, r: 1 })), line(5, 3, 5, 21.5)];
const compass = (): Prim[] => [
  ...body(circle(12, 12, 9.5)),
  poly([[15.75, 8.25], [13.6, 13.6], [8.25, 15.75], [10.4, 10.4]], { closed: true, r: 0.75 }),
];
const locate = (): Prim[] => [circle(12, 12, 7), line(12, 2, 12, 5), line(12, 19, 12, 22), line(2, 12, 5, 12), line(19, 12, 22, 12)];
const crosshair = (): Prim[] => [
  ...body(circle(12, 12, 9.5)),
  line(12, 2.5, 12, 7), line(12, 17, 12, 21.5), line(2.5, 12, 7, 12), line(17, 12, 21.5, 12),
];
const ROUTE_S = 'M8 18.5H15.25A3.25 3.25 0 0 0 15.25 12H8.75A3.25 3.25 0 0 1 8.75 5.5H16';
const route = (): Prim[] => stuck(body(circle(5.5, 18.5, 2.5), circle(18.5, 5.5, 2.5)), path(ROUTE_S));
const house: Point[] = [[3.5, 10, 1], [12, 3, 1], [20.5, 10, 1], [20.5, 21, 2.5], [3.5, 21, 2.5]];
const door = (x: number, w: number, top: number, bottom = 21.5): Prim => poly([[x, bottom], [x, top, 1], [x + w, top, 1], [x + w, bottom]]);
const arch = (x: number, w: number, top: number): Prim =>
  path(`M${x} 21.5V${top + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${top + w / 2}V21.5`);

export const maps = defineIcons('maps', {
  anchor: {
    tags: ['harbor', 'port', 'marine'],
    draw: [
      ...stuck(body(circle(12, 5, 2.25)), line(12, 7.25, 12, 21)),
      line(8, 10.5, 16, 10.5),
      path('M4.5 13.5A7.5 7.5 0 0 0 19.5 13.5'),
      line(2.5, 13.5, 6.5, 13.5),
      line(17.5, 13.5, 21.5, 13.5),
    ],
  },
  'anchor-2': {
    tags: ['harbor', 'port', 'marine'],
    draw: [
      ...stuck(body(circle(12, 4.75, 2.25)), line(12, 7, 12, 21)),
      line(7, 9.5, 17, 9.5),
      path('M4.25 15C5.25 18.75 8.5 21 12 21C15.5 21 18.75 18.75 19.75 15'),
      poly([[2.5, 16.5], [4, 13.5], [6.75, 15.25]]),
      poly([[21.5, 16.5], [20, 13.5], [17.25, 15.25]]),
    ],
  },
  barn: {
    tags: ['farm'],
    draw: [
      ...body(poly([[3, 21.5, 2], [3, 10, 0.5], [6.5, 5.5, 1], [12, 2.5, 1], [17.5, 5.5, 1], [21, 10, 0.5], [21, 21.5, 2]], { closed: true })),
      door(8.5, 7, 13.5),
      line(8.5, 13.5, 15.5, 21.5),
      line(15.5, 13.5, 8.5, 21.5),
    ],
  },
  bridge: {
    draw: [
      line(2.5, 8.5, 21.5, 8.5),
      line(4.5, 8.5, 4.5, 21.5),
      line(19.5, 8.5, 19.5, 21.5),
      path('M4.5 19.5A7.5 7.5 0 0 1 19.5 19.5'),
      line(8.5, 8.5, 8.5, 13),
      line(12, 8.5, 12, 11.75),
      line(15.5, 8.5, 15.5, 13),
    ],
  },
  building: {
    tags: ['company', 'organization'],
    draw: [
      ...body(rect(5, 2.5, 14, 19, 2.5)),
      dot(9, 7), dot(15, 7), dot(9, 11), dot(15, 11), dot(9, 15), dot(15, 15),
      poly([[10, 21.5], [10, 18, 0.75], [14, 18, 0.75], [14, 21.5]]),
    ],
  },
  'building-complex': {
    tags: ['campus', 'office'],
    draw: [
      ...stuck(body(rect(2.5, 11, 19, 10.5, 2)), poly([[8, 11], [8, 3.5, 2], [16, 3.5, 2], [16, 11]])),
      dot(10.5, 7.25), dot(13.5, 7.25),
      dot(6, 14.5), dot(6, 18), dot(18, 14.5), dot(18, 18),
      door(10.25, 3.5, 17),
    ],
  },
  buildings: {
    tags: ['city', 'office'],
    draw: [
      ...stuck(body(rect(10, 2.5, 11.5, 19, 2)), poly([[10, 8.5], [2.5, 8.5, 2], [2.5, 21.5, 2], [10, 21.5]])),
      dot(13.75, 6.5), dot(17.75, 6.5), dot(13.75, 10.5), dot(17.75, 10.5), dot(13.75, 14.5), dot(17.75, 14.5),
      dot(6.25, 13), dot(6.25, 17),
    ],
  },
  cabin: {
    tags: ['hut', 'lodge'],
    draw: [
      ...stuck(
        body(poly([[2, 11.5, 1], [12, 3.5, 1], [22, 11.5, 1]], { closed: true })),
        poly([[4.5, 11.5], [4.5, 21.5, 2], [19.5, 21.5, 2], [19.5, 11.5]]),
        poly([[15.5, 6.7], [15.5, 3.5, 0.5], [18, 3.5, 0.5], [18, 8.7]]),
      ),
      door(10, 4, 16),
    ],
  },
  castle: {
    tags: ['fortress', 'kingdom'],
    draw: [
      ...body(poly([[3, 21.5], [3, 3.5], [6.75, 3.5], [6.75, 6.5], [10.25, 6.5], [10.25, 3.5], [13.75, 3.5], [13.75, 6.5], [17.25, 6.5], [17.25, 3.5], [21, 3.5], [21, 21.5]], { closed: true, r: 0.5 })),
      arch(9.5, 5, 15),
      line(7, 10.5, 7, 12),
      line(17, 10.5, 17, 12),
    ],
  },
  church: {
    tags: ['chapel', 'religion'],
    draw: [
      ...stuck(body(poly([[4.5, 21.5, 2], [4.5, 13, 1], [12, 8, 1], [19.5, 13, 1], [19.5, 21.5, 2]], { closed: true })), line(12, 2, 12, 8)),
      line(9.75, 4.25, 14.25, 4.25),
      arch(10, 4, 16),
    ],
  },
  compass: { tags: ['navigation', 'direction'], draw: compass() },
  'compass-off': { tags: ['navigation'], draw: off(compass()) },
  construction: {
    tags: ['barrier', 'roadwork'],
    draw: [
      ...stuck(
        body(rect(2.5, 6, 19, 8, 1.5)),
        line(5.5, 2.5, 5.5, 6),
        line(18.5, 2.5, 18.5, 6),
        line(5.5, 14, 5.5, 21.5),
        line(18.5, 14, 18.5, 21.5),
      ),
      line(7.5, 14, 11.5, 6),
      line(13.5, 14, 17.5, 6),
    ],
  },
  crosshair: { tags: ['target', 'aim'], draw: crosshair() },
  'crosshair-x': { tags: ['target'], draw: [...crosshair(), line(10.25, 10.25, 13.75, 13.75), line(13.75, 10.25, 10.25, 13.75)] },
  directions: {
    tags: ['turn', 'navigation', 'road'],
    draw: [
      ...body(poly([[12, 2.5], [21.5, 12], [12, 21.5], [2.5, 12]], { closed: true, r: 2.5 })),
      path('M9 15.5V12.75A1.75 1.75 0 0 1 10.75 11H15'),
      poly([[13, 9], [15, 11], [13, 13]]),
    ],
  },
  factory: {
    tags: ['industry', 'plant'],
    draw: [
      ...body(poly([[2.5, 21.5, 2.5], [2.5, 10, 1], [8, 13.5, 0.5], [8, 10, 0.5], [13.5, 13.5, 0.5], [16, 13.5, 0.5], [16, 3, 1], [21, 3, 1], [21, 21.5, 2.5]], { closed: true })),
      line(6, 17.5, 8, 17.5),
      line(11, 17.5, 13, 17.5),
    ],
  },
  'ferris-wheel': {
    tags: ['amusement', 'fair'],
    draw: [
      ...body(circle(12, 9.5, 7.5)),
      line(12, 2, 12, 9.5),
      line(4.5, 9.5, 19.5, 9.5),
      poly([[6, 21.5], [12, 9.5], [18, 21.5]]),
      line(4, 21.5, 20, 21.5),
    ],
  },
  flag: { tags: ['report'], draw: flag() },
  'flag-off': { tags: ['report'], draw: off(flag()) },
  'flag-swallowtail': {
    tags: ['pennant'],
    draw: [...body(poly([[5, 4], [19.5, 4], [13.5, 9], [19.5, 14], [5, 14]], { closed: true, r: 1 })), line(5, 3, 5, 21.5)],
  },
  'flag-triangle-right': {
    tags: ['pennant', 'goal'],
    draw: [...body(poly([[6, 3.5], [19, 8.5], [6, 13.5]], { closed: true, r: 1 })), line(6, 2.5, 6, 21.5)],
  },
  footprints: {
    tags: ['steps', 'walk', 'trail'],
    draw: [
      ...body(
        path('M4 7A2.75 4.5 0 0 1 9.5 7A2.75 4.5 0 0 1 4 7Z'),
        path('M4.25 14.25H9.25V15.25A2.5 2.5 0 0 1 4.25 15.25Z'),
        path('M14.5 10.5A2.75 4.5 0 0 1 20 10.5A2.75 4.5 0 0 1 14.5 10.5Z'),
        path('M14.75 17.75H19.75V18.75A2.5 2.5 0 0 1 14.75 18.75Z'),
      ),
    ],
  },
  fountain: {
    tags: ['park', 'water'],
    draw: [
      ...stuck(body(path('M3 14H21V15.5A4 4 0 0 1 17 19.5H7A4 4 0 0 1 3 15.5Z')), line(12, 4, 12, 14), line(12, 19.5, 12, 21.5)),
      path('M12 6C9.5 4.5 6.5 6 6 10.5'),
      path('M12 6C14.5 4.5 17.5 6 18 10.5'),
      line(8, 21.5, 16, 21.5),
    ],
  },
  guesthouse: {
    tags: ['bnb', 'lodging', 'inn'],
    draw: [
      ...body(poly(house, { closed: true })),
      line(7.5, 12.5, 7.5, 18.5),
      poly([[7.5, 16], [16.5, 16, 1], [16.5, 18.5]]),
      line(10.5, 13.25, 13, 13.25),
    ],
  },
  hotel: {
    tags: ['lodging', 'travel'],
    draw: [
      ...body(rect(4.5, 2.5, 15, 19, 2.5)),
      line(9.5, 7, 9.5, 13),
      line(14.5, 7, 14.5, 13),
      line(9.5, 10, 14.5, 10),
      poly([[10, 21.5], [10, 17.5, 0.75], [14, 17.5, 0.75], [14, 21.5]]),
    ],
  },
  landmark: {
    tags: ['museum', 'bank', 'government'],
    draw: [
      ...body(poly([[3, 8.5], [12, 3.5], [21, 8.5]], { closed: true, r: 1 })),
      line(5.5, 11.5, 5.5, 18),
      line(10, 11.5, 10, 18),
      line(14, 11.5, 14, 18),
      line(18.5, 11.5, 18.5, 18),
      line(3, 21, 21, 21),
    ],
  },
  lighthouse: {
    tags: ['coast', 'beacon'],
    draw: [
      ...stuck(
        body(poly([[9.5, 9], [14.5, 9], [16, 21.5], [8, 21.5]], { closed: true, r: 0.75 }), rect(9.5, 5.5, 5, 3.5, 0.75)),
        poly([[9.5, 5.5], [12, 2.5], [14.5, 5.5]]),
        line(5, 21.5, 19, 21.5),
      ),
      line(9.05, 13, 14.95, 13),
      line(8.5, 17, 15.5, 17),
      line(17, 6, 20.5, 5),
      line(7, 6, 3.5, 5),
      line(17, 9, 20, 10),
      line(7, 9, 4, 10),
    ],
  },
  locate: { tags: ['gps', 'position'], draw: locate() },
  'locate-fixed': { tags: ['gps', 'position'], draw: [...locate(), ...body(circle(12, 12, 2.75))] },
  'locate-off': { tags: ['gps'], draw: off(locate()) },
  map: {
    tags: ['atlas', 'location'],
    draw: [
      ...body(poly([[3, 6], [9, 3.5], [15, 6], [21, 3.5], [21, 18], [15, 20.5], [9, 18], [3, 20.5]], { closed: true, r: 1 })),
      line(9, 3.5, 9, 18),
      line(15, 6, 15, 20.5),
    ],
  },
  'map-pin': {
    tags: ['location'],
    draw: [...body(path('M12 21.5C12 21.5 19 15.5 19 10A7 7 0 0 0 5 10C5 15.5 12 21.5 12 21.5Z')), circle(12, 10, 2.5)],
  },
  'map-pin-2': {
    tags: ['location', 'place'],
    draw: [
      ...body(path('M12 18.5C12 18.5 17.5 13.75 17.5 9A5.5 5.5 0 0 0 6.5 9C6.5 13.75 12 18.5 12 18.5Z')),
      circle(12, 9, 2),
      path('M8.5 17.25C5.75 17.75 4 18.5 4 19.5C4 20.6 7.6 21.5 12 21.5C16.4 21.5 20 20.6 20 19.5C20 18.5 18.25 17.75 15.5 17.25'),
    ],
  },
  'map-pin-check': { tags: ['location', 'visited'], draw: badge(pin(), CHECK) },
  'map-pin-heart': { tags: ['location', 'favorite'], draw: badge(pin(), LOVE) },
  'map-pin-minus': { tags: ['location', 'remove'], draw: badge(pin(), MINUS) },
  'map-pin-off': { tags: ['location'], draw: off(pin()) },
  'map-pin-plus': { tags: ['location', 'add'], draw: badge(pin(), PLUS) },
  'map-pin-search': { tags: ['location', 'find'], draw: badge(pin(), SEARCH) },
  'map-pin-x': { tags: ['location', 'remove'], draw: badge(pin(), CROSS) },
  milestone: {
    tags: ['sign', 'road'],
    draw: [
      ...stuck(body(poly([[4, 3.5, 1.5], [16.5, 3.5, 1], [20.5, 7.5, 1], [16.5, 11.5, 1], [4, 11.5, 1.5]], { closed: true })), line(11, 11.5, 11, 21.5)),
    ],
  },
  mosque: {
    tags: ['religion', 'islam'],
    draw: [
      ...stuck(body(path('M2.5 21.5V14A6 6 0 0 1 14.5 14V21.5Z')), line(8.5, 3, 8.5, 8)),
      poly([[17.25, 21.5], [17.25, 8.5], [19.125, 5], [21, 8.5], [21, 21.5]], { r: 0.5 }),
      arch(6.75, 3.5, 17),
    ],
  },
  parking: {
    tags: ['car', 'park'],
    draw: [...body(rect(3, 3, 18, 18, 3)), path('M9.5 17V7H13.25A3 3 0 0 1 13.25 13H9.5')],
  },
  radar: {
    tags: ['scan', 'detect'],
    draw: [...body(circle(12, 12, 9.5)), circle(12, 12, 5), line(12, 12, 18.36, 5.64)],
  },
  route: { tags: ['path', 'journey', 'directions'], draw: route() },
  'route-2': {
    tags: ['path', 'journey'],
    draw: stuck(body(circle(5.5, 18.5, 2.5), circle(18.5, 5.5, 2.5)), path('M8 18.5C17 18.5 7 5.5 16 5.5')),
  },
  'route-2-x': {
    tags: ['path', 'destination'],
    draw: [
      ...stuck(body(circle(5.5, 18.5, 2.5)), path('M8 18.5C16.5 18.5 7 5.5 14.25 5.5')),
      line(16.5, 3.5, 20.5, 7.5),
      line(20.5, 3.5, 16.5, 7.5),
    ],
  },
  'route-3': {
    tags: ['path', 'stops'],
    draw: [
      ...stuck(body(circle(5.5, 5.5, 2.5), circle(18.5, 12, 2.5), circle(5.5, 18.5, 2.5)), line(7.74, 6.62, 16.26, 10.88), line(16.26, 13.12, 7.74, 17.38)),
    ],
  },
  'route-arrow-right': {
    tags: ['path', 'journey'],
    draw: [
      ...stuck(body(circle(5.5, 18.5, 2.5)), path('M8 18.5H15.25A3.25 3.25 0 0 0 15.25 12H8.75A3.25 3.25 0 0 1 8.75 5.5H20.5')),
      poly([[17.5, 2.5], [20.5, 5.5], [17.5, 8.5]]),
    ],
  },
  'route-off': {
    tags: ['path'],
    // The single sweep of route-2: the switchback of route would be cut into three pieces.
    draw: off(stuck(body(circle(5.5, 18.5, 2.5), circle(18.5, 5.5, 2.5)), path('M8 18.5C17 18.5 7 5.5 16 5.5'))),
  },
  school: {
    tags: ['education', 'university'],
    draw: [
      ...body(poly([[2.5, 21.5, 1.5], [2.5, 12, 1], [7, 12], [7, 9, 0.5], [12, 5.5, 0.5], [17, 9, 0.5], [17, 12], [21.5, 12, 1], [21.5, 21.5, 1.5]], { closed: true })),
      ...clear([line(12, 2, 12, 5.5)], body(poly([[2.5, 21.5, 1.5], [2.5, 12, 1], [7, 12], [7, 9, 0.5], [12, 5.5, 0.5], [17, 9, 0.5], [17, 12], [21.5, 12, 1], [21.5, 21.5, 1.5]], { closed: true }))),
      poly([[12, 2], [15, 2], [15, 4.25], [12, 4.25]]),
      door(10, 4, 16.5),
      dot(5.5, 16), dot(18.5, 16),
      dot(12, 10.5),
    ],
  },
  'shepherds-hut': {
    tags: ['wagon', 'hut'],
    draw: [
      ...body(path('M3 15V10C3 7.25 7 5.5 12 5.5C17 5.5 21 7.25 21 10V15Z')),
      circle(7.5, 19, 2.25),
      circle(16.5, 19, 2.25),
      door(13.5, 4, 9.5, 15),
      rect(6.5, 9.5, 3.5, 3, 0.75),
    ],
  },
  signpost: {
    tags: ['direction', 'sign'],
    draw: [
      ...body(
        poly([[4.5, 3.5, 1], [17, 3.5, 0.75], [20, 6.25, 0.75], [17, 9, 0.75], [4.5, 9, 1]], { closed: true }),
        poly([[19.5, 12, 1], [7, 12, 0.75], [4, 14.75, 0.75], [7, 17.5, 0.75], [19.5, 17.5, 1]], { closed: true }),
      ),
      ...clear([line(12, 9, 12, 12), line(12, 17.5, 12, 21.5)], [rect(4.5, 3.5, 15.5, 5.5), rect(4, 12, 15.5, 5.5)]),
    ],
  },
  temple: {
    tags: ['shrine', 'religion'],
    draw: [
      ...stuck(
        body(poly([[2.5, 9.5], [6, 5.5], [18, 5.5], [21.5, 9.5]], { closed: true, r: 1 })),
        line(12, 2, 12, 5.5),
        line(6, 9.5, 6, 21.5),
        line(18, 9.5, 18, 21.5),
      ),
      line(4.5, 13.5, 19.5, 13.5),
      line(3, 21.5, 21, 21.5),
    ],
  },
  tent: {
    tags: ['camping', 'outdoor'],
    draw: [...body(poly([[2.5, 20.5], [12, 3.5], [21.5, 20.5]], { closed: true, r: 1 })), poly([[8.75, 20.5], [12, 14, 0.5], [15.25, 20.5]])],
  },
  tower: {
    tags: ['castle', 'fort'],
    draw: [
      ...body(poly([[5, 3], [8, 3], [8, 5.5], [10.5, 5.5], [10.5, 3], [13.5, 3], [13.5, 5.5], [16, 5.5], [16, 3], [19, 3], [19, 8], [17, 10], [17, 21.5], [7, 21.5], [7, 10], [5, 8]], { closed: true, r: 0.5 })),
      arch(10, 4, 13),
    ],
  },
  'traffic-cone': {
    tags: ['roadwork', 'construction'],
    draw: [
      ...body(poly([[10.5, 3, 0.75], [13.5, 3, 0.75], [17.9, 18], [20.5, 18, 0.75], [20.5, 20.5, 0.75], [3.5, 20.5, 0.75], [3.5, 18, 0.75], [6.1, 18]], { closed: true, r: 0.25 })),
      line(8.74, 9, 15.26, 9),
      line(7.42, 13.5, 16.58, 13.5),
    ],
  },
  'traffic-light': {
    tags: ['signal', 'road'],
    draw: [...body(rect(7, 2, 10, 20, 3)), circle(12, 6.75, 1.5), circle(12, 12, 1.5), circle(12, 17.25, 1.5)],
  },
  warehouse: {
    tags: ['storage', 'depot'],
    draw: [
      ...body(poly([[2.5, 21.5, 2], [2.5, 8.5, 1], [12, 3.5, 1], [21.5, 8.5, 1], [21.5, 21.5, 2]], { closed: true })),
      door(7, 10, 13),
      line(7, 16.25, 17, 16.25),
      line(7, 19, 17, 19),
    ],
  },
  windmill: {
    tags: ['mill', 'farm', 'wind'],
    draw: [
      // The sails turn on the cap; the cap and walls are steeper than the sails, so they never touch.
      ...body(poly([[7.5, 21.5, 0.75], [10, 12.5, 0.5], [12, 8.5, 0.5], [14, 12.5, 0.5], [16.5, 21.5, 0.75]], { closed: true })),
      line(5, 1.5, 19, 15.5),
      line(19, 1.5, 5, 15.5),
      door(10.5, 3, 17.5),
    ],
  },
  waypoints: {
    tags: ['path', 'stops', 'nodes'],
    draw: stuck(
      body(circle(12, 4.75, 2.25), circle(4.75, 12, 2.25), circle(19.25, 12, 2.25), circle(12, 19.25, 2.25)),
      line(12, 4.75, 4.75, 12),
      line(4.75, 12, 19.25, 12),
      line(19.25, 12, 12, 19.25),
    ),
  },
});
