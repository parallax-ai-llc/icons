import { body, circle, dacos, dcos, defineIcons, dot, dsin, edge, line, path, plate, poly, rect, type Point, type Prim } from '../core.ts';

const GAP = 2.75;
const slash = () => line(3.5, 3.5, 20.5, 20.5);
const dd = (p: Point) => (p[0] - p[1]) / Math.SQRT2;

function cutPts(pts: Point[], closed: boolean): Point[][] | null {
  const n = pts.length;
  const segs = closed ? n : n - 1;
  const keep = (p: Point) => Math.abs(dd(p)) >= GAP;
  const runs: Point[][] = [];
  let cur: Point[] = [];
  let crossed = false;
  if (keep(pts[0])) cur.push(pts[0]);
  for (let i = 0; i < segs; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const fa = dd(a);
    const fb = dd(b);
    const ts: number[] = [];
    for (const g of [GAP, -GAP]) if ((fa - g) * (fb - g) < 0) ts.push((g - fa) / (fb - fa));
    ts.sort((x, y) => x - y);
    for (const t of ts) {
      crossed = true;
      const p: Point = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
      if (cur.length) {
        cur.push(p);
        runs.push(cur);
        cur = [];
      } else cur = [p];
    }
    if (keep(b) && !(closed && i === segs - 1)) cur.push(b);
  }
  if (!crossed) return null;
  if (closed && keep(pts[0]) && runs.length) runs[0] = [...cur, ...runs[0]];
  else if (cur.length > 1) runs.push(cur);
  return runs.filter((r) => r.length > 1);
}

function off(shapes: { pts: Point[]; closed?: boolean; body?: boolean; plate?: Prim }[]): Prim[] {
  const out: Prim[] = [];
  for (const s of shapes) {
    const runs = cutPts(s.pts, !!s.closed);
    if (!runs) out.push(poly(s.pts, { closed: s.closed, role: s.body ? 'body' : 'detail' }));
    else {
      if (s.body) out.push(...plate(s.plate ?? poly(s.pts, { closed: s.closed })), ...edge(...runs.map((r) => poly(r))));
      else for (const r of runs) out.push(poly(r));
    }
  }
  return [...out, slash()];
}

function offCircle(cx: number, cy: number, r: number): Prim[] {
  const k = (cx - cy) / Math.SQRT2;
  const deg = Math.PI / 180;
  const arcs: [number, number][] = [];
  const c1 = (GAP - k) / r;
  const c2 = (-GAP - k) / r;
  if (c1 < 1) {
    const f1 = dacos(Math.max(-1, c1));
    arcs.push([-f1, f1]);
  }
  if (c2 > -1) {
    const f2 = dacos(Math.min(1, c2));
    arcs.push([f2, 2 * Math.PI - f2]);
  }
  return arcs.map(([a, b]) => {
    const p = (t: number) => `${(cx + r * dcos(t - 45 * deg)).toFixed(3)} ${(cy + r * dsin(t - 45 * deg)).toFixed(3)}`;
    return path(`M${p(a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b)}`);
  });
}

const rectPts = (x: number, y: number, w: number, h: number, r: number): Point[] => [
  [x, y, r], [x + w, y, r], [x + w, y + h, r], [x, y + h, r],
];

const steam = (x: number, t: number, b: number) =>
  path(`M${x} ${b}C${x - 1.25} ${b - 1.25} ${x + 1.25} ${t + 1.25} ${x} ${t}`);

const bubble = (cx: number, cy: number, r: number) => circle(cx, cy, r);

const pumpBottle = (dx: number, dy: number): Prim[] => [
  ...body(rect(3.5 + dx, 11 + dy, 10, 10.5, 2.5)),
  rect(6.5 + dx, 8.5 + dy, 4, 2.5, 0.75),
  line(8.5 + dx, 8.5 + dy, 8.5 + dx, 5 + dy),
  poly([[6.5 + dx, 5 + dy], [13 + dx, 5 + dy, 1], [14.5 + dx, 6.5 + dy]]),
];

const sofaArms = (l: number, r: number): Prim[] =>
  body(poly([[l, 18, 1.5], [l, 10.5, 1.5], [l + 3, 10.5, 1.5], [l + 3, 14], [r - 3, 14], [r - 3, 10.5, 1.5], [r, 10.5, 1.5], [r, 18, 1.5]], { closed: true }));

const ovenOuter = rectPts(3, 3, 18, 18, 3);
const ovenWindow = rectPts(7, 12, 10, 6, 1.5);
const washerOuter = rectPts(3.5, 2.5, 17, 19, 2.5);

const bedDouble = (l: number, r: number, pillows: number[]): Prim[] => [
  ...body(rect(l, 11, r - l, 6.5, 2), ...pillows.map((x) => rect(x, 7.5, 4.5, 3.5, 1.25))),
  poly([[l + 1.5, 11], [l + 1.5, 5, 2], [r - 1.5, 5, 2], [r - 1.5, 11]]),
  line(l + 1.5, 17.5, l + 1.5, 20),
  line(r - 1.5, 17.5, r - 1.5, 20),
];

const windowFrame = () => body(rect(3.5, 3.5, 17, 17, 2));
const wideFrame = () => body(rect(2.5, 5, 19, 14, 2));

export const home = defineIcons('home', {
  'air-vent': {
    tags: ['air conditioner', 'ventilation', 'cooling'],
    draw: [
      ...body(rect(3, 3, 18, 8, 2)),
      line(6.5, 7.5, 17.5, 7.5),
      path('M8 14.5C8 16.5 6.5 17.5 6.5 20'),
      line(12, 14.5, 12, 20.5),
      path('M16 14.5C16 16.5 17.5 17.5 17.5 20'),
    ],
  },
  armchair: {
    tags: ['seat', 'furniture'],
    draw: [
      poly([[5.5, 10.5], [5.5, 6, 2.5], [18.5, 6, 2.5], [18.5, 10.5]]),
      ...sofaArms(4, 20),
      line(6.5, 18, 6.5, 20.5),
      line(17.5, 18, 17.5, 20.5),
    ],
  },
  bath: {
    tags: ['bathtub', 'bathroom'],
    draw: [
      ...body(path('M3 12H21V14A5 5 0 0 1 16 19H8A5 5 0 0 1 3 14Z', { sharp: 'M3 12H21V19H3Z' })),
      path('M6 12V5.5A2 2 0 0 1 10 5.5V6.5', { sharp: 'M6 12V3.5H10V6.5' }),
      line(7, 19, 6, 21),
      line(17, 19, 18, 21),
    ],
  },
  bed: {
    tags: ['sleep', 'bedroom', 'hotel'],
    draw: [
      ...body(path('M3 12H19A2 2 0 0 1 21 14V17.5H3Z', { sharp: 'M3 12H21V17.5H3Z' }), rect(6, 8, 5.5, 4, 1.5)),
      line(3, 4.5, 3, 12),
      line(3, 17.5, 3, 20),
      line(21, 17.5, 21, 20),
    ],
  },
  'bed-bunk': {
    tags: ['dorm', 'hostel', 'sleep'],
    draw: [
      ...body(rect(4, 7.5, 16, 3, 1), rect(4, 16.5, 16, 3, 1), rect(6.5, 4.5, 4.5, 3, 1), rect(6.5, 13.5, 4.5, 3, 1)),
      ...[4, 20].flatMap((x) => [line(x, 2.5, x, 7.5), line(x, 10.5, x, 16.5), line(x, 19.5, x, 21.5)]),
    ],
  },
  'bed-double': { tags: ['sleep', 'hotel', 'room'], draw: bedDouble(3, 21, [6.5, 13]) },
  'bed-single': { tags: ['sleep', 'hotel', 'room'], draw: bedDouble(5, 19, [9.75]) },
  blinds: {
    tags: ['shades', 'window'],
    draw: [
      ...body(rect(3.5, 3, 17, 13.5, 1.5)),
      line(3.5, 7.5, 20.5, 7.5),
      line(3.5, 12, 20.5, 12),
      line(8, 16.5, 8, 19),
      circle(8, 20.25, 1.25),
    ],
  },
  'bottle-pump': {
    tags: ['lotion', 'soap', 'shampoo'],
    draw: [
      ...body(rect(6.5, 10.5, 11, 11, 2.5)),
      rect(9.75, 8, 4.5, 2.5, 0.75),
      line(12, 8, 12, 4.5),
      poly([[9.5, 4.5], [16, 4.5, 1], [17.5, 6]]),
      line(9.5, 15, 14.5, 15),
    ],
  },
  'brick-wall': {
    tags: ['firewall', 'masonry'],
    draw: [
      ...body(rect(3, 4, 18, 16, 2)),
      line(3, 9.33, 21, 9.33),
      line(3, 14.67, 21, 14.67),
      line(12, 4, 12, 9.33),
      line(7.5, 9.33, 7.5, 14.67),
      line(16.5, 9.33, 16.5, 14.67),
      line(12, 14.67, 12, 20),
    ],
  },
  bubbles: {
    tags: ['foam', 'fizz'],
    draw: [...body(bubble(8.5, 15.5, 5)), bubble(16.5, 7.5, 3.5), bubble(18, 16.5, 2), bubble(8.5, 5, 1.75)],
  },
  'soap-bubbles': {
    tags: ['clean', 'wash', 'foam'],
    draw: [
      ...body(bubble(9, 13, 6)),
      path('M5.43 11.7A3.8 3.8 0 0 1 7.7 9.43'),
      bubble(18, 6, 3),
      bubble(18.5, 18.5, 2.5),
    ],
  },
  couch: {
    tags: ['lounge', 'living room', 'furniture'],
    draw: [
      ...body(rect(2.5, 13, 19, 5.5, 2), rect(4, 7, 6.75, 6, 2), rect(13.25, 7, 6.75, 6, 2)),
      line(5, 18.5, 4.5, 20.5),
      line(19, 18.5, 19.5, 20.5),
    ],
  },
  curtains: {
    tags: ['drapes', 'window', 'closed'],
    draw: [
      line(2.5, 3.5, 4.5, 3.5),
      line(19.5, 3.5, 21.5, 3.5),
      ...body(poly([[4.5, 3.5], [19.5, 3.5], [19.5, 20.5, 1], [4.5, 20.5, 1]], { closed: true })),
      line(12, 3.5, 12, 20.5),
      line(8.25, 7, 8.25, 17),
      line(15.75, 7, 15.75, 17),
    ],
  },
  'curtains-open': {
    tags: ['drapes', 'window'],
    draw: [
      line(2.5, 3.5, 3.5, 3.5),
      line(9, 3.5, 15, 3.5),
      line(20.5, 3.5, 21.5, 3.5),
      ...body(
        poly([[3.5, 3.5], [9, 3.5, 1], [6.5, 12, 1.5], [9, 20.5, 1], [3.5, 20.5, 1]], { closed: true }),
        poly([[20.5, 3.5], [15, 3.5, 1], [17.5, 12, 1.5], [15, 20.5, 1], [20.5, 20.5, 1]], { closed: true }),
      ),
    ],
  },
  desk: {
    tags: ['table', 'workspace', 'furniture'],
    draw: [
      ...body(rect(2.5, 6, 19, 3, 1), rect(14, 9, 6, 11.5, 1)),
      line(5, 9, 5, 20.5),
      line(14, 14.5, 20, 14.5),
      line(16, 11.75, 18, 11.75),
      line(16, 17.5, 18, 17.5),
    ],
  },
  'desk-office': {
    tags: ['workstation', 'computer', 'workspace'],
    draw: [
      ...body(rect(6, 3, 12, 8, 1.5)),
      line(12, 11, 12, 13.5),
      line(2.5, 13.5, 21.5, 13.5),
      line(4.5, 13.5, 4.5, 20.5),
      line(19.5, 13.5, 19.5, 20.5),
    ],
  },
  door: {
    tags: ['entrance', 'exit'],
    draw: [
      ...body(poly([[6, 21.5], [6, 2.5, 2], [18, 2.5, 2], [18, 21.5]], { closed: true })),
      line(3, 21.5, 6, 21.5),
      line(18, 21.5, 21, 21.5),
      dot(15, 12.5),
    ],
  },
  'door-open': {
    tags: ['entrance', 'exit', 'enter'],
    draw: [
      poly([[7, 3], [19, 3, 1.5], [19, 21.5]]),
      ...body(poly([[7, 3, 1], [13.5, 5.5, 1], [13.5, 21.5], [7, 21.5]], { closed: true })),
      line(3, 21.5, 7, 21.5),
      line(13.5, 21.5, 21, 21.5),
      dot(11.25, 13.5),
    ],
  },
  'electric-kettle': {
    tags: ['boil', 'water', 'kitchen'],
    draw: [
      ...body(poly([[6.5, 5.5, 1.5], [15.5, 5.5, 1.5], [17, 18, 1], [5, 18, 1]], { closed: true }), rect(4, 18, 14, 3, 1)),
      path('M16 8H18.5A2 2 0 0 1 20.5 10V13.5A2 2 0 0 1 18.5 15.5H16.6', { sharp: 'M16 8H20.5V15.5H16.6' }),
      line(6.3, 8, 3.5, 6.5),
      line(11, 5.5, 11, 3.5),
      line(9.5, 3.5, 12.5, 3.5),
    ],
  },
  elevator: {
    tags: ['lift'],
    draw: [...body(rect(3, 3, 18, 18, 3)), poly([[8, 10], [12, 6.5], [16, 10]]), poly([[8, 14], [12, 17.5], [16, 14]])],
  },
  escalator: {
    tags: ['moving stairs', 'mall'],
    draw: body(
      poly([[2.5, 16, 1], [5.5, 16, 1.5], [15.5, 4, 1.5], [21.5, 4, 1], [21.5, 8.5, 1], [18, 8.5, 1.5], [8, 20.5, 1.5], [2.5, 20.5, 1]], {
        closed: true,
      }),
    ),
  },
  garage: {
    tags: ['parking', 'car'],
    draw: [
      ...body(poly([[2.5, 9.5, 1], [12, 3.5, 1], [21.5, 9.5, 1], [21.5, 21, 1.5], [2.5, 21, 1.5]], { closed: true })),
      poly([[6, 21], [6, 12.5, 1], [18, 12.5, 1], [18, 21]]),
      line(6, 15.5, 18, 15.5),
      line(6, 18.5, 18, 18.5),
    ],
  },
  'garage-open': {
    tags: ['parking', 'car'],
    draw: [
      ...body(poly([[2.5, 9.5, 1], [12, 3.5, 1], [21.5, 9.5, 1], [21.5, 21, 1.5], [2.5, 21, 1.5]], { closed: true })),
      poly([[6, 21], [6, 12.5, 1], [18, 12.5, 1], [18, 21]]),
      line(6, 15, 18, 15),
      line(12, 20.5, 12, 17.5),
      poly([[10.25, 19.25], [12, 17.5], [13.75, 19.25]]),
    ],
  },
  'hair-dryer': {
    tags: ['blow dryer', 'salon'],
    draw: [
      ...body(rect(3, 4.5, 14, 8, 4)),
      circle(7, 8.5, 1.5),
      poly([[17, 6.5], [21, 6], [21, 11], [17, 10.5]]),
      poly([[8, 12.5], [9, 20.5, 1.5], [12, 20.5, 1.5], [12.5, 12.5]]),
    ],
  },
  heater: {
    tags: ['radiator', 'heating', 'warm'],
    draw: [
      ...body(rect(3.5, 4, 4, 15, 2), rect(10, 4, 4, 15, 2), rect(16.5, 4, 4, 15, 2)),
      line(7.5, 8, 10, 8),
      line(14, 8, 16.5, 8),
      line(7.5, 15, 10, 15),
      line(14, 15, 16.5, 15),
      line(5.5, 19, 5.5, 21),
      line(18.5, 19, 18.5, 21),
    ],
  },
  'hot-tub': {
    tags: ['jacuzzi', 'spa', 'bath'],
    draw: [
      ...body(path('M3 11.5H21V15.5A4.5 4.5 0 0 1 16.5 20H7.5A4.5 4.5 0 0 1 3 15.5Z', { sharp: 'M3 11.5H21V20H3Z' })),
      steam(8, 3.5, 8.5),
      steam(12, 3.5, 8.5),
      steam(16, 3.5, 8.5),
      dot(9, 15.5),
      dot(12.5, 16.5),
      dot(15.5, 14.75),
    ],
  },
  lamp: {
    tags: ['light', 'table lamp'],
    draw: [
      ...body(poly([[8, 4, 1], [16, 4, 1], [18.5, 12.5, 1], [5.5, 12.5, 1]], { closed: true })),
      line(12, 12.5, 12, 18.5),
      rect(7.5, 18.5, 9, 2.5, 1.25),
    ],
  },
  'lamp-ceiling': {
    tags: ['pendant', 'light', 'hanging'],
    draw: [
      line(12, 2.5, 12, 7.5),
      ...body(path('M4.5 15A7.5 7.5 0 0 1 19.5 15Z')),
      path('M9.5 15A2.5 2.5 0 0 0 14.5 15'),
    ],
  },
  'lamp-desk': {
    tags: ['light', 'study', 'reading'],
    draw: [
      line(3.5, 21, 11.5, 21),
      line(7.5, 21, 5, 13.5),
      line(5, 13.5, 10.5, 7.5),
      ...body(poly([[11.26, 6.24, 1], [13.74, 3.76, 1], [20.28, 6.42, 1], [13.92, 12.78, 1]], { closed: true })),
    ],
  },
  'lamp-floor': {
    tags: ['light', 'standing lamp'],
    draw: [
      ...body(poly([[8.5, 2.5, 1], [15.5, 2.5, 1], [17.5, 9, 1], [6.5, 9, 1]], { closed: true })),
      line(12, 9, 12, 21),
      line(8.5, 21, 15.5, 21),
    ],
  },
  'laundry-basket': {
    tags: ['clothes', 'hamper', 'washing'],
    draw: [
      ...body(poly([[3.5, 8, 1], [20.5, 8, 1], [18.5, 20.5, 1.5], [5.5, 20.5, 1.5]], { closed: true })),
      path('M6.5 8C7.5 5.5 10 5 12 6.5C14 5 16.5 5.5 17.5 8'),
      line(9, 11.5, 9.25, 17.5),
      line(12, 11.5, 12, 17.5),
      line(15, 11.5, 14.75, 17.5),
    ],
  },
  microwave: {
    tags: ['kitchen', 'appliance'],
    draw: [
      ...body(rect(2.5, 4.5, 19, 15, 2.5)),
      rect(5, 7.5, 10, 9, 1.5),
      line(17.5, 4.5, 17.5, 19.5),
      dot(19.5, 8.5),
      dot(19.5, 12),
    ],
  },
  'mirror-round': {
    tags: ['reflection', 'vanity'],
    draw: [
      ...body(circle(12, 10, 7.5)),
      line(8.5, 9.5, 11.5, 6.5),
      line(10, 12, 13.5, 8.5),
      line(12, 17.5, 12, 21),
      line(8.5, 21, 15.5, 21),
    ],
  },
  'outdoor-seating': {
    tags: ['patio', 'terrace', 'cafe', 'umbrella'],
    draw: [
      ...body(path('M3 9A9 5.5 0 0 1 21 9Z')),
      line(12, 9, 12, 20.5),
      line(7.5, 14, 16.5, 14),
      line(9.5, 20.5, 14.5, 20.5),
      line(3.5, 12.5, 3.5, 20.5),
      poly([[3.5, 16.5], [6.5, 16.5], [6.5, 20.5]]),
      line(20.5, 12.5, 20.5, 20.5),
      poly([[20.5, 16.5], [17.5, 16.5], [17.5, 20.5]]),
    ],
  },
  oven: {
    tags: ['stove', 'kitchen', 'bake'],
    draw: [
      ...body(poly(ovenOuter, { closed: true })),
      line(3, 8.5, 21, 8.5),
      dot(14.5, 5.75),
      dot(17.5, 5.75),
      poly(ovenWindow, { closed: true }),
    ],
  },
  'oven-off': {
    tags: ['stove', 'kitchen', 'disabled'],
    draw: [
      ...off([{ pts: ovenOuter, closed: true, body: true }, { pts: [[3, 8.5], [21, 8.5]] }, { pts: ovenWindow, closed: true }]),
      dot(14.5, 5.75),
      dot(17.5, 5.75),
    ],
  },
  refrigerator: {
    tags: ['fridge', 'kitchen', 'freezer'],
    draw: [...body(rect(5, 2.5, 14, 19, 2.5)), line(5, 9.5, 19, 9.5), line(8, 5, 8, 7), line(8, 12.5, 8, 16)],
  },
  'refrigerator-mini': {
    tags: ['minibar', 'fridge'],
    draw: [...body(rect(5.5, 5.5, 13, 14, 2.5)), line(8.5, 9, 8.5, 13), line(8, 19.5, 8, 21), line(16, 19.5, 16, 21)],
  },
  'rocking-chair': {
    tags: ['furniture', 'relax'],
    draw: [
      path('M3 18A16 16 0 0 0 21 18'),
      line(5.5, 4, 8.5, 13),
      line(8.5, 13, 17, 13),
      line(9.5, 13, 8, 20.2),
      line(16, 13, 17.5, 19.6),
      line(7.3, 9.5, 15.5, 9.5),
      line(15.5, 9.5, 15.5, 13),
    ],
  },
  'shower-head': {
    tags: ['bathroom', 'shower'],
    draw: [
      ...body(path('M7.5 15L15 7.5A5.31 5.31 0 0 0 7.5 15Z')),
      line(7.5, 7.5, 3.5, 3.5),
      line(11, 15.5, 12.75, 17.25),
      line(13.25, 13.25, 15, 15),
      line(15.5, 11, 17.25, 12.75),
      line(15.13, 17.38, 16.63, 18.88),
      line(17.38, 15.13, 18.88, 16.63),
    ],
  },
  sink: {
    tags: ['kitchen', 'faucet', 'tap'],
    draw: [
      line(2.5, 12, 21.5, 12),
      ...body(path('M5 12V15A4 4 0 0 0 9 19H15A4 4 0 0 0 19 15V12Z', { sharp: 'M5 12V19H19V12Z' })),
      path('M10 12V6.5A3 3 0 0 1 16 6.5V8.5', { sharp: 'M10 12V3.5H16V8.5' }),
    ],
  },
  'soap-dispenser-droplet': {
    tags: ['hand wash', 'hygiene', 'soap'],
    draw: [
      ...pumpBottle(0, 0),
      path('M17.5 9C17.5 9 15.5 11.5 15.5 13A2 2 0 0 0 19.5 13C19.5 11.5 17.5 9 17.5 9Z'),
    ],
  },
  sofa: {
    tags: ['couch', 'living room', 'furniture'],
    draw: [
      poly([[4, 10.5], [4, 7, 2.5], [20, 7, 2.5], [20, 10.5]]),
      ...sofaArms(2.5, 21.5),
      line(12, 7, 12, 14),
      line(5, 18, 5, 20.5),
      line(19, 18, 19, 20.5),
    ],
  },
  'spray-can': {
    tags: ['aerosol', 'paint', 'graffiti'],
    draw: [
      ...body(rect(5, 9.5, 10, 12, 2.5)),
      rect(7, 6, 6, 3.5, 1),
      poly([[10, 6], [10, 4, 0.75], [12, 4]]),
      dot(16, 4),
      dot(19.5, 2.5),
      dot(19.5, 6),
    ],
  },
  stairs: {
    tags: ['steps', 'staircase'],
    draw: body(
      poly([[3, 21, 1], [3, 16.5, 1], [7.5, 16.5, 1], [7.5, 12, 1], [12, 12, 1], [12, 7.5, 1], [16.5, 7.5, 1], [16.5, 3, 1], [21, 3, 1], [21, 21, 1]], {
        closed: true,
      }),
    ),
  },
  'sun-lounger': {
    tags: ['beach', 'deck chair', 'pool'],
    draw: [
      ...body(poly([[3, 9.5, 1], [5, 8, 1], [9, 14, 1], [21, 14, 1], [21, 16.5, 1], [8, 16.5, 1]], { closed: true })),
      line(8, 16.5, 6, 20.5),
      line(19, 16.5, 20.5, 20.5),
    ],
  },
  toaster: {
    tags: ['breakfast', 'kitchen', 'bread'],
    draw: [
      ...body(rect(3, 10, 18, 10.5, 3)),
      poly([[5.5, 10], [5.5, 6, 1.75], [10.5, 6, 1.75], [10.5, 10]]),
      poly([[13.5, 10], [13.5, 6, 1.75], [18.5, 6, 1.75], [18.5, 10]]),
      line(15.5, 15, 18, 15),
    ],
  },
  'towel-rack': {
    tags: ['bathroom', 'towel'],
    draw: [
      line(3, 5, 6.5, 5),
      line(17.5, 5, 21, 5),
      line(3, 3, 3, 7),
      line(21, 3, 21, 7),
      ...body(poly([[6.5, 5], [17.5, 5], [17.5, 19.5, 1.5], [6.5, 19.5, 1.5]], { closed: true })),
      line(6.5, 15.5, 17.5, 15.5),
    ],
  },
  vault: {
    tags: ['safe', 'secure', 'bank'],
    draw: [
      ...body(rect(3, 3.5, 18, 16, 2.5)),
      circle(12, 11.5, 4.5),
      circle(12, 11.5, 1.25),
      line(12, 7, 12, 10.25),
      line(12, 12.75, 12, 16),
      line(7.5, 11.5, 10.75, 11.5),
      line(13.25, 11.5, 16.5, 11.5),
      line(6, 19.5, 6, 21),
      line(18, 19.5, 18, 21),
    ],
  },
  'vault-2': {
    tags: ['safe', 'secure', 'bank'],
    draw: [
      ...body(rect(3, 3.5, 18, 16, 2.5)),
      rect(5.5, 6, 13, 11, 1.5),
      circle(10, 11.5, 2.25),
      line(15, 9.5, 15, 13.5),
      line(6, 19.5, 6, 21),
      line(18, 19.5, 18, 21),
    ],
  },
  'washing-machine': {
    tags: ['laundry', 'washer'],
    draw: [
      ...body(poly(washerOuter, { closed: true })),
      line(3.5, 8, 20.5, 8),
      dot(15, 5.25),
      dot(17.75, 5.25),
      circle(12, 14.75, 4.25),
    ],
  },
  'washing-machine-off': {
    tags: ['laundry', 'washer', 'disabled'],
    draw: [
      ...off([{ pts: washerOuter, closed: true, body: true }, { pts: [[3.5, 8], [20.5, 8]] }]),
      ...offCircle(12, 14.75, 4.25),
      dot(15, 5.25),
      dot(17.75, 5.25),
    ],
  },
  window: {
    tags: ['frame', 'pane'],
    draw: [...windowFrame(), line(12, 3.5, 12, 20.5), line(3.5, 12, 20.5, 12)],
  },
  'window-open': {
    tags: ['casement', 'shutters', 'air'],
    draw: [
      ...body(
        poly([[7.5, 3.5], [3, 6, 1], [3, 18, 1], [7.5, 20.5]], { closed: true }),
        poly([[16.5, 3.5], [21, 6, 1], [21, 18, 1], [16.5, 20.5]], { closed: true }),
      ),
      line(7.5, 3.5, 16.5, 3.5),
      line(7.5, 20.5, 16.5, 20.5),
      line(3, 12, 7.5, 12),
      line(21, 12, 16.5, 12),
    ],
  },
  'window-awning': {
    tags: ['hinged', 'frame'],
    draw: [...windowFrame(), line(3.5, 12, 20.5, 12), line(10.5, 17, 13.5, 17)],
  },
  'window-awning-open': {
    tags: ['hinged', 'tilt', 'air'],
    draw: [
      ...windowFrame(),
      line(3.5, 12, 20.5, 12),
      poly([[6, 12], [18, 12], [16.5, 17.5, 1], [7.5, 17.5, 1]], { closed: true }),
    ],
  },
  'window-horizontal': {
    tags: ['sliding', 'frame'],
    draw: [...wideFrame(), line(12, 5, 12, 19), line(9.5, 11, 9.5, 13), line(14.5, 11, 14.5, 13)],
  },
  'window-horizontal-open': {
    tags: ['sliding', 'frame', 'air'],
    draw: [
      ...wideFrame(),
      rect(5, 7.5, 7, 9, 1),
      line(14.5, 12, 19, 12),
      poly([[17, 10], [19, 12], [17, 14]]),
    ],
  },
});
