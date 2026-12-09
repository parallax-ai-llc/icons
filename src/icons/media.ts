import { body, circle, dcos, defineIcons, dhypot, dot, dsin, edge, line, path, plate, poly, rect, type Point, type Prim } from '../core.ts';

type Sh =
  | { k: 'poly'; pts: Point[]; closed: boolean; body: boolean }
  | { k: 'arc'; cx: number; cy: number; r: number; a0: number; a1: number; body: boolean }
  | { k: 'dot'; x: number; y: number };

const P = (pts: Point[], closed = false, b = false): Sh => ({ k: 'poly', pts, closed, body: b });
const R = (x: number, y: number, w: number, h: number, r: number, b = false): Sh =>
  P([[x, y, r], [x + w, y, r], [x + w, y + h, r], [x, y + h, r]], true, b);
const A = (cx: number, cy: number, r: number, a0: number, a1: number, b = false): Sh => ({ k: 'arc', cx, cy, r, a0, a1, body: b });
const C = (cx: number, cy: number, r: number, b = false): Sh => A(cx, cy, r, 0, 360, b);
const D = (x: number, y: number): Sh => ({ k: 'dot', x, y });

const n3 = (v: number) => Math.round(v * 1000) / 1000;
const at = (cx: number, cy: number, r: number, a: number): [number, number] => [
  cx + r * dcos((a * Math.PI) / 180),
  cy + r * dsin((a * Math.PI) / 180),
];
const arcD = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  const [x0, y0] = at(cx, cy, r, a0);
  const [x1, y1] = at(cx, cy, r, a1);
  return `M${n3(x0)} ${n3(y0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${n3(x1)} ${n3(y1)}`;
};
const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => path(arcD(cx, cy, r, a0, a1));

function full(shs: Sh[]): Prim[] {
  return shs.map((s) => {
    if (s.k === 'dot') return dot(s.x, s.y);
    const role = s.body ? 'body' : 'detail';
    if (s.k === 'poly') return poly(s.pts, { closed: s.closed, role });
    if (s.a1 - s.a0 >= 360) return circle(s.cx, s.cy, s.r, role);
    return path(arcD(s.cx, s.cy, s.r, s.a0, s.a1), { role });
  });
}

const GAP = 2.9;
const inBand = (x: number, y: number) => {
  const d = (y - x) / Math.SQRT2;
  const s = (x + y) / Math.SQRT2;
  return Math.abs(d) < GAP && s > 3.4 && s < 30.6;
};

function outside(fn: (t: number) => [number, number], steps = 96): [number, number][] {
  const out: [number, number][] = [];
  const free = (t: number) => !inBand(...fn(t));
  let start: number | null = free(0) ? 0 : null;
  for (let i = 1; i <= steps; i++) {
    const p = (i - 1) / steps;
    const t = i / steps;
    const was = free(p);
    if (free(t) !== was) {
      let lo = p;
      let hi = t;
      for (let k = 0; k < 30; k++) {
        const m = (lo + hi) / 2;
        if (free(m) === was) lo = m;
        else hi = m;
      }
      const b = (lo + hi) / 2;
      if (was) {
        out.push([start ?? 0, b]);
        start = null;
      } else start = b;
    }
  }
  if (start !== null) out.push([start, 1]);
  return out;
}

const plen = (pts: Point[]) => pts.slice(1).reduce((a, p, i) => a + dhypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

function cutPoly(s: Extract<Sh, { k: 'poly' }>): Prim[] {
  const v = s.closed ? [...s.pts, s.pts[0]] : s.pts;
  const pieces: Point[][] = [];
  let cur: Point[] | null = null;
  let whole = true;
  for (let i = 0; i < v.length - 1; i++) {
    const a = v[i];
    const b = v[i + 1];
    const lerp = (t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const iv = outside(lerp);
    if (!(iv.length === 1 && iv[0][0] === 0 && iv[0][1] === 1)) whole = false;
    if (cur && !(iv.length && iv[0][0] === 0)) {
      pieces.push(cur);
      cur = null;
    }
    for (const [t0, t1] of iv) {
      if (!(t0 === 0 && cur)) {
        if (cur) pieces.push(cur);
        cur = t0 === 0 ? [a] : [lerp(t0)];
      }
      if (t1 === 1) cur!.push(b);
      else {
        cur!.push(lerp(t1));
        pieces.push(cur!);
        cur = null;
      }
    }
  }
  if (cur) pieces.push(cur);
  if (whole) return full([s]);
  if (s.closed && pieces.length > 1) {
    const first = pieces[0];
    const last = pieces[pieces.length - 1];
    if (first[0] === s.pts[0] && last[last.length - 1] === s.pts[0]) {
      pieces[0] = [...last, ...first.slice(1)];
      pieces.pop();
    }
  }
  const kept = pieces.filter((p) => plen(p) > 0.6).map((p) => poly(p));
  return s.body ? [...plate(...full([s])), ...edge(...kept)] : kept;
}

function cutArc(s: Extract<Sh, { k: 'arc' }>): Prim[] {
  const span = s.a1 - s.a0;
  const iv = outside((t) => at(s.cx, s.cy, s.r, s.a0 + span * t), 180);
  if (iv.length === 1 && iv[0][0] === 0 && iv[0][1] === 1) return full([s]);
  if (span >= 360 && iv.length > 1 && iv[0][0] === 0 && iv[iv.length - 1][1] === 1) {
    const last = iv.pop()!;
    iv[0] = [last[0], iv[0][1] + 1];
  }
  const kept = iv.filter(([t0, t1]) => (t1 - t0) * span * s.r * 0.0175 > 0.6).map(([t0, t1]) => arc(s.cx, s.cy, s.r, s.a0 + span * t0, s.a0 + span * t1));
  return s.body ? [...plate(...full([s])), ...edge(...kept)] : kept;
}

function off(shs: Sh[]): Prim[] {
  const out: Prim[] = [];
  for (const s of shs) {
    if (s.k === 'dot') {
      if (!inBand(s.x, s.y)) out.push(dot(s.x, s.y));
    } else if (s.k === 'poly') out.push(...cutPoly(s));
    else out.push(...cutArc(s));
  }
  return [...out, line(3.5, 3.5, 20.5, 20.5)];
}

const bz = (p0: number[], p1: number[], p2: number[], p3: number[], n = 14): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return [
      n3(u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0]),
      n3(u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]),
    ] as Point;
  });

const rot = (pts: Point[], ox: number, oy: number, deg: number): Point[] => {
  const c = dcos((deg * Math.PI) / 180);
  const s = dsin((deg * Math.PI) / 180);
  return pts.map((p) => {
    const q: Point = [n3(ox + p[0] * c - p[1] * s), n3(oy + p[0] * s + p[1] * c)];
    return p[2] !== undefined ? [q[0], q[1], p[2]] : q;
  });
};

const head = (x: number, y: number, deg: number, len = 3.5) => {
  const [ax, ay] = at(x, y, len, deg + 135);
  const [bx, by] = at(x, y, len, deg - 135);
  return poly([[n3(ax), n3(ay)], [x, y], [n3(bx), n3(by)]]);
};

const speaker: Point[] = [[3, 9.5, 1], [7, 9.5, 0], [12, 5, 1], [12, 19, 1], [7, 14.5, 0], [3, 14.5, 1]];
const cameraPts: Point[] = [[2.5, 7, 2.5], [7, 7, 0.5], [9, 4, 1], [15, 4, 1], [17, 7, 0.5], [21.5, 7, 2.5], [21.5, 20, 2.5], [2.5, 20, 2.5]];
const plusBadge = () => [line(18.5, 15.5, 18.5, 21.5), line(15.5, 18.5, 21.5, 18.5)];

const imagePlate = (): Prim[] => plate(rect(3, 3, 18, 18, 3));
const imageOpen = (end = 11.5): Prim[] => [
  ...imagePlate(),
  ...edge(poly([[12.5, 3], [3, 3, 3], [3, 21, 3], [21, 21, 3], [21, end]])),
  circle(8.5, 8.5, 1.75),
  poly([[21, 15.5], [16, 10.5, 1.5], [5.5, 21]]),
];
const thumb = (x: number, y: number, w: number, h: number): Prim[] => [
  ...body(rect(x, y, w, h, 2)),
  poly([[x + w, y + h - 2.5], [x + w - 2.5, y + h - 5, 1], [x + 2, y + h]]),
];

const corners = (): Prim[] => [
  poly([[3, 8.5], [3, 3, 2.5], [8.5, 3]]),
  poly([[15.5, 3], [21, 3, 2.5], [21, 8.5]]),
  poly([[21, 15.5], [21, 21, 2.5], [15.5, 21]]),
  poly([[8.5, 21], [3, 21, 2.5], [3, 15.5]]),
];

const castFrame = (): Prim[] => [
  ...plate(rect(3, 4.5, 18, 15, 2.5)),
  ...edge(poly([[3, 8.5], [3, 4.5, 2.5], [21, 4.5, 2.5], [21, 19.5, 2.5], [14.5, 19.5]])),
  arc(3, 20.5, 3.5, 270, 360),
  arc(3, 20.5, 7.5, 270, 360),
];

const filmLines = () => [
  line(7.5, 3, 7.5, 21), line(16.5, 3, 16.5, 21), line(3, 12, 21, 12),
  line(3, 7.5, 7.5, 7.5), line(3, 16.5, 7.5, 16.5), line(16.5, 7.5, 21, 7.5), line(16.5, 16.5, 21, 16.5),
];
const filmFull = (): Prim[] => [...body(rect(3, 3, 18, 18, 3)), ...filmLines()];

const ccShapes = (): Sh[] => [R(2.5, 5, 19, 14, 2.5, true), A(8.75, 12, 2.5, 45, 315), A(15.25, 12, 2.5, 45, 315)];
const subShapes = (): Sh[] => [
  R(2.5, 5, 19, 14, 2.5, true),
  P([[6.5, 11.5], [9, 11.5]]), P([[12, 11.5], [17.5, 11.5]]),
  P([[6.5, 15], [12.5, 15]]), P([[15.5, 15], [17.5, 15]]),
];

const band: Sh[] = [P([[3.5, 14], [3.5, 12.5]]), A(12, 12.5, 8.5, 180, 360), P([[20.5, 12.5], [20.5, 14]])];
const phonesShapes = (): Sh[] => [
  ...band,
  P([[3.5, 14, 0], [8, 14, 1.75], [8, 21, 1.75], [3.5, 21, 1.75]], true, true),
  P([[20.5, 14, 0], [20.5, 21, 1.75], [16, 21, 1.75], [16, 14, 1.75]], true, true),
];
const headsetShapes = (): Sh[] => [
  P([[3.5, 13], [3.5, 12.5]]), A(12, 12.5, 8.5, 180, 360), P([[20.5, 12.5], [20.5, 13]]),
  P([[3.5, 13, 0], [8, 13, 1.75], [8, 18.5, 1.75], [3.5, 18.5, 1.75]], true, true),
  P([[20.5, 13, 0], [20.5, 18.5, 1.75], [16, 18.5, 1.75], [16, 13, 1.75]], true, true),
  P([[18.25, 18.5], [18.25, 21.5, 2.5], [12, 21.5]]),
];

const earbudShapes = (): Sh[] => [
  C(6.5, 6.5, 3, true), C(17.5, 6.5, 3, true),
  P(bz([6.5, 9.5], [6.5, 14], [12, 13.5], [12, 18])),
  P(bz([17.5, 9.5], [17.5, 14], [12, 13.5], [12, 18])),
  P([[12, 18], [12, 21.5]]),
];

/**
 * Earbuds hanging apart for `earbuds-off`: one bud on each side of the slash,
 * so the slash crosses a single cable at a wide angle instead of running down
 * a branch of the Y.
 */
const earbudOffShapes = (): Sh[] => [
  C(6, 14, 2.75, true), C(14, 6, 2.75, true),
  P(bz([6, 16.75], [6, 19.5], [9.5, 19.5], [11.5, 19.5])),
  P(bz([16.75, 6], [21, 6], [20, 14.5], [11.5, 19.5])),
  P([[11.5, 19.5], [11.5, 21.5]]),
];

const pianoShapes = (): Sh[] => [
  R(2.5, 4.5, 19, 15, 2.5, true),
  R(6.5, 4.5, 1.5, 7.5, 0.75), R(11.25, 4.5, 1.5, 7.5, 0.75), R(16, 4.5, 1.5, 7.5, 0.75),
  P([[7.25, 12], [7.25, 19.5]]), P([[12, 12], [12, 19.5]]), P([[16.75, 12], [16.75, 19.5]]),
];

const speakerBox = (): Sh[] => [R(4.5, 2.5, 15, 19, 3, true), C(12, 14.5, 3.5), D(12, 7)];
const pipShapes = (): Sh[] => [R(2.5, 4, 19, 16, 2.5, true), R(11.5, 11.5, 7, 5.5, 1.5)];
const noteShapes = (): Sh[] => [C(9, 17.5, 3, true), P([[12, 17.5], [12, 3]])];
const micShapes = (): Sh[] => [R(8.5, 2.5, 7, 12, 3.5, true), A(12, 11, 7, 0, 180), P([[12, 18], [12, 21.5]])];
const wave1 = A(12.854, 12, 4, -48.59, 48.59);
const wave2 = A(13.209, 12, 8, -48.59, 48.59);

const aperture = (): Prim[] => {
  const v = Array.from({ length: 6 }, (_, i) => at(12, 12, 4.5, i * 60 - 90));
  const out: Prim[] = [];
  for (let i = 0; i < 6; i++) {
    const a = v[i];
    const b = v[(i + 1) % 6];
    const dx = (b[0] - a[0]) / 4.5;
    const dy = (b[1] - a[1]) / 4.5;
    const fx = a[0] - 12;
    const fy = a[1] - 12;
    const bb = fx * dx + fy * dy;
    const t = -bb + Math.sqrt(bb * bb - (fx * fx + fy * fy - 9.5 * 9.5));
    out.push(line(n3(a[0]), n3(a[1]), n3(a[0] + dx * t), n3(a[1] + dy * t)));
  }
  return [...body(circle(12, 12, 9.5)), ...out];
};

const guitar = (): Prim[] => {
  const r1 = 5;
  const r2 = 3.75;
  const dd = 6;
  const map = (pts: Point[]) => rot(pts, 7.75, 16.25, -45);
  const si = n3((dd * dd + r1 * r1 - r2 * r2) / (2 * dd));
  const ti = n3(Math.sqrt(r1 * r1 - si * si));
  const [p1, p2] = map([[si, ti], [si, -ti]]);
  const d = `M${p1[0]} ${p1[1]}A${r1} ${r1} 0 1 1 ${p2[0]} ${p2[1]}A${r2} ${r2} 0 1 1 ${p1[0]} ${p1[1]}Z`;
  const [h0, h1, n1] = map([[1.25, 0], [dd + r2, 0], [14.5, 0]]);
  return [
    ...body(path(d)),
    circle(h0[0], h0[1], 1.75),
    line(h1[0], h1[1], n1[0], n1[1]),
    poly(map([[14.5, -1.6, 0.75], [17.5, -1.6, 0.75], [17.5, 1.6, 0.75], [14.5, 1.6, 0.75]]), { closed: true }),
  ];
};

/**
 * A clarinet leaning up to the right: a beak mouthpiece, a straight tube with
 * a joint ring and two tone holes, and a curved, flared bell.
 */
const clarinet = (): Prim[] => {
  const map = (pts: Point[]) => rot(pts, 12.75, 11.25, -45);
  const flare = bz([-6, 2.5], [-8.5, 2.5], [-10, 3.5], [-11, 5.25], 8);
  const outline: Point[] = [
    [11.5, -0.75, 0.5], [11.5, 0.75, 0.5], [8, 2], [7, 2.5],
    ...flare,
    ...flare.slice().reverse().map(([u, v]): Point => [u, -v]),
    [7, -2.5], [8, -2],
  ];
  const [r1, r2] = map([[7, -2.5], [7, 2.5]]);
  const holes = map([[3, 0], [-1, 0]]);
  return [
    ...body(poly(map(outline), { closed: true })),
    line(r1[0], r1[1], r2[0], r2[1]),
    ...holes.map(([x, y]) => dot(x, y)),
  ];
};

const pen = (): Prim[] => [poly(rot([[0, 0], [2, -1.1], [6.5, -1.1, 0.5], [6.5, 1.1, 0.5], [2, 1.1]], 16.5, 7.5, -45), { closed: true })];

const airpod = (flip: boolean): Prim[] => {
  const X = (x: number) => n3(flip ? 24 - x : x);
  const sw = flip ? 0 : 1;
  const sb = flip ? 1 : 0;
  const d = `M${X(10.5)} 7.5V18.25A1.25 1.25 0 0 ${sb} ${X(8)} 18.25V10.854A3.5 3.5 0 1 ${sw} ${X(10.5)} 7.5Z`;
  const s = `M${X(10.5)} 7.5V19.5H${X(8)}V10.854A3.5 3.5 0 1 ${sw} ${X(10.5)} 7.5Z`;
  return body(path(d, { sharp: s }));
};

const ratio = (w: number, h: number): Prim[] => body(rect(n3(12 - w / 2), n3(12 - h / 2), n3(w), n3(h), 2.5));

const ease = (d: string): Prim[] => [...body(circle(5, 19, 2), circle(19, 5, 2)), path(d)];

const gallery = (vertical: boolean, mode: 'both' | 'end' | 'start'): Prim[] => {
  let prims: Prim[];
  if (mode === 'both') prims = [...body(rect(6.5, 3, 11, 18, 2)), line(2.5, 5.5, 2.5, 18.5), line(21.5, 5.5, 21.5, 18.5)];
  else if (mode === 'end') prims = [...body(rect(2.5, 3, 12.5, 18, 2)), line(18.5, 5, 18.5, 19), line(21.5, 6.5, 21.5, 17.5)];
  else prims = [...body(rect(9, 3, 12.5, 18, 2)), line(5.5, 5, 5.5, 19), line(2.5, 6.5, 2.5, 17.5)];
  if (!vertical) return prims;
  return prims.map((p) => {
    if (p.kind === 'rect') return { ...p, x: p.y, y: p.x, w: p.h, h: p.w };
    if (p.kind === 'line') return { ...p, x1: p.y1, y1: p.x1, x2: p.y2, y2: p.x2 };
    return p;
  });
};

export const media = defineIcons('media', {
  airplay: {
    tags: ['stream', 'mirror'],
    draw: [
      poly([[6.5, 17.5], [3, 17.5, 2.5], [3, 3.5, 2.5], [21, 3.5, 2.5], [21, 17.5, 2.5], [17.5, 17.5]]),
      ...body(poly([[12, 14], [17, 20.5], [7, 20.5]], { closed: true, r: 1 })),
    ],
  },
  airpods: { tags: ['earphones', 'wireless'], draw: [...airpod(false), ...airpod(true)] },
  'airpods-open': {
    tags: ['case', 'earphones'],
    draw: [rect(3.5, 2, 17, 4, 2), ...body(rect(3.5, 11, 17, 10, 3)), arc(9, 11, 2, 180, 360), arc(15, 11, 2, 180, 360)],
  },
  aperture: { tags: ['lens', 'shutter'], draw: aperture() },
  'aspect-ratio': {
    tags: ['resize', 'dimensions'],
    draw: [
      ...body(rect(2.5, 5, 19, 14, 2.5)),
      poly([[6.5, 11.5], [6.5, 8.5, 1], [9.5, 8.5]]),
      poly([[17.5, 12.5], [17.5, 15.5, 1], [14.5, 15.5]]),
    ],
  },
  'audio-lines': {
    draw: [line(4, 10, 4, 14), line(8, 7, 8, 17), line(12, 3.5, 12, 20.5), line(16, 6, 16, 18), line(20, 10, 20, 14)],
  },
  'audio-lines-low': {
    tags: ['quiet', 'waveform'],
    draw: [line(4, 11.5, 4, 12.5), line(8, 10.5, 8, 13.5), line(12, 9.5, 12, 14.5), line(16, 10, 16, 14), line(20, 11.5, 20, 12.5)],
  },
  'audio-lines-mid': {
    tags: ['waveform'],
    draw: [line(4, 11, 4, 13), line(8, 9, 8, 15), line(12, 7, 12, 17), line(16, 8.5, 16, 15.5), line(20, 11, 20, 13)],
  },
  'audio-lines-search': {
    tags: ['waveform', 'find'],
    draw: [
      line(3.5, 10, 3.5, 14), line(7, 6.5, 7, 17.5), line(10.5, 3.5, 10.5, 20.5), line(14, 6.5, 14, 10),
      ...body(circle(17.5, 16, 3)), line(19.75, 18.25, 21.5, 20),
    ],
  },
  'boom-box': {
    tags: ['stereo', 'radio'],
    draw: [
      ...body(rect(2.5, 7.5, 19, 13, 2.5)),
      poly([[6, 7.5], [6, 4, 1.5], [18, 4, 1.5], [18, 7.5]]),
      circle(7.75, 14, 2.75), circle(16.25, 14, 2.75),
    ],
  },
  broadcast: {
    tags: ['live', 'signal'],
    draw: [
      ...body(circle(12, 12, 2)),
      arc(12, 12, 5, -45, 45), arc(12, 12, 8.5, -45, 45),
      arc(12, 12, 5, 135, 225), arc(12, 12, 8.5, 135, 225),
    ],
  },
  camera: {
    tags: ['photo'],
    draw: [
      ...body(poly([[2.5, 7, 2.5], [7, 7, 0.5], [9, 4, 1], [15, 4, 1], [17, 7, 0.5], [21.5, 7, 2.5], [21.5, 20, 2.5], [2.5, 20, 2.5]], { closed: true })),
      circle(12, 13, 3.5),
    ],
  },
  'camera-off': { tags: ['photo', 'disabled'], draw: off([P(cameraPts, true, true), C(12, 13, 3.5)]) },
  captions: { tags: ['cc', 'closed captions'], draw: full(ccShapes()) },
  'captions-off': { tags: ['cc'], draw: off(ccShapes()) },
  capture: { tags: ['screenshot', 'viewfinder'], draw: [...corners(), ...body(circle(12, 12, 3.5))] },
  'cassette-tape': {
    tags: ['tape', 'mixtape'],
    draw: [
      ...body(rect(2.5, 4.5, 19, 15, 2.5)),
      circle(8, 10.5, 2), circle(16, 10.5, 2),
      poly([[6, 19.5], [7.5, 15.5, 1], [16.5, 15.5, 1], [18, 19.5]]),
    ],
  },
  cast: { tags: ['chromecast', 'stream'], draw: castFrame() },
  'cast-alert': { tags: ['chromecast', 'warning'], draw: [...castFrame(), line(15.5, 8, 15.5, 11.5), dot(15.5, 14.5)] },
  'cast-pause': { tags: ['chromecast'], draw: [...castFrame(), line(14, 8.5, 14, 13.5), line(17.5, 8.5, 17.5, 13.5)] },
  'cast-x': { tags: ['chromecast', 'disconnect'], draw: [...castFrame(), line(13.5, 8.5, 18, 13), line(18, 8.5, 13.5, 13)] },
  clapperboard: {
    draw: [
      ...body(rect(3, 10, 18, 11, 2.5)),
      poly([[3.4, 10], [2.9, 7.6, 1.2], [18.2, 3.7, 1.2], [19.4, 6.7]], { closed: true }),
      line(7.6, 6.45, 9.75, 9.1),
      line(12.6, 5.15, 14.75, 7.8),
    ],
  },
  'clapperboard-off': {
    tags: ['movie'],
    draw: off([
      R(3, 10, 18, 11, 2.5, true),
      P([[3.4, 10], [2.9, 7.6, 1.2], [18.2, 3.7, 1.2], [19.4, 6.7]], true),
      P([[7.6, 6.45], [9.75, 9.1]]),
      P([[12.6, 5.15], [14.75, 7.8]]),
    ]),
  },
  clarinet: { tags: ['instrument', 'woodwind'], draw: clarinet() },
  disc: {
    tags: ['cd', 'album'],
    draw: [...body(circle(12, 12, 9.5)), circle(12, 12, 2.5), arc(12, 12, 6, 200, 250)],
  },
  drum: {
    tags: ['percussion', 'instrument'],
    draw: [
      ...body(path('M3.5 11A8.5 3 0 0 1 20.5 11V18A8.5 3 0 0 1 3.5 18Z')),
      path('M3.5 11A8.5 3 0 0 0 20.5 11'),
      line(4.5, 2.5, 9.5, 6.5),
      line(19.5, 2.5, 14.5, 6.5),
    ],
  },
  earbuds: { tags: ['earphones', 'wired'], draw: full(earbudShapes()) },
  'earbuds-off': { tags: ['earphones'], draw: off(earbudOffShapes()) },
  'ease-in': { tags: ['animation', 'curve'], draw: ease('M7 19C14 19 19 13 19 7') },
  'ease-in-out': { tags: ['animation', 'curve'], draw: ease('M7 19C13.5 19 10.5 5 17 5') },
  'ease-linear': { tags: ['animation', 'curve'], draw: ease('M6.414 17.586L17.586 6.414') },
  'ease-out': { tags: ['animation', 'curve'], draw: ease('M5 17C5 10 10 5 17 5') },
  'eighth-note': {
    tags: ['music', 'quaver'],
    draw: [...body(circle(8.5, 17.5, 3)), line(11.5, 17.5, 11.5, 3.5), path('M11.5 3.5C11.5 7.5 17.5 7.5 17.5 12')],
  },
  'eighth-note-plus': {
    tags: ['music', 'add'],
    draw: [...body(circle(7.5, 17.5, 3)), line(10.5, 17.5, 10.5, 3.5), path('M10.5 3.5C10.5 7.5 16 7.5 16 11.5'), ...plusBadge()],
  },
  eject: {
    tags: ['remove'],
    draw: [...body(poly([[12, 4], [20, 13.5], [4, 13.5]], { closed: true, r: 1.5 })), line(4.5, 19, 19.5, 19)],
  },
  'fast-forward': {
    tags: ['skip', 'speed'],
    draw: body(poly([[2.5, 6], [11.5, 12], [2.5, 18]], { closed: true, r: 1.5 }), poly([[12, 6], [21, 12], [12, 18]], { closed: true, r: 1.5 })),
  },
  film: { draw: filmFull() },
  'film-plus': {
    tags: ['add', 'movie'],
    draw: [
      ...plate(rect(3, 3, 18, 18, 3)),
      ...edge(poly([[21, 12], [21, 3, 3], [3, 3, 3], [3, 21, 3], [12.5, 21]])),
      line(7.5, 3, 7.5, 21), line(16.5, 3, 16.5, 12), line(3, 12, 21, 12),
      line(3, 7.5, 7.5, 7.5), line(3, 16.5, 7.5, 16.5), line(16.5, 7.5, 21, 7.5),
      ...plusBadge(),
    ],
  },
  'film-scan': { tags: ['movie', 'detect'], draw: [...corners(), ...body(rect(6.5, 7, 11, 10, 2)), line(9.75, 7, 9.75, 17), line(14.25, 7, 14.25, 17)] },
  'gallery-horizontal': { tags: ['carousel', 'slides'], draw: gallery(false, 'both') },
  'gallery-horizontal-end': { tags: ['carousel'], draw: gallery(false, 'end') },
  'gallery-horizontal-start': { tags: ['carousel'], draw: gallery(false, 'start') },
  'gallery-image': {
    tags: ['photos', 'album'],
    draw: [line(6, 3, 18, 3), ...body(rect(3, 6.5, 18, 14.5, 2.5)), circle(8.5, 11, 1.5), poly([[21, 17], [16.5, 12.5, 1.5], [9, 21]])],
  },
  'gallery-play': {
    tags: ['videos', 'album'],
    draw: [line(6, 3, 18, 3), ...body(rect(3, 6.5, 18, 14.5, 2.5)), poly([[10, 10.5], [15, 13.75], [10, 17]], { closed: true, r: 1 })],
  },
  'gallery-thumbnails': {
    tags: ['carousel', 'preview'],
    draw: [...body(rect(3, 3, 18, 12.5, 2.5)), line(3.5, 20, 5, 20), line(9, 20, 10.5, 20), line(13.5, 20, 15, 20), line(19, 20, 20.5, 20)],
  },
  'gallery-vertical': { tags: ['carousel', 'feed'], draw: gallery(true, 'both') },
  'gallery-vertical-end': { tags: ['carousel'], draw: gallery(true, 'end') },
  'gallery-vertical-start': { tags: ['carousel'], draw: gallery(true, 'start') },
  guitar: { tags: ['instrument', 'acoustic'], draw: guitar() },
  headphones: { tags: ['audio', 'listen'], draw: full(phonesShapes()) },
  'headphones-off': { tags: ['audio'], draw: off(phonesShapes()) },
  headset: { tags: ['support', 'call'], draw: full(headsetShapes()) },
  'headset-2': {
    tags: ['support', 'call'],
    draw: [
      path('M3.5 13V12.5A8.5 8.5 0 0 1 20.5 12.5V13'),
      ...body(poly([[3.5, 13, 0], [8, 13, 1.75], [8, 18.5, 1.75], [3.5, 18.5, 1.75]], { closed: true })),
      rect(18.5, 13, 3, 4, 1.25),
      poly([[5.75, 18.5], [5.75, 21.5, 2.5], [12, 21.5]]),
    ],
  },
  'headset-off': { tags: ['support'], draw: off(headsetShapes()) },
  image: {
    tags: ['photo', 'picture'],
    draw: [...body(rect(3, 3, 18, 18, 3)), circle(9, 9, 2), poly([[21, 15.5], [16, 10.5, 1.5], [5.5, 21]])],
  },
  'image-align-left': {
    tags: ['photo', 'layout'],
    draw: [...thumb(3, 5, 9, 14), line(15, 6, 21, 6), line(15, 10, 21, 10), line(15, 14, 21, 14), line(15, 18, 19, 18)],
  },
  'image-align-right': {
    tags: ['photo', 'layout'],
    draw: [...thumb(12, 5, 9, 14), line(3, 6, 9, 6), line(3, 10, 9, 10), line(3, 14, 9, 14), line(3, 18, 7, 18)],
  },
  'image-arrow-down': { tags: ['download', 'photo'], draw: [...imageOpen(), line(18.5, 2.5, 18.5, 8.5), poly([[16, 6], [18.5, 8.5], [21, 6]])] },
  'image-arrow-left': { tags: ['photo'], draw: [...imageOpen(), line(21.5, 5.5, 15.5, 5.5), poly([[18, 3], [15.5, 5.5], [18, 8]])] },
  'image-arrow-right': { tags: ['photo', 'share'], draw: [...imageOpen(), line(15.5, 5.5, 21.5, 5.5), poly([[19, 3], [21.5, 5.5], [19, 8]])] },
  'image-arrow-up': { tags: ['upload', 'photo'], draw: [...imageOpen(), line(18.5, 8.5, 18.5, 2.5), poly([[16, 5], [18.5, 2.5], [21, 5]])] },
  'image-check': { tags: ['photo', 'approved'], draw: [...imageOpen(), poly([[15.5, 5.5], [17.5, 7.5], [21.5, 3.5]])] },
  'image-inline': {
    tags: ['photo', 'text'],
    draw: [line(3, 4, 21, 4), line(3, 12, 4.5, 12), ...thumb(7.5, 7.5, 9, 9), line(19.5, 12, 21, 12), line(3, 20, 21, 20)],
  },
  'image-minus': { tags: ['photo', 'remove'], draw: [...imageOpen(), line(15.5, 5.5, 21.5, 5.5)] },
  'image-off': {
    tags: ['photo', 'hidden'],
    draw: off([R(3, 3, 18, 18, 3, true), C(9, 9, 2), P([[21, 15.5], [16, 10.5, 1.5], [5.5, 21]])]),
  },
  'image-pen': { tags: ['photo', 'edit'], draw: [...imageOpen(), ...pen()] },
  'image-play': { tags: ['photo', 'video'], draw: [...imageOpen(), poly([[16, 3], [21.5, 5.75], [16, 8.5]], { closed: true, r: 1 })] },
  'image-plus': {
    tags: ['generate image'],
    draw: [
      ...imagePlate(),
      ...edge(poly([[12.5, 3], [3, 3, 3], [3, 21, 3], [21, 21, 3], [21, 11.5]])),
      line(18.5, 2.5, 18.5, 8.5),
      line(15.5, 5.5, 21.5, 5.5),
      circle(8.5, 8.5, 1.75),
      poly([[21, 15.5], [16, 10.5, 1.5], [5.5, 21]]),
    ],
  },
  'image-scan': { tags: ['photo', 'detect'], draw: [...corners(), ...body(rect(6.5, 7, 11, 10, 2)), dot(9.5, 10), poly([[17.5, 14.5], [15, 12, 1], [10.5, 17]])] },
  'image-search': {
    tags: ['photo', 'find'],
    draw: [...imageOpen(13), circle(17.25, 5.75, 2.75), line(19.25, 7.75, 21.5, 10)],
  },
  'image-wrap-left': {
    tags: ['photo', 'layout'],
    draw: [...thumb(3, 3, 9, 9), line(15, 4.5, 21, 4.5), line(15, 9.5, 21, 9.5), line(3, 15.5, 21, 15.5), line(3, 20, 15, 20)],
  },
  'image-wrap-right': {
    tags: ['photo', 'layout'],
    draw: [...thumb(12, 3, 9, 9), line(3, 4.5, 9, 4.5), line(3, 9.5, 9, 9.5), line(3, 15.5, 21, 15.5), line(3, 20, 15, 20)],
  },
  'image-x': { tags: ['photo', 'delete'], draw: [...imageOpen(), line(16, 3, 21, 8), line(21, 3, 16, 8)] },
  images: {
    tags: ['photos', 'gallery'],
    draw: [
      poly([[3, 16.5], [3, 3, 2.5], [16.5, 3]]),
      ...body(rect(6.5, 6.5, 15, 15, 2.5)),
      circle(11, 11, 1.5),
      poly([[21.5, 17], [17.5, 13, 1.5], [10, 21.5]]),
    ],
  },
  keyframes: {
    tags: ['animation', 'timeline'],
    draw: [
      ...body(poly([[8, 6], [14, 12], [8, 18], [2, 12]], { closed: true, r: 1.5 })),
      poly([[14, 6], [20, 12, 1.5], [14, 18]]),
    ],
  },
  'list-music': {
    tags: ['playlist'],
    draw: [
      line(3, 5, 14.5, 5), line(3, 10, 14.5, 10), line(3, 15, 10, 15),
      ...body(circle(16.5, 18, 2.75)), line(19.25, 18, 19.25, 5), line(19.25, 5, 21.5, 6.5),
    ],
  },
  'list-video': {
    tags: ['playlist'],
    draw: [
      line(3, 5, 21, 5), line(3, 11, 11, 11), line(3, 17, 11, 17),
      ...body(poly([[15, 10], [21, 14], [15, 18]], { closed: true, r: 1 })),
    ],
  },
  'mask-theater': {
    tags: ['drama', 'theatre', 'comedy'],
    draw: [
      ...body(path('M2.5 6.5A2 2 0 0 1 4.5 4.5H11.5A2 2 0 0 1 13.5 6.5V10.5A5.5 5.5 0 0 1 2.5 10.5Z', { sharp: 'M2.5 4.5H13.5V10.5A5.5 5.5 0 0 1 2.5 10.5Z' })),
      dot(5.5, 8.25), dot(10.5, 8.25),
      path('M5.75 11.75A2.25 2.25 0 0 0 10.25 11.75'),
      path('M15.5 8.5H19.5A2 2 0 0 1 21.5 10.5V14.5A5.5 5.5 0 0 1 11.79 18.04', { sharp: 'M15.5 8.5H21.5V14.5A5.5 5.5 0 0 1 11.79 18.04' }),
      dot(16.5, 12), dot(19.5, 12),
      path('M15.75 17A2.25 2.25 0 0 1 20.25 17'),
    ],
  },
  megaphone: {
    tags: ['announce', 'loud'],
    draw: [
      ...body(poly([[3, 8.5, 1.5], [8.5, 8.5, 0.5], [19.5, 4, 1.5], [19.5, 19, 1.5], [8.5, 14.5, 0.5], [3, 14.5, 1.5]], { closed: true })),
      poly([[5, 14.5], [6.5, 20, 1], [9.5, 20, 1], [9, 15.5]]),
    ],
  },
  mic: {
    tags: ['voice', 'record'],
    draw: [...body(rect(8.5, 2.5, 7, 12, 3.5)), path('M5 11A7 7 0 0 0 19 11'), line(12, 18, 12, 21.5)],
  },
  'mic-off': { tags: ['mute', 'voice'], draw: off(micShapes()) },
  'music-note': { tags: ['quarter note', 'song'], draw: full(noteShapes()) },
  'music-note-off': { tags: ['song', 'mute'], draw: off(noteShapes()) },
  pause: { draw: body(rect(6, 4.5, 4, 15, 1.5), rect(14, 4.5, 4, 15, 1.5)) },
  piano: { tags: ['keyboard', 'instrument'], draw: full(pianoShapes()) },
  'piano-off': {
    tags: ['keyboard', 'instrument'],
    // The two left black keys and the right divider lie under the slash: the cut would leave only scraps of them.
    draw: off(pianoShapes().filter((_, i) => ![1, 2, 6].includes(i))),
  },
  'picture-in-picture': { tags: ['pip', 'overlay'], draw: full(pipShapes()) },
  'picture-in-picture-off': { tags: ['pip'], draw: off(pipShapes()) },
  play: { draw: body(poly([[7, 4.5], [19.5, 12], [7, 19.5]], { closed: true, r: 2 })) },
  'play-off': { tags: ['disabled'], draw: off([P([[7, 4.5, 2], [19.5, 12, 2], [7, 19.5, 2]], true, true)]) },
  'play-pause': {
    tags: ['toggle'],
    draw: [...body(poly([[3, 6], [11, 12], [3, 18]], { closed: true, r: 1.5 })), line(15, 6, 15, 18), line(20, 6, 20, 18)],
  },
  podcast: {
    tags: ['audio', 'show'],
    draw: [...body(circle(12, 11, 2)), arc(12, 11, 5, 135, 405), arc(12, 11, 8.5, 140, 400), line(12, 15.5, 12, 21.5)],
  },
  queue: {
    tags: ['playlist', 'up next'],
    draw: [
      line(6.5, 3, 17.5, 3), line(4.5, 6.5, 19.5, 6.5),
      ...body(rect(3, 10, 18, 11, 2.5)),
      poly([[10.5, 13], [14.5, 15.5], [10.5, 18]], { closed: true, r: 0.75 }),
    ],
  },
  radio: {
    tags: ['fm', 'tuner'],
    draw: [
      ...body(rect(2.5, 9, 19, 12, 2.5)),
      line(6.5, 9, 16.5, 3.5),
      circle(8, 15, 2.75),
      line(14, 13.5, 18, 13.5), line(14, 16.5, 18, 16.5),
    ],
  },
  'ratio-1-1': { tags: ['square', 'aspect'], draw: ratio(15, 15) },
  'ratio-16-9': { tags: ['widescreen', 'aspect'], draw: ratio(19, 10.69) },
  'ratio-2-3': { tags: ['portrait', 'aspect'], draw: ratio(12, 18) },
  'ratio-21-9': { tags: ['ultrawide', 'aspect'], draw: body(rect(2, 7.71, 20, 8.57, 2.25)) },
  'ratio-3-2': { tags: ['landscape', 'aspect'], draw: ratio(18, 12) },
  'ratio-3-4': { tags: ['portrait', 'aspect'], draw: ratio(13.5, 18) },
  'ratio-4-3': { tags: ['landscape', 'aspect'], draw: ratio(18, 13.5) },
  'ratio-9-16': { tags: ['vertical', 'story', 'aspect'], draw: ratio(10.69, 19) },
  record: { tags: ['rec', 'capture'], draw: [circle(12, 12, 9.5), ...body(circle(12, 12, 4.5))] },
  repeat: {
    draw: [
      poly([[17, 2.5], [20.5, 6], [17, 9.5]]),
      poly([[3.5, 11], [3.5, 6, 2.5], [20, 6]]),
      poly([[7, 21.5], [3.5, 18], [7, 14.5]]),
      poly([[20.5, 13], [20.5, 18, 2.5], [4, 18]]),
    ],
  },
  'repeat-1': {
    tags: ['loop once'],
    draw: [
      poly([[17, 2.5], [20.5, 6], [17, 9.5]]),
      poly([[3.5, 11], [3.5, 6, 2.5], [20, 6]]),
      poly([[7, 21.5], [3.5, 18], [7, 14.5]]),
      poly([[20.5, 13], [20.5, 18, 2.5], [4, 18]]),
      poly([[10.5, 10.5], [12, 9.5], [12, 14.5]]),
    ],
  },
  'repeat-2': {
    tags: ['loop'],
    draw: [
      poly([[12.5, 18.5], [5.5, 18.5, 2.5], [5.5, 4]]),
      poly([[2.5, 7], [5.5, 4], [8.5, 7]]),
      poly([[11.5, 5.5], [18.5, 5.5, 2.5], [18.5, 20]]),
      poly([[15.5, 17], [18.5, 20], [21.5, 17]]),
    ],
  },
  'repeat-off': {
    tags: ['loop'],
    draw: off([
      P([[17, 2.5], [20.5, 6], [17, 9.5]]),
      P([[3.5, 11], [3.5, 6, 2.5], [20, 6]]),
      P([[7, 21.5], [3.5, 18], [7, 14.5]]),
      P([[20.5, 13], [20.5, 18, 2.5], [4, 18]]),
    ]),
  },
  replay: {
    tags: ['restart', 'again'],
    draw: [arc(12, 12, 8.5, 225, 540), head(...at(12, 12, 8.5, 225), 135, 3.5), ...body(poly([[10.25, 9], [15, 12], [10.25, 15]], { closed: true, r: 1 }))],
  },
  rewind: {
    tags: ['back', 'speed'],
    draw: body(poly([[21.5, 6], [12.5, 12], [21.5, 18]], { closed: true, r: 1.5 }), poly([[12, 6], [3, 12], [12, 18]], { closed: true, r: 1.5 })),
  },
  'satellite-dish': {
    tags: ['antenna', 'signal'],
    draw: [
      ...body(path('M5.05 9.05A7 7 0 0 0 14.95 18.95Z')),
      line(10, 14, 13, 11),
      arc(14, 10, 4, 270, 360),
      arc(14, 10, 7.5, 270, 360),
    ],
  },
  shuffle: {
    tags: ['random'],
    draw: [
      poly([[3, 6.5], [7, 6.5, 2], [15, 17.5, 2], [20.5, 17.5]]),
      poly([[17.5, 14.5], [20.5, 17.5], [17.5, 20.5]]),
      poly([[3, 17.5], [7, 17.5, 2], [9.7, 13.8]]),
      poly([[12.3, 10.2], [15, 6.5, 2], [20.5, 6.5]]),
      poly([[17.5, 3.5], [20.5, 6.5], [17.5, 9.5]]),
    ],
  },
  'shuffle-2': {
    tags: ['random'],
    draw: [
      line(3.5, 20.5, 20.5, 3.5),
      poly([[14, 3.5], [20.5, 3.5], [20.5, 10]]),
      line(3.5, 3.5, 10.2, 10.2),
      line(13.8, 13.8, 20.5, 20.5),
      poly([[14, 20.5], [20.5, 20.5], [20.5, 14]]),
    ],
  },
  'skip-back': {
    tags: ['previous'],
    draw: [...body(poly([[19, 5], [8, 12], [19, 19]], { closed: true, r: 1.5 })), line(4.5, 5, 4.5, 19)],
  },
  'skip-forward': {
    tags: ['next'],
    draw: [...body(poly([[5, 5], [16, 12], [5, 19]], { closed: true, r: 1.5 })), line(19.5, 5, 19.5, 19)],
  },
  speaker: { tags: ['audio', 'sound'], draw: full(speakerBox()) },
  'speaker-off': { tags: ['audio', 'mute'], draw: off(speakerBox()) },
  speakers: {
    tags: ['audio', 'stereo'],
    draw: [
      ...body(rect(2.5, 8.5, 6, 13, 2), rect(11.5, 2.5, 10, 19, 2.5)),
      dot(5.5, 12.5), circle(5.5, 17, 1.5),
      dot(16.5, 7), circle(16.5, 15, 3),
    ],
  },
  stop: { draw: body(rect(4.5, 4.5, 15, 15, 3)) },
  subtitles: { tags: ['captions', 'transcript'], draw: full(subShapes()) },
  'subtitles-off': { tags: ['captions'], draw: off(subShapes()) },
  video: {
    draw: [...body(rect(2.5, 6, 13, 12, 3)), poly([[15.5, 10.5], [21.5, 7], [21.5, 17], [15.5, 13.5]], { closed: true, r: 1 })],
  },
  'video-2': {
    tags: ['movie', 'player'],
    draw: [...body(rect(2.5, 4, 19, 16, 3)), poly([[10, 8.5], [15.5, 12], [10, 15.5]], { closed: true, r: 1 })],
  },
  'video-frame': {
    tags: ['movie', 'crop'],
    draw: [
      line(2.5, 6.5, 21.5, 6.5), line(2.5, 17.5, 21.5, 17.5), line(6.5, 2.5, 6.5, 21.5), line(17.5, 2.5, 17.5, 21.5),
      ...body(poly([[9.75, 8.75], [15.5, 12], [9.75, 15.25]], { closed: true, r: 0.75 })),
    ],
  },
  'video-off': {
    tags: ['camera', 'disabled'],
    draw: off([R(2.5, 6, 13, 12, 3, true), P([[15.5, 10.5, 1], [21.5, 7, 1], [21.5, 17, 1], [15.5, 13.5, 1]], true)]),
  },
  volume: {
    tags: ['sound'],
    draw: [...body(poly(speaker, { closed: true })), path('M15.5 9A4 4 0 0 1 15.5 15'), path('M18.5 6A8 8 0 0 1 18.5 18')],
  },
  'volume-low': { tags: ['sound', 'quiet'], draw: [...body(poly(speaker, { closed: true })), path('M15.5 9A4 4 0 0 1 15.5 15')] },
  'volume-minus': { tags: ['sound', 'quieter'], draw: [...body(poly(speaker, { closed: true })), line(15.5, 12, 21, 12)] },
  'volume-off': { tags: ['sound', 'mute'], draw: off([P(speaker, true, true), wave1, wave2]) },
  'volume-plus': {
    tags: ['sound', 'louder'],
    draw: [...body(poly(speaker, { closed: true })), line(15.5, 12, 21, 12), line(18.25, 9.25, 18.25, 14.75)],
  },
  'volume-x': { tags: ['mute'], draw: [...body(poly(speaker, { closed: true })), line(16, 9.5, 21, 14.5), line(21, 9.5, 16, 14.5)] },
  music: {
    draw: [...body(circle(6.5, 17.5, 2.5), circle(17.5, 15.5, 2.5)), poly([[9, 17.5], [9, 5.5, 0.5], [20, 3.5, 0.5], [20, 15.5]]), line(9, 9.5, 20, 7.5)],
  },
  album: {
    tags: ['cover', 'record', 'collection'],
    draw: [...body(rect(3, 3, 18, 18, 3)), poly([[11, 3], [11, 10.5], [13.5, 8.5], [16, 10.5], [16, 3]])],
  },
  'image-upscale': {
    tags: ['photo', 'enlarge', 'resize'],
    draw: [...imageOpen(), line(16.5, 7.5, 21, 3), poly([[17.25, 3], [21, 3], [21, 6.75]])],
  },
  'step-forward': {
    tags: ['next', 'frame'],
    draw: [...body(poly([[4.5, 6], [13.5, 12], [4.5, 18]], { closed: true, r: 1.5 }), rect(16.5, 6, 3, 12, 1))],
  },
});
