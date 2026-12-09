import { body, circle, datan2, dcos, defineIcons, dhypot, dot, dsin, edge, line, path, place, plate, poly, rect, shift, type Point, type Prim } from '../core.ts';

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
// A side view has its front wheel on the slash. The -off drawings move that axle back to x = 13.75,
// where the wheel keeps most of its ring; the overhang beyond it lies in the slash gap anyway.
const OFF_AXLE = 13.75;
const badge = (prims: Prim[], mark: Prim[]): Prim[] => [...cut(prims, [{ x: 18, y: 18, r: 5.75 }]), ...mark];

function mapD(d: string, f: (p: Pt) => Pt, turn: number): string {
  const t = [...d.matchAll(TOKEN)].map((m): string | number => m[1] ?? Number(m[2]));
  let out = '';
  let cmd = '';
  let i = 0;
  let x = 0;
  let y = 0;
  const n = () => t[i++] as number;
  const pt = (px: number, py: number) => {
    x = px;
    y = py;
    const [a, b] = f([px, py]);
    return `${f3(a)} ${f3(b)}`;
  };
  while (i < t.length) {
    if (typeof t[i] === 'string') cmd = (t[i++] as string).toUpperCase();
    if (cmd === 'M') {
      out += `M${pt(n(), n())}`;
      cmd = 'L';
    } else if (cmd === 'L') out += `L${pt(n(), n())}`;
    else if (cmd === 'H') out += `L${pt(n(), y)}`;
    else if (cmd === 'V') out += `L${pt(x, n())}`;
    else if (cmd === 'C') out += `C${pt(n(), n())} ${pt(n(), n())} ${pt(n(), n())}`;
    else if (cmd === 'Q') out += `Q${pt(n(), n())} ${pt(n(), n())}`;
    else if (cmd === 'A') {
      const [rx, ry, rot, fa, fs] = [n(), n(), n(), n(), n()];
      out += `A${f3(rx)} ${f3(ry)} ${f3(rot + turn)} ${fa} ${fs} ${pt(n(), n())}`;
    } else if (cmd === 'Z') {
      out += 'Z';
      cmd = '';
    } else i++;
  }
  return out;
}

function rotate(prims: Prim[], deg: number, cx = 12, cy = 12): Prim[] {
  const a = (deg * Math.PI) / 180;
  const f = ([x, y]: Pt): Pt => [cx + (x - cx) * dcos(a) - (y - cy) * dsin(a), cy + (x - cx) * dsin(a) + (y - cy) * dcos(a)];
  return prims.map((p): Prim => {
    if (p.kind === 'line') {
      const [x1, y1] = f([p.x1, p.y1]);
      const [x2, y2] = f([p.x2, p.y2]);
      return { ...p, x1, y1, x2, y2 };
    }
    if (p.kind === 'circle') {
      const [x, y] = f([p.cx, p.cy]);
      return { ...p, cx: x, cy: y };
    }
    const [d, s] = shapes(p);
    return { kind: 'path', d: mapD(d, f, deg), sharp: mapD(s, f, deg), closed: true, role: p.role, ...(p.kind === 'path' ? { closed: p.closed } : {}) };
  });
}

const stuck = (bodies: Prim[], ...details: Prim[]): Prim[] => [...bodies, ...clear(details, bodies)];
const wheels = (pts: Pt[], r = 2): Prim[] => body(...pts.map(([x, y]) => circle(x, y, r)));
const spokes = (pts: Pt[], r: number): Prim[] => pts.map(([x, y]) => circle(x, y, r));
const onWheels = (outline: Prim[], pts: Pt[], r = 2): Prim[] => [
  ...plate(...outline),
  ...edge(...cut(outline, pts.map(([x, y]) => ({ x, y, r: r + 2 })))),
  ...wheels(pts, r),
];
const up = (pts: Point[], dy: number): Point[] => pts.map((p): Point => (p.length === 3 ? [p[0], p[1] + dy, p[2]] : [p[0], p[1] + dy]));

const carSide = (dy = -0.75, front = 17): Prim[] => [
  ...onWheels(
    [poly(up([[2.5, 17, 1], [2.5, 12.5, 1.5], [6, 11, 1], [8.5, 6.5, 1], [15.5, 6.5, 1], [18.5, 11, 1], [21.5, 12.5, 1.5], [21.5, 17, 1]], dy), { closed: true })],
    [[7, 17 + dy], [front, 17 + dy]],
  ),
  line(6, 11 + dy, 18.5, 11 + dy),
  line(12, 6.5 + dy, 12, 11 + dy),
];
const carFront = (dy = -0.75, top = 10, bottom = 18, sign = false): Prim[] => {
  const roof = top - 5;
  const bump: Point[] = sign ? [[10, roof, 0], [10.5, roof - 3, 0.5], [13.5, roof - 3, 0.5], [14, roof, 0]] : [];
  const outline: Point[] = [
    [2.5, bottom, 2.5], [2.5, top, 2.5], [5, top, 0], [7, roof, 1], ...bump, [17, roof, 1], [19, top, 0], [21.5, top, 2.5], [21.5, bottom, 2.5],
  ];
  return [
    ...stuck(body(poly(up(outline, dy), { closed: true })), line(6, bottom + dy, 6, bottom + 2.5 + dy), line(18, bottom + dy, 18, bottom + 2.5 + dy)),
    line(5, top + dy, 19, top + dy),
  ];
};
const lights = (dy = -0.75): Prim[] => [dot(6.5, 14 + dy), dot(17.5, 14 + dy), line(10, 14 + dy, 14, 14 + dy)];
const TAXI_SIGN = (y: number): Prim => poly([[9.75, y], [10.25, y - 3, 0.5], [13.75, y - 3, 0.5], [14.25, y]], { closed: true });

const bus = (front = 17): Prim[] => [
  ...onWheels([rect(2.5, 4, 19, 13.5, 2.5)], [[7, 17.5], [front, 17.5]]),
  line(2.5, 10.5, 21.5, 10.5),
  line(9, 4, 9, 10.5),
  line(15, 4, 15, 10.5),
];

const bike = (): Prim[] => [
  ...spokes([[5.5, 15.5], [18.5, 15.5]], 3.5),
  poly([[5.5, 15.5], [9, 9], [12, 15.5], [5.5, 15.5]]),
  line(9, 9, 15.75, 9),
  line(12, 15.5, 15.75, 9),
  line(15.75, 9, 18.5, 15.5),
  poly([[15.75, 9], [14.75, 6], [17.25, 6]]),
  line(9, 9, 8.25, 6.5),
  line(6.75, 6.5, 9.75, 6.5),
];
const bike2 = (): Prim[] => [
  ...spokes([[5.5, 15.5], [18.5, 15.5]], 3.5),
  poly([[5.5, 15.5], [12, 15.5], [16, 7.5]]),
  line(16, 7.5, 18.5, 15.5),
  line(12, 15.5, 9.5, 8.5),
  line(8, 8.5, 11.25, 8.5),
  line(14.25, 7.5, 17.75, 7.5),
];

const trainFront = (): Prim[] => [
  ...stuck(body(rect(4.5, 2.5, 15, 15, 3.5)), line(8, 17.5, 6, 21.5), line(16, 17.5, 18, 21.5)),
  rect(7.5, 5.5, 9, 4.5, 1),
  dot(8.25, 14), dot(15.75, 14),
];
const tramFront = (): Prim[] => [
  ...stuck(body(rect(5, 5.5, 14, 13, 3)), line(12, 2.5, 12, 5.5), line(8.5, 18.5, 7, 21.5), line(15.5, 18.5, 17, 21.5)),
  line(9, 2.5, 15, 2.5),
  line(5, 11, 19, 11),
  dot(8.5, 15), dot(15.5, 15),
];

const PLANE_TOP: Point[] = [
  [12, 2.5, 1.75], [13.5, 5.5], [13.5, 10], [21, 14.5, 0.75], [21, 16.5, 0.75], [13.5, 14.5], [13.5, 18.5],
  [16, 20.5, 0.5], [16, 21.5, 0.5], [12, 20.75], [8, 21.5, 0.5], [8, 20.5, 0.5], [10.5, 18.5], [10.5, 14.5],
  [3, 16.5, 0.75], [3, 14.5, 0.75], [10.5, 10], [10.5, 5.5],
];
const plane = (): Prim[] => shift(rotate(body(poly(PLANE_TOP, { closed: true, r: 0.75 })), 45), 1.4, -1.4);
const planeSide = (): Prim[] => [
  ...body(poly([[3, 8, 0.75], [5.5, 8, 0.75], [8.5, 11.5], [18, 11.5, 1], [21, 13.25, 1.75], [18, 15, 1], [13.5, 15], [10, 19.5, 0.5], [8.25, 19.5, 0.5], [9.75, 15], [5.5, 15, 1.5]], { closed: true, r: 0.5 })),
];

const rocketV = (): Prim[] => [
  ...body(path('M12 2.5C15 4.5 16 8 16 11.5L18.5 14V17.5L16 16H8L5.5 17.5V14L8 11.5C8 8 9 4.5 12 2.5Z')),
  circle(12, 9, 1.75),
  poly([[10.25, 18.5], [12, 21.5, 0.5], [13.75, 18.5]]),
];
const rocket = (): Prim[] => shift(rotate(rocketV(), 45), 0, 0);

const pump = (...outside: Prim[]): Prim[] => stuck(body(rect(4, 3, 10, 18.5, 2.5)), ...outside);
const evCharger = (): Prim[] => [
  ...pump(path('M14 12H15.25A1.75 1.75 0 0 1 17 13.75V16.75A1.75 1.75 0 0 0 20.5 16.75V9.5'), rect(19, 6, 3, 3.5, 0.75)),
  poly([[10.25, 7], [7.5, 11.75], [10.5, 11.75], [7.75, 16.5]]),
];

const ship = (m = false): Prim[] => {
  const x = (v: number) => (m ? 24 - v : v);
  return [
    ...stuck(
      body(poly([[x(2.5), 13.5], [x(21.5), 13.5], [x(18.5), 19.5], [x(5.5), 19.5]], { closed: true, r: 1 })),
      poly([[x(6), 13.5], [x(6), 9, 1], [x(14), 9, 1], [x(14), 13.5]]),
      line(x(17.5), 13.5, x(17.5), 7.5),
    ),
    poly([[x(8.5), 9], [x(8.5), 5, 0.5], [x(11.5), 5, 0.5], [x(11.5), 9]]),
    dot(x(8), 16.5), dot(x(12), 16.5), dot(x(16), 16.5),
  ];
};

export const transport = defineIcons('transport', {
  'baggage-claim': {
    tags: ['luggage', 'airport', 'suitcase'],
    draw: [
      poly([[2.5, 2.5], [4.5, 2.5, 1], [4.5, 17, 1.5], [21.5, 17]]),
      ...stuck(body(rect(8, 6, 11, 8, 2)), poly([[11, 6], [11, 3.5, 0.75], [16, 3.5, 0.75], [16, 6]])),
      circle(8, 20, 1.5),
      circle(18, 20, 1.5),
    ],
  },
  bike: { tags: ['bicycle', 'cycling'], draw: bike() },
  'bike-2': { tags: ['bicycle', 'cycling'], draw: bike2() },
  'bike-2-off': { tags: ['bicycle'], draw: off(bike2()) },
  'bike-fast': {
    tags: ['bicycle', 'speed'],
    draw: [...place(bike(), 0.82, 13.75, 12.5), line(2, 9.5, 5, 9.5), line(2.5, 12.5, 4.5, 12.5)],
  },
  'bike-off': { tags: ['bicycle'], draw: off(bike()) },
  bus: { tags: ['transit', 'coach'], draw: bus() },
  'bus-double-decker': {
    tags: ['transit', 'london'],
    draw: [
      ...onWheels([rect(2.5, 2.5, 19, 15, 2.5)], [[7, 17.5], [17, 17.5]]),
      line(2.5, 8, 21.5, 8),
      line(2.5, 12.5, 21.5, 12.5),
      line(9, 2.5, 9, 12.5),
      line(15, 2.5, 15, 12.5),
    ],
  },
  'bus-front': {
    tags: ['transit', 'coach'],
    draw: [
      ...stuck(body(rect(4, 2.5, 16, 15.5, 3)), line(7, 18, 7, 21), line(17, 18, 17, 21)),
      line(4, 10.5, 20, 10.5),
      dot(7.75, 14.25), dot(16.25, 14.25),
    ],
  },
  'bus-off': { tags: ['transit'], draw: off(bus(OFF_AXLE)) },
  car: { tags: ['vehicle', 'auto', 'drive'], draw: carSide() },
  'car-electric': {
    tags: ['ev', 'vehicle'],
    draw: [
      ...carFront(-0.5, 9, 18.5),
      dot(6.5, 13.25), dot(17.5, 13.25),
      poly([[13, 10.75], [10.75, 13.25], [13.25, 13.25], [11, 15.75]]),
    ],
  },
  'car-front': { tags: ['vehicle', 'auto'], draw: [...carFront(), ...lights()] },
  'car-front-off': { tags: ['vehicle'], draw: off([...carFront(), ...lights()]) },
  'car-off': { tags: ['vehicle'], draw: off(carSide(-0.75, OFF_AXLE)) },
  'car-taxi': { tags: ['cab', 'ride'], draw: [...carSide(0.75), TAXI_SIGN(8.25)] },
  'car-taxi-front': { tags: ['cab', 'ride'], draw: [...carFront(1.25, 10, 18, true), ...lights(1.25)] },
  'car-taxi-front-off': { tags: ['cab'], draw: off([...carFront(1.25, 10, 18, true), ...lights(1.25)]) },
  'car-wash': {
    tags: ['cleaning', 'vehicle'],
    draw: [
      ...place([...carFront(0), ...lights(0)], 0.78, 12, 14.75),
      line(7.5, 2.5, 7.5, 5),
      line(12, 2.5, 12, 5),
      line(16.5, 2.5, 16.5, 5),
    ],
  },
  caravan: {
    tags: ['trailer', 'camper', 'rv'],
    draw: [
      ...onWheels([rect(2.5, 5, 15.5, 12.5, 3)], [[13, 17.5]]),
      poly([[5, 17.5], [5, 9, 1], [8.5, 9, 1], [8.5, 17.5]]),
      rect(11, 8.5, 4.5, 3.5, 1),
      line(18, 15.5, 21.5, 15.5),
    ],
  },
  'ev-charger': { tags: ['charging', 'electric', 'station'], draw: evCharger() },
  'ev-charger-off': { tags: ['charging'], draw: off(evCharger()) },
  'fire-truck': {
    tags: ['firefighter', 'emergency', 'engine'],
    draw: [
      ...onWheels(
        [poly([[2.5, 17, 1.5], [2.5, 11, 1.5], [14.5, 11], [14.5, 7.5, 1.5], [18.5, 7.5, 1.5], [21.5, 11.5, 1.5], [21.5, 17, 1.5]], { closed: true })],
        [[6.5, 17], [17.5, 17]],
      ),
      line(14.5, 11, 14.5, 17),
      rect(3.5, 5, 9, 3, 0.5),
      line(6.5, 5, 6.5, 8),
      line(9.5, 5, 9.5, 8),
    ],
  },
  fuel: {
    tags: ['gas', 'petrol', 'station'],
    draw: [
      ...pump(path('M14 11H15.25A1.75 1.75 0 0 1 17 12.75V16.25A1.75 1.75 0 0 0 20.5 16.25V8.5L17.5 5.5')),
      rect(6.5, 6, 5, 4, 1),
    ],
  },
  gearbox: {
    tags: ['transmission', 'gear shift', 'manual'],
    draw: [
      ...stuck(
        body(circle(5, 5, 2), circle(12, 5, 2), circle(19, 5, 2), circle(5, 19, 2), circle(12, 19, 2)),
        line(5, 7, 5, 17),
        line(12, 7, 12, 17),
        line(19, 7, 19, 12),
        line(5, 12, 19, 12),
      ),
    ],
  },
  helicopter: {
    tags: ['chopper', 'aircraft'],
    draw: [
      ...stuck(
        body(path('M3 12.5A4.5 4.5 0 0 1 7.5 8H13V17H7.5A4.5 4.5 0 0 1 3 12.5Z')),
        line(10, 4.5, 10, 8),
        line(13, 11, 20.5, 11),
        line(6.5, 17, 6.5, 20),
        line(11.5, 17, 11.5, 20),
      ),
      line(3, 4.5, 17, 4.5),
      line(20.5, 8.5, 20.5, 13.5),
      line(4, 20, 14.5, 20),
    ],
  },
  'jerry-can': {
    tags: ['fuel', 'gas', 'canister'],
    draw: [
      ...stuck(
        body(poly([[5, 21.5, 2.5], [5, 8, 1], [8.5, 4.5, 1], [19, 4.5, 2.5], [19, 21.5, 2.5]], { closed: true })),
        poly([[12, 4.5], [12, 2, 0.5], [16.5, 2, 0.5], [16.5, 4.5]]),
      ),
      line(9, 10.5, 15, 16.5),
      line(15, 10.5, 9, 16.5),
    ],
  },
  moped: {
    tags: ['scooter', 'vespa'],
    draw: [
      ...onWheels(
        [poly([[2.5, 16.5, 1.25], [3.5, 11, 1.5], [10.5, 11, 1], [11.75, 14.25, 0.75], [17.4, 14.25], [17.75, 16.5]], { closed: true })],
        [[6, 18], [18.25, 18]],
        2.5,
      ),
      line(18.25, 18, 16.25, 5.75),
      line(14.25, 5.75, 18.5, 5.75),
    ],
  },
  plane: { tags: ['flight', 'travel', 'airport'], draw: plane() },
  'plane-landing': {
    tags: ['arrival', 'flight'],
    draw: [...shift(rotate(planeSide(), 15), 0, 0.5), line(2.5, 21.5, 21.5, 21.5)],
  },
  'plane-off': { tags: ['flight'], draw: off(body(poly(PLANE_TOP, { closed: true, r: 0.75 }))) },
  'plane-takeoff': {
    tags: ['departure', 'flight'],
    draw: [...shift(rotate(planeSide(), -20), 0, -1.5), line(2.5, 21.5, 21.5, 21.5)],
  },
  rocket: { tags: ['launch', 'startup', 'space'], draw: rocket() },
  'rocket-fast': {
    tags: ['launch', 'speed'],
    draw: [...place(rocket(), 0.82, 13.75, 10.25), line(2.5, 17, 5.5, 14), line(4.5, 21.5, 8, 18)],
  },
  'rocket-off': { tags: ['launch'], draw: off(rocket()) },
  'rocket-vertical': { tags: ['launch', 'space'], draw: rocketV() },
  'rocket-vertical-off': { tags: ['launch'], draw: off(rocketV()) },
  sailboat: {
    tags: ['boat', 'sailing', 'yacht'],
    draw: [
      ...stuck(body(poly([[2.5, 17], [21.5, 17], [18.5, 21], [5.5, 21]], { closed: true, r: 1 })), line(12, 14.5, 12, 17)),
      poly([[12, 2.5], [12, 14.5], [4.5, 14.5]], { closed: true, r: 1 }),
      poly([[12, 5.5], [18.5, 14.5], [12, 14.5]], { closed: true, r: 1 }),
    ],
  },
  ship: { tags: ['boat', 'cruise', 'cargo'], draw: ship() },
  'ship-off': { tags: ['boat'], draw: off(ship(true)) },
  'ship-wheel': {
    tags: ['helm', 'navigation', 'sailing'],
    draw: [
      ...body(circle(12, 12, 6)),
      circle(12, 12, 2),
      ...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
        const c = dcos((a * Math.PI) / 180);
        const s = dsin((a * Math.PI) / 180);
        return line(12 + 2 * c, 12 + 2 * s, 12 + 9.5 * c, 12 + 9.5 * s);
      }),
    ],
  },
  'steering-wheel': {
    tags: ['drive', 'car'],
    draw: [...body(circle(12, 12, 9.5)), circle(12, 12, 2.5), line(2.5, 12, 9.5, 12), line(14.5, 12, 21.5, 12), line(12, 14.5, 12, 21.5)],
  },
  stroller: {
    tags: ['baby', 'pram', 'pushchair'],
    draw: [
      ...stuck(body(path('M17.5 10.5A6.5 6.5 0 0 1 4.5 10.5Z'), path('M11 4A6.5 6.5 0 0 0 4.5 10.5H11Z')), poly([[17.5, 10.5], [18.5, 5.5, 1], [21, 4.5]])),
      circle(7, 20, 1.5),
      circle(15, 20, 1.5),
    ],
  },
  tractor: {
    tags: ['farm', 'agriculture'],
    draw: [
      ...wheels([[7.5, 17.25]], 4),
      ...wheels([[18.5, 18.5]], 2.5),
      ...stuck(body(poly([[4, 11], [4, 3.5, 1], [11, 3.5, 1], [12.5, 11]], { closed: true })), poly([[12.5, 11], [20, 11, 1], [20, 14.5]]), line(17, 11, 17, 7.5)),
    ],
  },
  'train-front': { tags: ['railway', 'metro', 'subway'], draw: trainFront() },
  'train-front-off': { tags: ['railway'], draw: off(trainFront()) },
  'train-front-tunnel': {
    tags: ['railway', 'subway'],
    draw: [path('M2.5 21.5V12A9.5 9.5 0 0 1 21.5 12V21.5'), ...place(trainFront(), 0.6, 12, 14.5)],
  },
  'train-track': {
    tags: ['railway', 'rails'],
    draw: [
      line(9, 2.5, 5, 21.5),
      line(15, 2.5, 19, 21.5),
      line(6.75, 6, 17.25, 6),
      line(5.5, 11.5, 18.5, 11.5),
      line(4.25, 17, 19.75, 17),
    ],
  },
  'tram-front': { tags: ['streetcar', 'trolley'], draw: tramFront() },
  'tram-front-off': { tags: ['streetcar'], draw: off(tramFront()) },
});
