import { body, circle, dcos, defineIcons, dot, dsin, edge, line, path, plate, poly, rect, type Point, type Prim } from '../core.ts';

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

const rp = (pts: Point[], deg: number, cx: number, cy: number): Point[] => {
  const a = (deg * Math.PI) / 180;
  const c = dcos(a);
  const s = dsin(a);
  return pts.map((p) => {
    const q: Point = [+(cx + p[0] * c - p[1] * s).toFixed(3), +(cy + p[0] * s + p[1] * c).toFixed(3)];
    if (p[2] !== undefined) q.push(p[2]);
    return q;
  });
};
const seg = (pts: Point[]) => line(pts[0][0], pts[0][1], pts[1][0], pts[1][1]);

const steam = (x: number, t: number, b: number) =>
  path(`M${x} ${b}C${x - 1.25} ${b - 1.25} ${x + 1.25} ${t + 1.25} ${x} ${t}`);

const bowl = () => body(path('M3 11H21A9 9 0 0 1 3 11Z'));

const cupHandle = (x: number, y0: number, y1: number) =>
  path(`M${x} ${y0}H${x + 1.5}A2.5 2.5 0 0 1 ${x + 1.5} ${y1}H${x}`, { sharp: `M${x} ${y0}H${x + 4}V${y1}H${x}` });

const flute = (deg: number, cx: number, cy: number): Prim[] => [
  ...body(poly(rp([[-2.5, -8, 0.5], [2.5, -8, 0.5], [2, -1.5, 1.5], [-2, -1.5, 1.5]], deg, cx, cy), { closed: true })),
  seg(rp([[-2.3, -5], [2.3, -5]], deg, cx, cy)),
  seg(rp([[0, -1.5], [0, 5]], deg, cx, cy)),
  seg(rp([[-2.25, 5], [2.25, 5]], deg, cx, cy)),
];

const wineBowl = () =>
  body(path('M7 3H17L17.5 8A5.5 5.5 0 0 1 6.5 8Z'));
const wineStem = (): Prim[] => [line(12, 13.5, 12, 20.5), line(8, 20.5, 16, 20.5)];

const potOutline: Point[] = [[4.5, 10.5], [19.5, 10.5], [19.5, 20.5, 3.5], [4.5, 20.5, 3.5]];
const potExtras = (): Prim[] => [
  line(2, 12.5, 4.5, 12.5),
  line(19.5, 12.5, 22, 12.5),
  path('M10 7.5V7A2 2 0 0 1 14 7V7.5', { sharp: 'M10 7.5V5H14V7.5' }),
];

const donutSprinkles = (): Prim[] =>
  [20, 95, 160, 235, 300].map((a, i) => {
    const t = (a * Math.PI) / 180;
    const r = 6;
    const x = 12 + r * dcos(t);
    const y = 12 + r * dsin(t);
    const o = i % 2 ? 0.7 : -0.7;
    const dx = dcos(t + Math.PI / 2 + o) * 0.85;
    const dy = dsin(t + Math.PI / 2 + o) * 0.85;
    return line(+(x - dx).toFixed(2), +(y - dy).toFixed(2), +(x + dx).toFixed(2), +(y + dy).toFixed(2));
  });

const wave = (x0: number, x1: number, y: number, n: number, a: number) => {
  const w = (x1 - x0) / n;
  let d = `M${x0} ${y}`;
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? a : -a;
    const xa = x0 + i * w;
    d += `C${xa + w / 3} ${y + s} ${xa + (2 * w) / 3} ${y + s} ${xa + w} ${y}`;
  }
  return path(d);
};

const turned = (deg: number) => {
  const a = (deg * Math.PI) / 180;
  const c = dcos(a);
  const s = dsin(a);
  return (x: number, y: number) => `${+(12 + x * c - y * s).toFixed(3)} ${+(12 + x * s + y * c).toFixed(3)}`;
};
const crossedFork = (): Prim[] => {
  const p = turned(45);
  return [
    path(`M${p(-2.75, -9.5)}L${p(-2.75, -5)}A2.75 2.75 0 0 0 ${p(2.75, -5)}L${p(2.75, -9.5)}`, { sharp: `M${p(-2.75, -9.5)}L${p(-2.75, -2.25)}L${p(2.75, -2.25)}L${p(2.75, -9.5)}` }),
    path(`M${p(0, -9.5)}L${p(0, 9.5)}`),
  ];
};
const crossedKnife = (): Prim => {
  const p = turned(-45);
  return path(`M${p(1.25, 9.5)}L${p(1.25, -9.5)}C${p(-1.5, -8)} ${p(-2.25, -4)} ${p(-2.25, 1)}L${p(1.25, 1)}`);
};

export const food = defineIcons('food', {
  apple: {
    tags: ['fruit', 'healthy'],
    draw: [
      ...body(
        path(
          'M12 7.5C10.5 6.5 8.5 6 7 6.5C4.5 7.5 3.5 10 4 13C4.5 17 7 21 9.5 21C10.5 21 11 20.5 12 20.5C13 20.5 13.5 21 14.5 21C17 21 19.5 17 20 13C20.5 10 19.5 7.5 17 6.5C15.5 6 13.5 6.5 12 7.5Z',
        ),
      ),
      path('M12 7.5C12 5.5 12.5 3.5 14.5 2.5'),
    ],
  },
  avocado: {
    tags: ['fruit', 'guacamole'],
    draw: [
      ...body(
        path('M12 2.5C9.5 2.5 8 4.5 7.5 7.5C7 10 6 12 6 15.5A6 6 0 0 0 18 15.5C18 12 17 10 16.5 7.5C16 4.5 14.5 2.5 12 2.5Z'),
      ),
      circle(12, 15, 2.75),
    ],
  },
  banana: {
    tags: ['fruit'],
    draw: [
      ...body(path('M3.5 14C6 18.5 12.5 20 17 16.5C20 14 21 10 20 5C19 9.5 16.5 12.5 12.5 14C9.5 15 6 15 3.5 14Z')),
      line(20, 5, 19.25, 2.75),
    ],
  },
  beef: {
    tags: ['steak', 'meat'],
    draw: [
      ...body(
        path(
          'M16 4C19.5 4 21.5 7 21 10.5C20.5 14.5 16.5 16 14 18C11.5 20 9.5 21.5 6.5 21C3.5 20.5 2.5 17.5 3.5 15C4.5 12.5 7 12 8.5 10C10.5 7 12 4 16 4Z',
        ),
      ),
      circle(15.5, 9.5, 2.5),
    ],
  },
  beer: {
    tags: ['pub', 'drink', 'mug'],
    draw: [
      ...body(rect(5, 9, 10, 12, 2)),
      path('M5 9C3.5 7 5 4.5 7.5 5C8.5 3 12 3 13 5C15 4.5 16.5 7 15 9'),
      path('M15 11.5H17.5A2 2 0 0 1 19.5 13.5V15.5A2 2 0 0 1 17.5 17.5H15', { sharp: 'M15 11.5H19.5V17.5H15' }),
      line(8.5, 12.5, 8.5, 17.5),
      line(11.5, 12.5, 11.5, 17.5),
    ],
  },
  bottle: {
    tags: ['water', 'drink'],
    draw: [
      ...body(poly([[10, 5], [14, 5], [14, 6.5], [17, 9, 2], [17, 21.5, 2.5], [7, 21.5, 2.5], [7, 9, 2], [10, 6.5]], { closed: true })),
      rect(9.5, 2.5, 5, 2.5, 0.75),
      line(7, 13, 17, 13),
      line(7, 17, 17, 17),
    ],
  },
  'bottle-baby': {
    tags: ['milk', 'feeding', 'infant'],
    draw: [
      path('M10.5 6.5V5A1.5 1.5 0 0 1 13.5 5V6.5', { sharp: 'M10.5 6.5V3.5H13.5V6.5' }),
      rect(8.5, 6.5, 7, 3, 1),
      ...body(rect(7.5, 9.5, 9, 12, 2.5)),
      line(7.5, 13, 10, 13),
      line(7.5, 16, 10, 16),
    ],
  },
  'bottle-beer': {
    tags: ['drink', 'pub', 'lager'],
    draw: [
      ...body(poly([[10.5, 4.5], [13.5, 4.5], [13.5, 8.5], [15.5, 11.5, 1.5], [15.5, 21.5, 1.5], [8.5, 21.5, 1.5], [8.5, 11.5, 1.5], [10.5, 8.5]], { closed: true })),
      rect(10, 2.5, 4, 2, 0.5),
      line(8.5, 14.5, 15.5, 14.5),
      line(8.5, 18.5, 15.5, 18.5),
    ],
  },
  'bottle-champagne': {
    tags: ['celebration', 'party', 'sparkling wine'],
    draw: [
      ...body(poly([[10.5, 5], [13.5, 5], [13.5, 8.5], [16, 12, 2.5], [16, 21.5, 1.5], [8, 21.5, 1.5], [8, 12, 2.5], [10.5, 8.5]], { closed: true })),
      path('M10.5 5V4A1.5 1.5 0 0 1 13.5 4V5', { sharp: 'M10.5 5V2.5H13.5V5' }),
      line(8, 15, 16, 15),
      line(8, 18.5, 16, 18.5),
      circle(18.5, 4.5, 1.25),
      circle(20, 8, 1),
    ],
  },
  'bottle-soda': {
    tags: ['cola', 'drink', 'pop'],
    draw: [
      ...body(
        poly(
          [[10.5, 4.5], [13.5, 4.5], [13.5, 6.5], [16, 10, 1.5], [15, 14, 1.5], [16, 18, 1.5], [16, 21.5, 1.5], [8, 21.5, 1.5], [8, 18, 1.5], [9, 14, 1.5], [8, 10, 1.5], [10.5, 6.5]],
          { closed: true },
        ),
      ),
      rect(10, 2.5, 4, 2, 0.5),
      line(8.6, 16.75, 15.4, 16.75),
    ],
  },
  'bottle-wine': {
    tags: ['drink', 'alcohol'],
    draw: [
      ...body(poly([[10.5, 2.5, 0.5], [13.5, 2.5, 0.5], [13.5, 7.5], [16.5, 11.5, 3], [16.5, 21.5, 1.5], [7.5, 21.5, 1.5], [7.5, 11.5, 3], [10.5, 7.5]], { closed: true })),
      rect(7.5, 14, 9, 4.5),
    ],
  },
  breakfast: {
    tags: ['egg', 'plate', 'morning'],
    draw: [
      ...body(circle(12, 12, 9.5)),
      path('M8 7.5C9.5 6.5 11.5 7 12.5 8.5C14 9 14.5 11 13.5 12.5C13.5 14.5 11.5 16 9.5 15.5C7.5 16 5.5 14.5 6 12.5C5 10.5 6.5 8 8 7.5Z'),
      circle(9.75, 11.5, 1.5),
      path('M16.5 7C15.5 8.5 17.5 10 16.5 11.5C15.5 13 17.5 14.5 16.5 16'),
    ],
  },
  'burger-box-hot': {
    tags: ['takeaway', 'fast food', 'delivery'],
    draw: [
      ...body(poly([[3.5, 14, 1], [5.5, 9.5, 1.5], [18.5, 9.5, 1.5], [20.5, 14, 1], [20.5, 19.5, 2], [3.5, 19.5, 2]], { closed: true })),
      line(3.5, 14, 20.5, 14),
      steam(9, 2.5, 7),
      steam(12, 2.5, 7),
      steam(15, 2.5, 7),
    ],
  },
  cake: {
    tags: ['birthday', 'party', 'dessert'],
    draw: [
      ...body(rect(3.5, 11, 17, 10, 2)),
      wave(3.5, 20.5, 15, 4, 1.75),
      line(8, 7.5, 8, 11),
      line(12, 7.5, 12, 11),
      line(16, 7.5, 16, 11),
      dot(8, 4.5),
      dot(12, 4.5),
      dot(16, 4.5),
    ],
  },
  'can-soda': {
    tags: ['drink', 'cola', 'tin'],
    draw: [
      ...body(poly([[8, 3, 1], [16, 3, 1], [17.5, 5.5, 1], [17.5, 19, 1], [16, 21, 1], [8, 21, 1], [6.5, 19, 1], [6.5, 5.5, 1]], { closed: true })),
      line(6.5, 6.5, 17.5, 6.5),
      line(6.5, 17.5, 17.5, 17.5),
    ],
  },
  champagne: {
    tags: ['cheers', 'toast', 'celebration'],
    draw: [...flute(15, 7.5, 14.5), ...flute(-15, 16.5, 14.5)],
  },
  'chef-hat': {
    tags: ['cooking', 'kitchen', 'restaurant'],
    draw: [
      ...body(
        path(
          'M7 15.5C4.5 15 3 13 3 10.5A4 4 0 0 1 7.5 6.5A4.5 4.5 0 0 1 16.5 6.5A4 4 0 0 1 21 10.5C21 13 19.5 15 17 15.5V20.5H7Z',
          { sharp: 'M7 15.5C4.5 15 3 13 3 10.5A4 4 0 0 1 7.5 6.5A4.5 4.5 0 0 1 16.5 6.5A4 4 0 0 1 21 10.5C21 13 19.5 15 17 15.5V20.5H7Z' },
        ),
      ),
      line(7, 17.5, 17, 17.5),
    ],
  },
  'cocktail-tropical': {
    tags: ['drink', 'umbrella', 'beach'],
    draw: [
      ...body(path('M6.5 8.5H17.5L16 13.5A4 4 0 0 1 8 13.5Z', { sharp: 'M6.5 8.5H17.5L16 17.5H8Z' })),
      line(12, 17.5, 12, 21),
      line(9, 21, 15, 21),
      path('M13.5 5.5A4 3 0 0 1 21.5 5.5Z'),
      line(17.5, 5.5, 15.5, 8.5),
      line(9.5, 8.5, 7.5, 3),
    ],
  },
  coffee: {
    tags: ['cup', 'drink', 'cafe'],
    draw: [
      ...body(path('M4 9.5H17V15A5 5 0 0 1 12 20H9A5 5 0 0 1 4 15Z', { sharp: 'M4 9.5H17V20H4Z' })),
      cupHandle(17, 11.5, 16.5),
      steam(7.5, 3, 7),
      steam(10.5, 3, 7),
      steam(13.5, 3, 7),
    ],
  },
  'coffee-maker': {
    tags: ['espresso', 'machine', 'kitchen'],
    draw: [
      ...body(poly([[3.5, 3, 2], [20.5, 3, 2], [20.5, 21, 2], [3.5, 21, 2], [3.5, 18.5, 1], [16, 18.5, 1], [16, 8.5, 1], [3.5, 8.5, 1]], { closed: true })),
      path('M6 11.5H13V14A2.5 2.5 0 0 1 10.5 16.5H8.5A2.5 2.5 0 0 1 6 14Z', { sharp: 'M6 11.5H13V16.5H6Z' }),
      line(7, 5.75, 10, 5.75),
      dot(18.25, 13.5),
    ],
  },
  'coffee-pot': {
    tags: ['carafe', 'kettle', 'drink'],
    draw: [
      ...body(poly([[7.5, 7, 1], [16.5, 7, 1], [18, 20.5, 1.5], [6, 20.5, 1.5]], { closed: true })),
      poly([[8, 7], [9, 4.5, 1], [15, 4.5, 1], [16, 7]]),
      line(12, 4.5, 12, 3),
      line(7.2, 9, 4, 7),
      path('M17 9.5H18.5A2 2 0 0 1 20.5 11.5V15A2 2 0 0 1 18.5 17H17.7', { sharp: 'M17 9.5H20.5V17H17.7' }),
      line(7, 14, 17, 14),
    ],
  },
  cookie: {
    tags: ['biscuit', 'dessert', 'snack'],
    draw: [
      ...body(path('M21 12A9 9 0 1 1 12 3A3 3 0 0 0 15 6A3 3 0 0 0 18 9A3 3 0 0 0 21 12Z')),
      dot(8, 9),
      dot(11.5, 12.5),
      dot(15.5, 14.5),
      dot(8.5, 15.5),
      dot(12, 17.5),
    ],
  },
  'cooking-pot': {
    tags: ['pan', 'kitchen', 'stew'],
    draw: [...body(poly(potOutline, { closed: true })), ...potExtras(), line(3, 7.5, 21, 7.5)],
  },
  'cooking-pot-off': {
    tags: ['kitchen', 'disabled'],
    draw: [...off([{ pts: potOutline, closed: true, body: true }, { pts: [[3, 7.5], [21, 7.5]] }]), ...potExtras()],
  },
  croissant: {
    tags: ['bakery', 'pastry', 'breakfast'],
    draw: [
      ...body(path('M3 17.5A5.75 5.75 0 0 1 7.25 8.25A6.5 6.5 0 0 1 16.75 8.25A5.75 5.75 0 0 1 21 17.5C19.25 14.75 17.75 13.25 15.75 12.5C13.25 11.75 10.75 11.75 8.25 12.5C6.25 13.25 4.75 14.75 3 17.5Z')),
      line(7.25, 8.25, 8.25, 12.5),
      line(16.75, 8.25, 15.75, 12.5),
    ],
  },
  'cup-soda': {
    tags: ['drink', 'fast food', 'straw'],
    draw: [
      ...body(poly([[6, 8.5], [18, 8.5], [16.5, 21, 1.5], [7.5, 21, 1.5]], { closed: true })),
      poly([[5, 8.5], [6, 6.5, 1], [18, 6.5, 1], [19, 8.5]], { closed: true }),
      poly([[12.5, 6.5], [14, 2.5, 0.75], [17, 2.5]]),
      line(6.6, 13, 17.4, 13),
    ],
  },
  cupcake: {
    tags: ['muffin', 'dessert', 'bakery'],
    draw: [
      ...body(poly([[4.5, 12], [19.5, 12], [17.5, 21, 1], [6.5, 21, 1]], { closed: true })),
      line(9, 12, 9.5, 21),
      line(12, 12, 12, 21),
      line(15, 12, 14.5, 21),
      path('M4.5 12C3.5 9 6 7 8 7.5C8.5 5 10.5 4 12 4C13.5 4 15.5 5 16 7.5C18 7 20.5 9 19.5 12'),
    ],
  },
  donut: {
    tags: ['doughnut', 'dessert', 'snack'],
    draw: [...body(circle(12, 12, 9)), circle(12, 12, 3), ...donutSprinkles()],
  },
  drumstick: {
    tags: ['chicken', 'meat', 'leg'],
    draw: [
      ...body(path('M10 14C8.5 10.5 9.5 6 12.5 4C15.5 2 19.5 3 21 6C22 9 21 13 18 14.5C15.5 15.5 12.5 15.5 10 14Z')),
      line(10.8, 13.2, 7, 17),
      circle(5, 16.5, 1.6),
      circle(7.5, 19, 1.6),
    ],
  },
  'frying-pan': {
    tags: ['skillet', 'cooking', 'kitchen'],
    draw: [
      ...body(path('M2.5 10.5H16V13A4 4 0 0 1 12 17H6.5A4 4 0 0 1 2.5 13Z', { sharp: 'M2.5 10.5H16V17H2.5Z' })),
      poly([[16, 12], [21.5, 10.5]]),
      steam(7, 3, 7.5),
      steam(11.5, 3, 7.5),
    ],
  },
  'glass-water': {
    tags: ['drink', 'cup'],
    draw: [
      ...body(poly([[5, 3, 1], [19, 3, 1], [17, 21, 1.5], [7, 21, 1.5]], { closed: true })),
      path('M5.8 10C8 8.5 10 11.5 12 10C14 8.5 16 11.5 18.2 10'),
    ],
  },
  grape: {
    tags: ['fruit', 'wine'],
    draw: [
      ...body(
        circle(7, 9.5, 2.4),
        circle(12, 9.5, 2.4),
        circle(17, 9.5, 2.4),
        circle(9.5, 13.8, 2.4),
        circle(14.5, 13.8, 2.4),
        circle(12, 18.1, 2.4),
      ),
      path('M12 7.1V5C12 3.5 13 2.5 14.5 2.5'),
    ],
  },
  grill: {
    tags: ['barbecue', 'bbq', 'cookout'],
    draw: [
      ...body(path('M4.5 9.5H19.5A7.5 7.5 0 0 1 4.5 9.5Z')),
      line(8.5, 16.1, 6.5, 21),
      line(15.5, 16.1, 17.5, 21),
      line(12, 17, 12, 21),
      steam(9, 2.5, 6.5),
      steam(12, 2.5, 6.5),
      steam(15, 2.5, 6.5),
    ],
  },
  hamburger: {
    tags: ['burger', 'fast food', 'sandwich'],
    draw: [
      ...body(path('M3.5 11.5C3.5 7 7 4 12 4C17 4 20.5 7 20.5 11.5Z')),
      dot(9, 8),
      dot(12, 6.75),
      dot(15, 8),
      wave(3, 21, 14.5, 6, 1.5),
      rect(4, 17.5, 16, 3.5, 1.5),
    ],
  },
  'hot-tea': {
    tags: ['cup', 'tea bag', 'drink'],
    draw: [
      ...body(path('M4 9.5H17V14A4.5 4.5 0 0 1 12.5 18.5H8.5A4.5 4.5 0 0 1 4 14Z', { sharp: 'M4 9.5H17V18.5H4Z' })),
      cupHandle(17, 11, 15.5),
      line(10.75, 9.5, 10.75, 13),
      rect(9, 13, 3.5, 3, 0.75),
      line(3, 21, 18.5, 21),
      steam(8, 3, 7),
      steam(13, 3, 7),
    ],
  },
  martini: {
    tags: ['cocktail', 'bar', 'drink'],
    draw: [
      ...body(poly([[3.5, 4, 1], [20.5, 4, 1], [12, 13, 1]], { closed: true })),
      line(12, 13, 12, 20.5),
      line(8, 20.5, 16, 20.5),
      circle(11, 7.25, 1.5),
    ],
  },
  pear: {
    tags: ['fruit'],
    draw: [
      ...body(path('M12 6C10 6 9 7.5 9 9.5C9 11.5 5.5 13 5.5 16.5A6.5 5 0 0 0 18.5 16.5C18.5 13 15 11.5 15 9.5C15 7.5 14 6 12 6Z')),
      path('M12 6C12 4.5 12.5 3.5 13.5 2.5'),
    ],
  },
  pitcher: {
    tags: ['jug', 'water', 'lemonade'],
    draw: [
      ...body(poly([[4, 3.5, 0.5], [16.5, 3.5, 1], [16, 7.5, 1.5], [18, 11, 2.5], [18, 21, 1.5], [6, 21, 1.5], [6, 11, 2.5], [7.5, 7]], { closed: true })),
      path('M18 9H19.5A2 2 0 0 1 21.5 11V15A2 2 0 0 1 19.5 17H18', { sharp: 'M18 9H21.5V17H18' }),
      line(6, 13, 18, 13),
    ],
  },
  pizza: {
    tags: ['slice', 'italian', 'pepperoni'],
    draw: [
      ...body(poly([[3.5, 5, 1.5], [20.5, 5, 1.5], [12, 21, 1]], { closed: true })),
      line(5.1, 8, 18.9, 8),
      circle(9.5, 11.5, 1.25),
      circle(14.25, 12, 1.25),
      circle(12, 15.75, 1.2),
    ],
  },
  popcorn: {
    tags: ['cinema', 'movie', 'snack'],
    draw: [
      ...body(poly([[5, 9], [19, 9], [17, 21, 1], [7, 21, 1]], { closed: true })),
      line(9.5, 9, 10, 21),
      line(14.5, 9, 14, 21),
      path('M5 9C4 6.5 6.5 4.5 8.5 5.5C9.5 3 14.5 3 15.5 5.5C17.5 4.5 20 6.5 19 9'),
    ],
  },
  salad: {
    tags: ['bowl', 'healthy', 'vegetables'],
    draw: [
      ...bowl(),
      path('M7.5 11C6.5 8 8.5 5.5 11.5 5.5C12 8.5 10.5 10.5 7.5 11Z'),
      path('M13 11C13 8 15 5.5 18.5 6C18.5 9 16.5 10.5 13 11Z'),
    ],
  },
  slice: {
    tags: ['cake', 'piece', 'dessert'],
    draw: [
      ...body(poly([[3, 13, 1], [14, 6, 1], [21, 9.5, 1], [21, 16.5, 1.5], [3, 20, 1]], { closed: true })),
      line(3, 13, 21, 9.5),
      line(3, 16.5, 21, 13),
    ],
  },
  soup: {
    tags: ['bowl', 'hot', 'ramen'],
    draw: [...bowl(), steam(8, 3, 8), steam(12, 3, 8), steam(16, 3, 8)],
  },
  taco: {
    tags: ['mexican', 'tortilla'],
    draw: [...body(path('M2.885 12.404A9 8 -12 0 0 20.491 8.662A2.25 2.25 0 0 0 16.09 9.597A2.25 2.25 0 0 0 11.688 10.533A2.25 2.25 0 0 0 7.286 11.468A2.25 2.25 0 0 0 2.885 12.404Z')), path('M2.885 12.404L20.491 8.662')],
  },
  teapot: {
    tags: ['tea', 'kettle', 'drink'],
    draw: [
      ...body(path('M5.5 10H18.5C19.5 11.5 20 13 20 14.5A6 6 0 0 1 14 20.5H10A6 6 0 0 1 4 14.5C4 13 4.5 11.5 5.5 10Z')),
      path('M7 10A5 3 0 0 1 17 10'),
      dot(12, 5.5),
      line(4.3, 13, 2, 9.5),
      path('M19.2 11.5C21 11.5 22 12.5 22 14C22 15.5 21 16.5 19.8 17'),
    ],
  },
  tumbler: {
    tags: ['travel mug', 'cup', 'thermos'],
    draw: [
      ...body(poly([[6, 7.5], [18, 7.5], [16.5, 21, 1.5], [7.5, 21, 1.5]], { closed: true })),
      rect(5, 4, 14, 3.5, 1.25),
      line(6.6, 12, 17.4, 12),
      line(7.1, 16.5, 16.9, 16.5),
    ],
  },
  utensils: {
    tags: ['fork', 'knife', 'restaurant', 'dining'],
    draw: [
      path('M4 3V8A3 3 0 0 0 10 8V3', { sharp: 'M4 3V11H10V3' }),
      line(7, 3, 7, 21),
      path('M18 21V2.5C15 4 14.5 8 14.5 13H18'),
    ],
  },
  wine: {
    tags: ['glass', 'drink', 'bar'],
    draw: [...wineBowl(), line(6.8, 9.5, 17.2, 9.5), ...wineStem()],
  },
  'wine-crack': {
    tags: ['broken glass', 'fragile'],
    draw: [...wineBowl(), poly([[11, 3], [10, 5.5], [12.75, 7.25], [11.5, 10]]), ...wineStem()],
  },
  bean: {
    tags: ['coffee', 'roast', 'seed'],
    draw: [
      ...body(path('M6.55 4.22A6.5 9.5 -35 1 1 17.45 19.78A6.5 9.5 -35 1 1 6.55 4.22Z')),
      path('M8.75 7.25C12.5 9.5 10 14.5 15.25 16.75'),
    ],
  },
  'utensils-crossed': {
    tags: ['fork', 'knife', 'restaurant', 'dining'],
    draw: [...crossedFork(), crossedKnife()],
  },
});
