import { body, circle, dacos, dcos, defineIcons, dhypot, dot, dsin, edge, line, path, plate, poly, rect, type Point, type Prim, type Role } from '../core.ts';

type M = (x: number, y: number) => [number, number];
const I: M = (x, y) => [x, y];
const SW: M = (x, y) => [y, x];
const MX: M = (x, y) => [24 - x, y];
const MY: M = (x, y) => [x, 24 - y];
const MXY: M = (x, y) => [24 - x, 24 - y];
const TO_LEFT: M = (x, y) => [24 - y, x];
const TO_BOTTOM: M = (x, y) => [y, 24 - x];
const flips = new Set<M>([SW, MX, MY]);

const K = (m: M) => {
  const R = (x: number, y: number, w: number, h: number, r = 0, role?: Role): Prim => {
    const [a, b] = m(x, y);
    const [c, d] = m(x + w, y + h);
    return rect(Math.min(a, c), Math.min(b, d), Math.abs(c - a), Math.abs(d - b), r, role);
  };
  const L = (x1: number, y1: number, x2: number, y2: number): Prim => {
    const [a, b] = m(x1, y1);
    const [c, d] = m(x2, y2);
    return line(a, b, c, d);
  };
  const P = (pts: Point[], o?: { closed?: boolean; r?: number; role?: Role }): Prim =>
    poly(pts.map((p) => (p.length > 2 ? [...m(p[0], p[1]), p[2]] as Point : m(p[0], p[1]) as Point)), o);
  const C = (x: number, y: number, r: number, role?: Role): Prim => circle(...m(x, y), r, role);
  const D = (x: number, y: number): Prim => dot(...m(x, y));
  const A = (x1: number, y1: number, x2: number, y2: number, r: number, sweep: 0 | 1): Prim => {
    const [a, b] = m(x1, y1);
    const [c, d] = m(x2, y2);
    const s = flips.has(m) ? 1 - sweep : sweep;
    return path(`M${a} ${b}A${r} ${r} 0 0 ${s} ${c} ${d}`);
  };
  const dash = (x1: number, y1: number, x2: number, y2: number, n: number, len = 1): Prim[] => {
    const out: Prim[] = [];
    const l = dhypot(x2 - x1, y2 - y1);
    const ux = ((x2 - x1) / l) * (len / 2);
    const uy = ((y2 - y1) / l) * (len / 2);
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const cx = x1 + (x2 - x1) * t;
      const cy = y1 + (y2 - y1) * t;
      out.push(L(cx - ux, cy - uy, cx + ux, cy + uy));
    }
    return out;
  };
  return { R, L, P, C, D, A, dash };
};
const k0 = K(I);

const frame = (): Prim[] => body(rect(3, 3, 18, 18, 3));

const BADGE: Record<string, Prim[]> = {
  plus: [line(18, 15, 18, 21), line(15, 18, 21, 18)],
  minus: [line(15, 18, 21, 18)],
  x: [line(15.5, 15.5, 20.5, 20.5), line(20.5, 15.5, 15.5, 20.5)],
  check: [poly([[14.75, 18], [17, 20.25], [21.25, 15.5]])],
  up: [line(18, 21.25, 18, 14.75), poly([[15.25, 17.5], [18, 14.75], [20.75, 17.5]])],
  down: [line(18, 14.75, 18, 21.25), poly([[15.25, 18.5], [18, 21.25], [20.75, 18.5]])],
};

/* Off: a slash from top left to bottom right, with everything cut 2.75 clear of it. */
const BAND = 3.9;
const slash = (): Prim => line(3, 3, 21, 21);
const clipLine = (x1: number, y1: number, x2: number, y2: number): Prim[] => {
  const f1 = x1 - y1;
  const f2 = x2 - y2;
  const cuts = [0, 1];
  for (const v of [-BAND, BAND]) if (f1 !== f2) {
    const t = (v - f1) / (f2 - f1);
    if (t > 0 && t < 1) cuts.push(t);
  }
  cuts.sort((a, b) => a - b);
  const out: Prim[] = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const tm = (cuts[i] + cuts[i + 1]) / 2;
    if (Math.abs(f1 + (f2 - f1) * tm) < BAND - 1e-6) continue;
    const p = (t: number) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
    const [a, b] = p(cuts[i]);
    const [c, d] = p(cuts[i + 1]);
    if (dhypot(c - a, d - b) > 0.2) out.push(line(a, b, c, d));
  }
  return out;
};
const offRect = (x: number, y: number, w: number, h: number, r: number): Prim[] => [
  ...plate(rect(x, y, w, h, r)),
  ...edge(
    poly([[y + BAND, y], [x + w, y, r], [x + w, x + w - BAND]]),
    poly([[y + h - BAND, y + h], [x, y + h, r], [x, x + BAND]]),
  ),
];
const offCircle = (cx: number, cy: number, r: number): Prim[] => {
  const d = (dacos(BAND / (r * Math.SQRT2)) * 180) / Math.PI;
  const pt = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(cx + r * dcos(a)).toFixed(3)} ${(cy + r * dsin(a)).toFixed(3)}`;
  };
  const arc = (a0: number, a1: number) => path(`M${pt(a0)}A${r} ${r} 0 0 1 ${pt(a1)}`);
  return [arc(-45 - d, -45 + d), arc(135 - d, 135 + d)];
};

/* Align: bars are the objects, the line is the guide. Drawn for the bottom edge. */
const alignEnd = (m: M): Prim[] => {
  const k = K(m);
  return [k.L(2.5, 21, 21.5, 21), ...body(k.R(5, 4, 5, 14, 1.5), k.R(14, 9, 5, 9, 1.5))];
};
const alignCenter = (m: M): Prim[] => {
  const k = K(m);
  return [
    k.L(2.5, 12, 5, 12), k.L(10, 12, 14, 12), k.L(19, 12, 21.5, 12),
    ...body(k.R(5, 3, 5, 18, 1.5), k.R(14, 6.5, 5, 11, 1.5)),
  ];
};
const alignOffset = (m: M): Prim[] => {
  const k = K(m);
  return [
    k.L(2.5, 21, 21.5, 21),
    ...body(k.R(5, 3, 5, 10.5, 1.5), k.R(14, 7, 5, 6.5, 1.5)),
    ...k.dash(12, 15.5, 12, 18.75, 2, 0.5),
  ];
};

/* Distribute and justify along the horizontal axis; vertical is the same drawing swapped. */
const tall = (k: ReturnType<typeof K>, x: number) => k.R(x, 5, 5, 14, 1.5);
const short = (k: ReturnType<typeof K>, x: number) => k.R(x, 7.5, 5, 9, 1.5);
const distribute = (m: M, at: 'start' | 'center' | 'end'): Prim[] => {
  const k = K(m);
  const xs = [4, 15];
  const off = at === 'start' ? 0 : at === 'center' ? 2.5 : 5;
  return [...body(tall(k, xs[0]), short(k, xs[1])), k.L(xs[0] + off, 2.5, xs[0] + off, 21.5), k.L(xs[1] + off, 2.5, xs[1] + off, 21.5)];
};
const justify = (m: M, at: 'start' | 'center' | 'end' | 'around' | 'between'): Prim[] => {
  const k = K(m);
  const edge = (x: number) => k.L(x, 2.5, x, 21.5);
  if (at === 'start') return [edge(3), ...body(tall(k, 6), short(k, 14))];
  if (at === 'end') return [edge(21), ...body(tall(k, 5), short(k, 13))];
  if (at === 'center') return [edge(12), ...body(tall(k, 4), short(k, 15))];
  if (at === 'around') return [edge(3), edge(21), ...body(k.R(9.5, 6, 5, 12, 1.5))];
  return [edge(3), edge(21), ...body(k.R(6, 5, 4, 14, 1.5), k.R(14, 7.5, 4, 9, 1.5))];
};

/* Panels: drawn for the left side. */
const panel = (m: M, mode: '' | 'close' | 'open', dashed = false): Prim[] => {
  const k = K(m);
  const div = dashed ? k.dash(9, 6.25, 9, 17.75, 3, 2.5) : [k.L(9, 3, 9, 21)];
  const chev =
    mode === 'close' ? [k.P([[16.5, 9], [13.5, 12], [16.5, 15]])]
    : mode === 'open' ? [k.P([[13.5, 9], [16.5, 12], [13.5, 15]])]
    : [];
  return [...frame(), ...div, ...chev];
};

/* Flip, fold, symmetry: drawn with a vertical axis; the vertical names swap it. */
const axis = (k: ReturnType<typeof K>, y1 = 3, y2 = 21, n = 5) => k.dash(12, y1, 12, y2, n);
const flip1 = (m: M): Prim[] => {
  const k = K(m);
  return [
    ...axis(k),
    ...body(k.P([[8.75, 5], [8.75, 19], [3, 19]], { closed: true, r: 1 })),
    k.P([[15.25, 5], [15.25, 19], [21, 19]], { closed: true, r: 1 }),
  ];
};
const flip2 = (m: M): Prim[] => {
  const k = K(m);
  return [
    ...axis(k),
    ...body(k.P([[3, 6], [8.75, 12], [3, 18]], { closed: true, r: 1 })),
    k.P([[21, 6], [15.25, 12], [21, 18]], { closed: true, r: 1 }),
  ];
};
const flip3 = (m: M): Prim[] => {
  const k = K(m);
  const dir = [0.385, 0.923];
  const tip = [18, 8];
  const back = [tip[0] - 2.6 * dir[0], tip[1] - 2.6 * dir[1]];
  const head: Point[] = [
    [back[0] - 2.6 * dir[1], back[1] + 2.6 * dir[0]],
    [tip[0], tip[1]],
    [back[0] + 2.6 * dir[1], back[1] - 2.6 * dir[0]],
  ];
  return [
    ...axis(k, 12, 21, 3),
    ...body(k.R(3, 12, 6, 9, 1.5)),
    k.R(15, 12, 6, 9, 1.5),
    k.A(6, 8, 18, 8, 6.5, 1),
    k.P(head),
  ];
};
const symmetry = (m: M): Prim[] => {
  const k = K(m);
  return [
    k.L(12, 2.5, 12, 21.5),
    ...body(
      k.P([[8.75, 4.5], [8.75, 19.5], [3, 16], [3, 8]], { closed: true, r: 1.25 }),
      k.P([[15.25, 4.5], [15.25, 19.5], [21, 16], [21, 8]], { closed: true, r: 1.25 }),
    ),
  ];
};
const fold = (m: M, inward: boolean): Prim[] => {
  const k = K(m);
  const arms = inward
    ? [k.L(2.5, 12, 8.5, 12), k.P([[5.75, 9.25], [8.5, 12], [5.75, 14.75]]), k.L(21.5, 12, 15.5, 12), k.P([[18.25, 9.25], [15.5, 12], [18.25, 14.75]])]
    : [k.L(8.5, 12, 2.5, 12), k.P([[5.25, 9.25], [2.5, 12], [5.25, 14.75]]), k.L(15.5, 12, 21.5, 12), k.P([[18.75, 9.25], [21.5, 12], [18.75, 14.75]])];
  return [...axis(k), ...arms];
};
const centerline = (m: M, inward: boolean): Prim[] => {
  const k = K(m);
  const tri = inward
    ? [k.P([[3, 6], [9, 12], [3, 18]], { closed: true, r: 1 }), k.P([[21, 6], [15, 12], [21, 18]], { closed: true, r: 1 })]
    : [k.P([[9, 6], [3, 12], [9, 18]], { closed: true, r: 1 }), k.P([[15, 6], [21, 12], [15, 18]], { closed: true, r: 1 })];
  return [k.L(12, 2.5, 12, 21.5), ...body(...tri)];
};

/* Guide points: drawn for the horizontal guide with the arrow below. */
const diamond = (k: ReturnType<typeof K>, x: number, y: number) =>
  k.P([[x, y - 3.75], [x + 3.75, y], [x, y + 3.75], [x - 3.75, y]], { closed: true, r: 0.75, role: 'body' });
const guide = (m: M, up: boolean): Prim[] => {
  const k = K(m);
  const gy = up ? 18 : 6;
  const arrow = up
    ? [k.L(12, 11.5, 12, 3), k.P([[8.5, 6.5], [12, 3], [15.5, 6.5]])]
    : [k.L(12, 12.5, 12, 21), k.P([[8.5, 17.5], [12, 21], [15.5, 17.5]])];
  return [k.L(2.5, gy, 6, gy), k.L(18, gy, 21.5, gy), diamond(k, 12, gy), ...arrow];
};

/* Fullscreen corners. */
const corners = (fn: (k: ReturnType<typeof K>) => Prim[]): Prim[] => [I, MX, MY, MXY].flatMap((m) => fn(K(m)));
const bracketOut = (k: ReturnType<typeof K>) => [k.P([[3, 8], [3, 3, 2.5], [8, 3]])];
const bracketIn = (k: ReturnType<typeof K>) => [k.P([[3, 7.5], [7.5, 7.5, 1.5], [7.5, 3]])];

/* Layers. */
const LAYER_TOP: Point[] = [[12, 3], [21, 8], [12, 13], [3, 8]];
const layers3 = (m: M): Prim[] => {
  const k = K(m);
  return [
    ...body(k.P(LAYER_TOP, { closed: true, r: 0.75 })),
    k.P([[3, 12], [12, 17, 0.75], [21, 12]]),
    k.P([[3, 16], [12, 21, 0.75], [21, 16]]),
  ];
};
const layers2 = (m: M): Prim[] => {
  const k = K(m);
  return [
    ...body(k.P([[12, 4.5], [21, 9.5], [12, 14.5], [3, 9.5]], { closed: true, r: 0.75 })),
    k.P([[3, 14.5], [12, 19.5, 0.75], [21, 14.5]]),
  ];
};
const slabs = (m: M): Prim[] => {
  const k = K(m);
  const slab = (y: number) => k.P([[12, y - 2.25], [20, y], [12, y + 2.25], [4, y]], { closed: true, r: 0.75 });
  return body(slab(4.75), slab(12), slab(19.25));
};
const layersBadged = (badge: Prim[]): Prim[] => [
  ...body(poly([[10.5, 3], [19, 7.5], [10.5, 12], [2, 7.5]], { closed: true, r: 0.75 })),
  poly([[2, 11.75], [10.5, 16.25, 0.75], [12.75, 15.06]]),
  poly([[2, 15.75], [10.5, 20.25, 0.75], [12, 19.46]]),
  ...badge,
];
const layerBottom = (): Prim[] => body(poly([[12, 13], [21, 17.25], [12, 21.5], [3, 17.25]], { closed: true, r: 0.75 }));
const dashPoly = (pts: [number, number][], n: number): Prim[] => {
  const out: Prim[] = [];
  for (let i = 0; i < pts.length - 1; i++) out.push(...k0.dash(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], n, 1.2));
  return out;
};

/* Lists. */
const listBadged = (badge: Prim[]): Prim[] => [line(3.5, 6, 20.5, 6), line(3.5, 12, 12, 12), line(3.5, 18, 12, 18), ...badge];
const filterBadged = (badge: Prim[]): Prim[] => [line(3, 6, 17, 6), line(5.5, 12, 14.5, 12), line(8, 18, 12, 18), ...badge];
const rowLines = (x: number): Prim[] => [line(x, 6, 20.5, 6), line(x, 12, 20.5, 12), line(x, 18, 20.5, 18)];
const tick = (y: number): Prim => poly([[3, y], [5, y + 2], [8.5, y - 2]]);
const pen = (): Prim[] => [poly([[14.75, 21.25], [15.25, 18.25], [19.25, 14.25], [21.75, 16.75], [17.75, 20.75]], { closed: true, r: 0.5 })];
const pin = (): Prim[] => [path('M18 21.5C16.2 19.8 15 18 15 15.5A3 3 0 0 1 21 15.5C21 18 19.8 19.8 18 21.5Z'), dot(18, 15.5)];
const sortBars = (m: M): Prim[] => {
  const k = K(m);
  return [k.L(3.5, 6, 13.5, 6), k.L(3.5, 12, 10.5, 12), k.L(3.5, 18, 7.5, 18), k.L(18, 4, 18, 20), k.P([[15, 17], [18, 20], [21, 17]])];
};

/* Grids with a badge in the bottom right cell. */
const grid2Badged = (badge: Prim[]): Prim[] => [
  ...plate(rect(3, 3, 18, 18, 3)),
  ...edge(poly([[12, 21], [3, 21, 3], [3, 3, 3], [21, 3, 3], [21, 12]])),
  line(12, 3, 12, 21),
  line(3, 12, 21, 12),
  ...badge,
];
const sq = (x: number, y: number) => rect(x, y, 4, 4, 1);
const squares = (all: boolean): Prim[] =>
  body(...[3, 10, 17].flatMap((y) => [3, 10, 17].filter((x) => all || x === 3 || y === 3).map((x) => sq(x, y))));
const circles = (all: boolean): Prim[] =>
  body(...[[7, 7], [17, 7], [7, 17], [17, 17]].filter(([x, y]) => all || x === 7 || y === 7).map(([x, y]) => circle(x, y, 3.5)));

/* Table column and row actions: drawn for a column added after; others mirror or swap. */
const ABOVE: M = (x, y) => [y, 24 - x];
const colTable = (k: ReturnType<typeof K>, dashed = false): Prim[] => [
  ...body(k.R(3, 3, 10.5, 18, 2.5)),
  ...(dashed ? k.dash(8.25, 7, 8.25, 17, 3) : [k.L(8.25, 3, 8.25, 21)]),
];
const colAction = (m: M, act: 'add' | 'remove' | 'move' | 'merge'): Prim[] => {
  const k = K(m);
  if (act === 'add') return [...colTable(k), k.L(19, 9.5, 19, 14.5), k.L(16.5, 12, 21.5, 12)];
  if (act === 'remove') return [...colTable(k), k.L(17, 10, 21, 14), k.L(21, 10, 17, 14)];
  if (act === 'move') return [...colTable(k), k.L(16, 12, 21.5, 12), k.P([[19, 9.5], [21.5, 12], [19, 14.5]])];
  return [...colTable(k, true), k.L(21.5, 12, 16, 12), k.P([[18.5, 9.5], [16, 12], [18.5, 14.5]])];
};
const tableLines = (): [number, number, number, number][] => [[3, 9, 21, 9], [3, 15, 21, 15], [12, 3, 12, 21]];

export const layout = defineIcons('layout', {
  'align-start-horizontal': { tags: ['top'], draw: alignEnd(MY) },
  'align-end-horizontal': { tags: ['bottom'], draw: alignEnd(I) },
  'align-center-horizontal': { tags: ['middle'], draw: alignCenter(I) },
  'align-start-vertical': { tags: ['left'], draw: alignEnd(TO_LEFT) },
  'align-end-vertical': { tags: ['right'], draw: alignEnd(SW) },
  'align-center-vertical': { tags: ['middle'], draw: alignCenter(SW) },
  'align-offset-bottom': { tags: ['spacing', 'margin'], draw: alignOffset(I) },
  'align-offset-top': { tags: ['spacing', 'margin'], draw: alignOffset(MY) },
  'align-offset-left': { tags: ['spacing', 'margin'], draw: alignOffset(TO_LEFT) },
  'align-offset-right': { tags: ['spacing', 'margin'], draw: alignOffset(SW) },
  'align-horizontal-distribute-start': { tags: ['spacing'], draw: distribute(I, 'start') },
  'align-horizontal-distribute-center': { tags: ['spacing'], draw: distribute(I, 'center') },
  'align-horizontal-distribute-end': { tags: ['spacing'], draw: distribute(I, 'end') },
  'align-vertical-distribute-start': { tags: ['spacing'], draw: distribute(SW, 'start') },
  'align-vertical-distribute-center': { tags: ['spacing'], draw: distribute(SW, 'center') },
  'align-vertical-distribute-end': { tags: ['spacing'], draw: distribute(SW, 'end') },
  'align-horizontal-justify-start': { tags: ['flex'], draw: justify(I, 'start') },
  'align-horizontal-justify-center': { tags: ['flex'], draw: justify(I, 'center') },
  'align-horizontal-justify-end': { tags: ['flex'], draw: justify(I, 'end') },
  'align-horizontal-space-around': { tags: ['flex'], draw: justify(I, 'around') },
  'align-horizontal-space-between': { tags: ['flex'], draw: justify(I, 'between') },
  'align-vertical-space-around': { tags: ['flex'], draw: justify(SW, 'around') },
  'align-vertical-space-between': { tags: ['flex'], draw: justify(SW, 'between') },

  'before-and-after': {
    tags: ['compare', 'slider'],
    draw: [
      ...frame(),
      line(12, 3, 12, 9),
      line(12, 15, 12, 21),
      circle(12, 12, 2.5),
      poly([[7.75, 10], [5.75, 12], [7.75, 14]]),
      poly([[16.25, 10], [18.25, 12], [16.25, 14]]),
    ],
  },
  blocks: {
    tags: ['apps', 'integrations'],
    draw: body(
      rect(3, 3, 8, 8, 2),
      rect(3, 13, 8, 8, 2),
      rect(13, 13, 8, 8, 2),
      poly([[17, 2.25], [21.75, 7], [17, 11.75], [12.25, 7]], { closed: true, r: 1.25 }),
    ),
  },
  'blocks-2': { tags: ['apps', 'stack'], draw: body(rect(8, 3, 8, 8, 2), rect(3, 13, 8, 8, 2), rect(13, 13, 8, 8, 2)) },

  'border-top': { tags: ['table', 'cell'], draw: borders({ top: true }) },
  'border-bottom': { tags: ['table', 'cell'], draw: borders({ bottom: true }) },
  'border-left': { tags: ['table', 'cell'], draw: borders({ left: true }) },
  'border-right': { tags: ['table', 'cell'], draw: borders({ right: true }) },
  'border-inside': { tags: ['table', 'cell'], draw: borders({ h: true, v: true }) },
  'border-inside-horizontal': { tags: ['table', 'cell'], draw: borders({ h: true }) },
  'border-inside-vertical': { tags: ['table', 'cell'], draw: borders({ v: true }) },

  'columns-2': { draw: [...frame(), line(12, 3, 12, 21)] },
  'columns-3': { draw: [...frame(), line(9, 3, 9, 21), line(15, 3, 15, 21)] },
  'columns-4': { draw: [...frame(), line(7.5, 3, 7.5, 21), line(12, 3, 12, 21), line(16.5, 3, 16.5, 21)] },
  'rows-2': { draw: [...frame(), line(3, 12, 21, 12)] },

  crop: { tags: ['trim', 'cut'], draw: [poly([[6.5, 2.5], [6.5, 17.5, 1], [21.5, 17.5]]), poly([[2.5, 6.5], [17.5, 6.5, 1], [17.5, 21.5]])] },
  'fit-width': {
    tags: ['stretch', 'resize'],
    draw: [line(3, 4, 3, 20), line(21, 4, 21, 20), line(7, 12, 17, 12), poly([[9.5, 9.5], [7, 12], [9.5, 14.5]]), poly([[14.5, 9.5], [17, 12], [14.5, 14.5]])],
  },
  'fit-height': {
    tags: ['stretch', 'resize'],
    draw: [line(4, 3, 20, 3), line(4, 21, 20, 21), line(12, 7, 12, 17), poly([[9.5, 9.5], [12, 7], [14.5, 9.5]]), poly([[9.5, 14.5], [12, 17], [14.5, 14.5]])],
  },

  'flip-horizontal': { tags: ['mirror'], draw: flip1(I) },
  'flip-vertical': { tags: ['mirror'], draw: flip1(SW) },
  'flip-2-horizontal': { tags: ['mirror'], draw: flip2(I) },
  'flip-2-vertical': { tags: ['mirror'], draw: flip2(SW) },
  'flip-3-horizontal': { tags: ['mirror'], draw: flip3(I) },
  'flip-3-vertical': { tags: ['mirror'], draw: flip3(SW) },
  'fold-horizontal': { tags: ['collapse'], draw: fold(I, true) },
  'fold-vertical': { tags: ['collapse'], draw: fold(SW, true) },
  'unfold-horizontal': { tags: ['expand'], draw: fold(I, false) },
  'unfold-vertical': { tags: ['expand'], draw: fold(SW, false) },
  'symmetry-horizontal': { tags: ['mirror'], draw: symmetry(I) },
  'symmetry-vertical': { tags: ['mirror'], draw: symmetry(SW) },
  'triangles-centerline-horizontal': { tags: ['split'], draw: centerline(I, false) },
  'triangles-centerline-vertical': { tags: ['split'], draw: centerline(SW, false) },
  'triangles-centerline-inward-horizontal': { tags: ['join'], draw: centerline(I, true) },
  'triangles-centerline-inward-vertical': { tags: ['join'], draw: centerline(SW, true) },

  fullscreen: { tags: ['expand'], draw: [...corners(bracketOut), ...body(rect(7.5, 7.5, 9, 9, 1.5))] },
  'fullscreen-2': { tags: ['expand'], draw: corners(bracketOut) },
  'fullscreen-exit': { tags: ['shrink'], draw: corners(bracketIn) },
  'fullscreen-exit-2': { tags: ['shrink'], draw: [...corners(bracketIn), ...body(rect(10, 10, 4, 4, 1))] },
  maximize: {
    draw: [
      poly([[14, 3.5], [20.5, 3.5], [20.5, 10]]),
      poly([[10, 20.5], [3.5, 20.5], [3.5, 14]]),
      line(20.5, 3.5, 14, 10),
      line(3.5, 20.5, 10, 14),
    ],
  },
  'maximize-2': { tags: ['expand'], draw: corners((k) => [k.P([[3.5, 9], [3.5, 3.5], [9, 3.5]]), k.L(3.5, 3.5, 9.5, 9.5)]) },
  minimize: {
    draw: [
      poly([[14, 3.5], [14, 10], [20.5, 10]]),
      poly([[10, 20.5], [10, 14], [3.5, 14]]),
      line(14, 10, 20.5, 3.5),
      line(10, 14, 3.5, 20.5),
    ],
  },
  'minimize-2': { tags: ['shrink'], draw: corners((k) => [k.P([[4, 9.5], [9.5, 9.5], [9.5, 4]]), k.L(9.5, 9.5, 3.5, 3.5)]) },

  'grid-2x2': { draw: [...frame(), line(12, 3, 12, 21), line(3, 12, 21, 12)] },
  'grid-2x2-check': { draw: grid2Badged(BADGE.check) },
  'grid-2x2-plus': { draw: grid2Badged(BADGE.plus) },
  'grid-2x2-x': { draw: grid2Badged(BADGE.x) },
  'grid-2x3': { draw: [...frame(), line(12, 3, 12, 21), line(3, 9, 21, 9), line(3, 15, 21, 15)] },
  'grid-3x2': { draw: [...frame(), line(9, 3, 9, 21), line(15, 3, 15, 21), line(3, 12, 21, 12)] },
  'grid-3x3': { draw: [...frame(), line(9, 3, 9, 21), line(15, 3, 15, 21), line(3, 9, 21, 9), line(3, 15, 21, 15)] },
  'grid-circles': { draw: circles(true) },
  'grid-circles-check': { draw: [...circles(false), ...BADGE.check] },
  'grid-circles-plus': { draw: [...circles(false), ...BADGE.plus] },
  'grid-circles-x': { draw: [...circles(false), ...BADGE.x] },
  'grid-squares': { draw: squares(true) },
  'grid-squares-check': { draw: [...squares(false), ...BADGE.check] },
  'grid-squares-plus': { draw: [...squares(false), ...BADGE.plus] },
  'grid-squares-x': { draw: [...squares(false), ...BADGE.x] },
  'grid-dots': { tags: ['apps'], draw: [5, 12, 19].flatMap((y) => [5, 12, 19].map((x) => dot(x, y))) },
  'grid-masonry': {
    tags: ['pinterest', 'gallery'],
    draw: [...frame(), line(9, 3, 9, 21), line(15, 3, 15, 21), line(3, 13.5, 9, 13.5), line(9, 8.5, 15, 8.5), line(15, 11, 21, 11), line(9, 15, 15, 15)],
  },

  group: {
    tags: ['combine'],
    draw: [...corners((k) => [k.P([[3, 7], [3, 3, 2], [7, 3]])]), ...body(rect(6.5, 6.5, 7.5, 6, 1.5), rect(10, 11.5, 7.5, 6, 1.5))],
  },
  ungroup: { tags: ['separate'], draw: body(rect(3, 3, 10, 7.5, 2), rect(11, 13.5, 10, 7.5, 2)) },

  guidepoint: { tags: ['anchor', 'marker'], draw: [line(2.5, 12, 6, 12), line(18, 12, 21.5, 12), diamond(k0, 12, 12)] },
  'guidepoint-arrow-down': { tags: ['anchor'], draw: guide(I, false) },
  'guidepoint-arrow-up': { tags: ['anchor'], draw: guide(I, true) },
  'guidepoint-vertical-arrow-right': { tags: ['anchor'], draw: guide(SW, false) },
  'guidepoint-vertical-arrow-left': { tags: ['anchor'], draw: guide(SW, true) },

  layers: {
    draw: [
      ...body(poly([[12, 3], [21, 8], [12, 13], [3, 8]], { closed: true, r: 0.75 })),
      poly([[3, 12], [12, 17, 0.75], [21, 12]]),
      poly([[3, 16], [12, 21, 0.75], [21, 16]]),
    ],
  },
  'layers-horizontal': { draw: layers3(SW) },
  'layers-2': { draw: layers2(I) },
  'layers-2-horizontal': { draw: layers2(SW) },
  'layers-3': { tags: ['stack', 'levels'], draw: slabs(I) },
  'layers-3-horizontal': { tags: ['stack', 'levels'], draw: slabs(SW) },
  'layers-plus': { draw: layersBadged(BADGE.plus) },
  'layers-minus': { draw: layersBadged(BADGE.minus) },
  'layers-x': { draw: layersBadged(BADGE.x) },
  'layers-check': { draw: layersBadged(BADGE.check) },
  'layers-arrow-up': { tags: ['bring forward'], draw: layersBadged(BADGE.up) },
  'layers-arrow-down': { tags: ['send backward'], draw: layersBadged(BADGE.down) },
  'layers-dashed': {
    draw: [
      ...body(poly(LAYER_TOP, { closed: true, r: 0.75 })),
      ...dashPoly([[3, 12], [12, 17], [21, 12]], 3),
      ...dashPoly([[3, 16], [12, 21], [21, 16]], 3),
    ],
  },
  'layers-merge': {
    tags: ['flatten', 'combine'],
    draw: [poly([[6.5, 2.5], [12, 6.5, 1], [17.5, 2.5]]), line(12, 6.5, 12, 9.5), ...layerBottom()],
  },
  'layer-arrow-up': { tags: ['bring forward'], draw: [line(12, 9.5, 12, 2.5), poly([[8.5, 6], [12, 2.5], [15.5, 6]]), ...layerBottom()] },
  'layer-arrow-down': { tags: ['send backward'], draw: [line(12, 2.5, 12, 9.5), poly([[8.5, 6], [12, 9.5], [15.5, 6]]), ...layerBottom()] },
  'layer-boxes': {
    tags: ['stack', 'cards'],
    draw: [
      poly([[9, 6], [9, 3, 2], [21, 3, 2], [21, 15], [18, 15]]),
      poly([[6, 9], [6, 6, 2], [18, 6, 2], [18, 18], [15, 18]]),
      ...body(rect(3, 9, 12, 12, 2)),
    ],
  },
  'layer-mask': { tags: ['photoshop'], draw: [...body(rect(3, 4.5, 18, 15, 3)), circle(12, 12, 4)] },
  'layer-mask-off': { tags: ['photoshop'], draw: [...offRect(3, 4.5, 18, 15, 3), ...offCircle(12, 12, 4), slash()] },

  'layout-bento': { tags: ['dashboard'], draw: body(rect(3, 3, 10.5, 9, 2), rect(16.5, 3, 4.5, 9, 2), rect(3, 15, 4.5, 6, 2), rect(10.5, 15, 10.5, 6, 2)) },
  'layout-columns': { draw: body(rect(3, 3, 7.5, 18, 2), rect(13.5, 3, 7.5, 18, 2)) },
  'layout-dashboard': { draw: body(rect(3, 3, 7.5, 9, 2), rect(13.5, 3, 7.5, 5, 2), rect(13.5, 11, 7.5, 10, 2), rect(3, 15, 7.5, 6, 2)) },
  'layout-dashboard-plus': { draw: [...body(rect(3, 3, 7.5, 9, 2), rect(13.5, 3, 7.5, 9, 2), rect(3, 15, 7.5, 6, 2)), ...BADGE.plus] },
  'layout-grid': {
    draw: body(rect(3, 3, 7.5, 7.5, 2), rect(13.5, 3, 7.5, 7.5, 2), rect(3, 13.5, 7.5, 7.5, 2), rect(13.5, 13.5, 7.5, 7.5, 2)),
  },
  'layout-template': { draw: body(rect(3, 3, 18, 7.5, 2), rect(3, 13.5, 9, 7.5, 2), rect(15, 13.5, 6, 7.5, 2)) },

  list: {
    draw: [line(9, 6, 20.5, 6), line(9, 12, 20.5, 12), line(9, 18, 20.5, 18), dot(4.25, 6), dot(4.25, 12), dot(4.25, 18)],
  },
  'list-bullet-indent': { tags: ['nested'], draw: [dot(4.25, 6), line(8, 6, 20.5, 6), dot(9, 12), line(12.75, 12, 20.5, 12), dot(9, 18), line(12.75, 18, 20.5, 18)] },
  'list-check': { tags: ['done'], draw: listBadged(BADGE.check) },
  'list-checks': { tags: ['tasks', 'done'], draw: [tick(6), tick(12), tick(18), ...rowLines(12)] },
  'list-collapse': {
    tags: ['fold'],
    draw: [poly([[3, 5], [5.75, 7.75], [8.5, 5]]), poly([[3, 19], [5.75, 16.25], [8.5, 19]]), ...rowLines(12)],
  },
  'list-collapse-horizontal': {
    tags: ['fold'],
    draw: [poly([[3, 9], [5.75, 12], [3, 15]]), poly([[21, 9], [18.25, 12], [21, 15]]), line(9.5, 7, 14.5, 7), line(9.5, 12, 14.5, 12), line(9.5, 17, 14.5, 17)],
  },
  'list-filter': { tags: ['funnel'], draw: [line(3.5, 6, 20.5, 6), line(6.5, 12, 17.5, 12), line(9.5, 18, 14.5, 18)] },
  'list-filter-plus': { tags: ['funnel'], draw: filterBadged(BADGE.plus) },
  'list-filter-x': { tags: ['funnel', 'clear'], draw: filterBadged(BADGE.x) },
  'list-indent-increase': { tags: ['tab'], draw: [poly([[3.5, 8.5], [7, 12], [3.5, 15.5]]), ...rowLines(11)] },
  'list-indent-decrease': { tags: ['outdent'], draw: [poly([[7, 8.5], [3.5, 12], [7, 15.5]]), ...rowLines(11)] },
  'list-minus': { tags: ['remove'], draw: listBadged(BADGE.minus) },
  'list-plus': { tags: ['add'], draw: listBadged(BADGE.plus) },
  'list-x': { tags: ['remove', 'clear'], draw: listBadged(BADGE.x) },
  'list-pen': { tags: ['edit'], draw: listBadged(pen()) },
  'list-pin': { tags: ['location'], draw: listBadged(pin()) },
  'list-nested': {
    tags: ['tree', 'hierarchy'],
    draw: [line(3.5, 6, 20.5, 6), poly([[6, 9], [6, 18, 2], [10, 18]]), line(6, 12, 10, 12), line(13, 12, 20.5, 12), line(13, 18, 20.5, 18)],
  },
  'list-ordered': {
    tags: ['numbered'],
    draw: [
      poly([[3.5, 5], [5.5, 3.5], [5.5, 8.5]]),
      line(3.75, 8.5, 7.25, 8.5),
      path('M3.75 16.25A1.75 1.75 0 1 1 6.84 17.37L3.5 20.5H7.5'),
      ...rowLines(11),
    ],
  },
  'list-sort': { tags: ['order', 'descending'], draw: sortBars(I) },
  'list-sort-horizontal': { tags: ['order'], draw: sortBars(TO_BOTTOM) },
  'list-todo': {
    tags: ['tasks', 'checklist'],
    draw: [tick(6.5), rect(3, 13.5, 6, 6, 1.5), line(12, 6.5, 20.5, 6.5), line(12, 16.5, 20.5, 16.5)],
  },
  'list-todo-circle': {
    tags: ['tasks', 'checklist'],
    draw: [tick(6.5), circle(6, 16.5, 3), line(12, 6.5, 20.5, 6.5), line(12, 16.5, 20.5, 16.5)],
  },
  menu: { draw: [line(3.5, 6, 20.5, 6), line(3.5, 12, 20.5, 12), line(3.5, 18, 20.5, 18)] },
  mount: { tags: ['hang', 'picture', 'frame'], draw: [poly([[7, 10], [12, 4.5, 0.5], [17, 10]]), dot(12, 4.5), ...body(rect(3, 10, 18, 11, 2.5))] },

  'panel-left': { tags: ['sidebar'], draw: [...body(rect(3, 3, 18, 18, 3)), line(9, 3, 9, 21)] },
  'panel-left-close': { tags: ['sidebar', 'collapse'], draw: panel(I, 'close') },
  'panel-left-open': { tags: ['sidebar', 'expand'], draw: panel(I, 'open') },
  'panel-left-dashed': { tags: ['sidebar'], draw: panel(I, '', true) },
  'panel-left-close-dashed': { tags: ['sidebar', 'collapse'], draw: panel(I, 'close', true) },
  'panel-left-open-dashed': { tags: ['sidebar', 'expand'], draw: panel(I, 'open', true) },
  'panel-right': { tags: ['sidebar'], draw: panel(MX, '') },
  'panel-right-close': { tags: ['sidebar', 'collapse'], draw: panel(MX, 'close') },
  'panel-right-open': { tags: ['sidebar', 'expand'], draw: panel(MX, 'open') },
  'panel-right-dashed': { tags: ['sidebar'], draw: panel(MX, '', true) },
  'panel-right-close-dashed': { tags: ['sidebar', 'collapse'], draw: panel(MX, 'close', true) },
  'panel-right-open-dashed': { tags: ['sidebar', 'expand'], draw: panel(MX, 'open', true) },
  'panel-top': { tags: ['header'], draw: panel(SW, '') },
  'panel-top-close': { tags: ['header', 'collapse'], draw: panel(SW, 'close') },
  'panel-top-open': { tags: ['header', 'expand'], draw: panel(SW, 'open') },
  'panel-top-dashed': { tags: ['header'], draw: panel(SW, '', true) },
  'panel-top-close-dashed': { tags: ['header', 'collapse'], draw: panel(SW, 'close', true) },
  'panel-top-open-dashed': { tags: ['header', 'expand'], draw: panel(SW, 'open', true) },
  'panel-bottom': { tags: ['footer'], draw: panel(TO_BOTTOM, '') },
  'panel-bottom-close': { tags: ['footer', 'collapse'], draw: panel(TO_BOTTOM, 'close') },
  'panel-bottom-open': { tags: ['footer', 'expand'], draw: panel(TO_BOTTOM, 'open') },
  'panel-bottom-dashed': { tags: ['footer'], draw: panel(TO_BOTTOM, '', true) },
  'panel-bottom-close-dashed': { tags: ['footer', 'collapse'], draw: panel(TO_BOTTOM, 'close', true) },
  'panel-bottom-open-dashed': { tags: ['footer', 'expand'], draw: panel(TO_BOTTOM, 'open', true) },
  'panels-left-bottom': { draw: [...frame(), line(9, 3, 9, 21), line(9, 15, 21, 15)] },
  'panels-right-bottom': { draw: [...frame(), line(15, 3, 15, 21), line(3, 15, 15, 15)] },
  'panels-top-left': { draw: [...frame(), line(3, 9, 21, 9), line(9, 9, 9, 21)] },

  perspective: { tags: ['3d', 'skew'], draw: body(poly([[4, 4], [20, 7.5], [20, 16.5], [4, 20]], { closed: true, r: 2 })) },
  'separator-horizontal': {
    tags: ['divider', 'split'],
    draw: [line(3, 12, 21, 12), line(12, 9, 12, 3.5), poly([[9, 6.5], [12, 3.5], [15, 6.5]]), line(12, 15, 12, 20.5), poly([[9, 17.5], [12, 20.5], [15, 17.5]])],
  },

  table: { tags: ['grid', 'spreadsheet'], draw: [...frame(), ...tableLines().map(([a, b, c, d]) => line(a, b, c, d))] },
  'table-off': { draw: [...offRect(3, 3, 18, 18, 3), ...tableLines().flatMap(([a, b, c, d]) => clipLine(a, b, c, d)), slash()] },
  'table-rows': { draw: [...frame(), line(3, 9, 21, 9), line(3, 15, 21, 15)] },
  'table-cells-rows': { draw: [...frame(), line(3, 9, 21, 9), line(3, 15, 21, 15), line(9, 3, 9, 21)] },
  'table-cells-merge': { draw: [...frame(), line(3, 9, 21, 9), line(3, 15, 21, 15), line(12, 3, 12, 9), line(12, 15, 12, 21)] },
  'table-cells-split': { draw: [...frame(), line(3, 9, 21, 9), line(3, 15, 21, 15), line(12, 9, 12, 15)] },
  'table-columns-add-after': { draw: colAction(I, 'add') },
  'table-columns-add-before': { draw: colAction(MX, 'add') },
  'table-columns-remove-after': { draw: colAction(I, 'remove') },
  'table-columns-remove-before': { draw: colAction(MX, 'remove') },
  'table-columns-move-after': { draw: colAction(I, 'move') },
  'table-columns-move-before': { draw: colAction(MX, 'move') },
  'table-columns-merge-next': { draw: colAction(I, 'merge') },
  'table-columns-merge-previous': { draw: colAction(MX, 'merge') },
  'table-rows-add-below': { draw: colAction(SW, 'add') },
  'table-rows-add-above': { draw: colAction(ABOVE, 'add') },
  'table-rows-remove-below': { draw: colAction(SW, 'remove') },
  'table-rows-remove-above': { draw: colAction(ABOVE, 'remove') },
  'table-rows-move-down': { draw: colAction(SW, 'move') },
  'table-rows-move-up': { draw: colAction(ABOVE, 'move') },
  'table-rows-merge-next': { draw: colAction(SW, 'merge') },
  'table-rows-merge-previous': { draw: colAction(ABOVE, 'merge') },
  'table-pivot': {
    tags: ['transpose'],
    draw: [
      ...frame(),
      line(3, 8, 21, 8),
      line(8, 3, 8, 21),
      poly([[11.5, 13], [16.5, 13, 2], [16.5, 18]]),
      poly([[13.5, 11], [11.5, 13], [13.5, 15]]),
      poly([[14.5, 16], [16.5, 18], [18.5, 16]]),
    ],
  },
  'table-tree': {
    tags: ['hierarchy'],
    draw: [...frame(), line(3, 9, 21, 9), poly([[7, 9], [7, 17, 1.5], [10, 17]]), line(7, 13, 10, 13), line(13, 13, 17.5, 13), line(13, 17, 17.5, 17)],
  },

  'align-vertical-justify-center': {
    tags: ['flex', 'middle'],
    draw: [line(2.5, 12, 21.5, 12), ...body(rect(5, 3, 14, 6, 1.5), rect(7, 15, 10, 6, 1.5))],
  },
  'bring-to-front': {
    tags: ['arrange', 'order', 'raise'],
    draw: [
      poly([[11, 5.75], [11, 3, 1.5], [3, 3, 1.5], [3, 11, 1.5], [5.75, 11]]),
      poly([[13, 18.25], [13, 21, 1.5], [21, 21, 1.5], [21, 13, 1.5], [18.25, 13]]),
      ...body(rect(8, 8, 8, 8, 1.5)),
    ],
  },
  'send-to-back': {
    tags: ['arrange', 'order', 'lower'],
    draw: [
      ...body(rect(2.5, 2.5, 7, 7, 1.5), rect(14.5, 14.5, 7, 7, 1.5)),
      poly([[14.75, 6], [18, 6, 1.5], [18, 9.25]]),
      poly([[9.25, 18], [6, 18, 1.5], [6, 14.75]]),
    ],
  },
  expand: {
    tags: ['enlarge', 'grow'],
    draw: [
      ...corners((k) => [k.P([[3.5, 8], [3.5, 3.5], [8, 3.5]]), k.L(3.5, 3.5, 8.75, 8.75)]),
      ...body(rect(10.5, 10.5, 3, 3, 0.75)),
    ],
  },
  shrink: {
    tags: ['reduce', 'collapse'],
    draw: [
      ...corners((k) => [k.P([[8, 4.5], [8, 8], [4.5, 8]]), k.L(8, 8, 3.5, 3.5)]),
      ...body(rect(10.5, 10.5, 3, 3, 0.75)),
    ],
  },
  'layout-list': {
    tags: ['rows', 'items'],
    draw: [
      ...body(rect(3, 3, 7, 7, 1.5), rect(3, 14, 7, 7, 1.5)),
      line(13.5, 4.5, 21, 4.5), line(13.5, 8.5, 21, 8.5),
      line(13.5, 15.5, 21, 15.5), line(13.5, 19.5, 21, 19.5),
    ],
  },
  'list-tree': {
    tags: ['hierarchy', 'outline'],
    draw: [
      line(8.5, 5, 20.5, 5),
      poly([[4, 3.5], [4, 19, 2], [9, 19]]),
      line(4, 12, 9, 12),
      line(12.5, 12, 20.5, 12),
      line(12.5, 19, 20.5, 19),
    ],
  },
  'rows-3': { tags: ['table'], draw: [...frame(), line(3, 9, 21, 9), line(3, 15, 21, 15)] },
  'square-stack': {
    tags: ['copies', 'cards'],
    draw: [
      poly([[5.25, 12], [3, 12, 2], [3, 3, 2], [12, 3, 2], [12, 5.25]]),
      poly([[9.75, 16.5], [7.5, 16.5, 2], [7.5, 7.5, 2], [16.5, 7.5, 2], [16.5, 9.75]]),
      ...body(rect(12, 12, 9, 9, 2)),
    ],
  },
});

function borders(on: { top?: boolean; bottom?: boolean; left?: boolean; right?: boolean; h?: boolean; v?: boolean }): Prim[] {
  const out: Prim[] = [];
  const at = [3, 7.5, 12, 16.5, 21];
  const seen = new Set<string>();
  const solid = (x: number, y: number) =>
    (on.top && y === 3) || (on.bottom && y === 21) || (on.left && x === 3) || (on.right && x === 21) || (on.h && y === 12) || (on.v && x === 12);
  if (on.top) out.push(line(3, 3, 21, 3));
  if (on.bottom) out.push(line(3, 21, 21, 21));
  if (on.left) out.push(line(3, 3, 3, 21));
  if (on.right) out.push(line(21, 3, 21, 21));
  if (on.h) out.push(line(3, 12, 21, 12));
  if (on.v) out.push(line(12, 3, 12, 21));
  for (const y of at)
    for (const x of at) {
      const onLine = x === 3 || x === 21 || y === 3 || y === 21 || x === 12 || y === 12;
      const key = `${x},${y}`;
      if (!onLine || seen.has(key) || solid(x, y)) continue;
      seen.add(key);
      out.push(dot(x, y));
    }
  return out;
}
