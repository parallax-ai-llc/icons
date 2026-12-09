import { body, circle, dcos, defineIcons, dhypot, dot, dsin, edge, line, path, place, plate, poly, radial, rect, type Point, type Prim } from '../core.ts';

type Xy = [number, number];
type PathPrim = Extract<Prim, { kind: 'path' }>;

const f = (n: number) => String(Math.round(n * 1000) / 1000);
const BX = 18;
const BY = 18;
const BR = 6;

const rectPts = (x: number, y: number, w: number, h: number, r: number): Point[] => [
  [x, y, r],
  [x + w, y, r],
  [x + w, y + h, r],
  [x, y + h, r],
];

function hit(p: Point, q: Point): Xy {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const fx = p[0] - BX;
  const fy = p[1] - BY;
  const a = dx * dx + dy * dy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - BR * BR;
  const t = (-b - Math.sqrt(b * b - 4 * a * c)) / (2 * a);
  return [p[0] + t * dx, p[1] + t * dy];
}

function bite(pts: Point[]): Prim {
  const n = pts.length;
  const ins = pts.map((p) => dhypot(p[0] - BX, p[1] - BY) < BR);
  const s = ins.findIndex((v, i) => !v && ins[(i - 1 + n) % n]);
  let e = s;
  while (!ins[(e + 1) % n]) e = (e + 1) % n;
  const a = hit(pts[s], pts[(s - 1 + n) % n]);
  const b = hit(pts[e], pts[(e + 1) % n]);
  const chain: Point[] = [a];
  for (let i = s; ; i = (i + 1) % n) {
    chain.push(pts[i]);
    if (i === e) break;
  }
  chain.push(b);
  const o = poly(chain) as PathPrim;
  const cross = (b[0] - BX) * (a[1] - BY) - (b[1] - BY) * (a[0] - BX);
  const arc = `A${BR} ${BR} 0 0 ${cross > 0 ? 1 : 0} ${f(a[0])} ${f(a[1])}Z`;
  return path(o.d + arc, { sharp: o.sharp + arc, role: 'body' });
}

/** Half width of the gap the `-off` slash cuts out of the outline it crosses. */
const CUT = 2.75;
const slashDist = (x: number, y: number): number => {
  const t = Math.max(0, Math.min(1, (x - 3 + (y - 3)) / 36));
  return dhypot(x - 3 - 18 * t, y - 3 - 18 * t);
};
const slashIn = (p: Point): boolean => slashDist(p[0], p[1]) < CUT;
const runLen = (r: Point[]): number => r.reduce((s, p, i) => (i ? s + dhypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) : 0), 0);

/** Splits a polyline (or polygon) into the runs that lie outside the slash gap. */
function slashRuns(pts: Point[], closed: boolean): Point[][] | null {
  const seq = closed ? [...pts, pts[0]] : pts;
  const runs: Point[][] = [];
  let cur: Point[] | null = slashIn(seq[0]) ? null : [seq[0]];
  let touched = false;
  for (let i = 0; i < seq.length - 1; i++) {
    const a = seq[i];
    const b = seq[i + 1];
    const steps = Math.max(1, Math.ceil(dhypot(b[0] - a[0], b[1] - a[1]) / 0.05));
    const at = (t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    let prev = slashIn(a);
    for (let s = 1; s <= steps; s++) {
      const inn = slashIn(at(s / steps));
      if (inn === prev) continue;
      touched = true;
      const q = at((s - 0.5) / steps);
      if (inn) {
        cur!.push(q);
        runs.push(cur!);
        cur = null;
      } else cur = [q];
      prev = inn;
    }
    if (cur && !prev) cur.push(b);
  }
  if (cur) runs.push(cur);
  if (!touched) return null;
  // A closed outline that starts outside the gap: join its last run onto its first.
  if (closed && runs.length > 1 && !slashIn(seq[0])) runs[0] = [...runs.pop()!, ...runs[0].slice(1)];
  return runs.filter((r) => runLen(r) > 1);
}

/** An `-off` drawing: each body keeps its uncut plate, its outline is cut open around the slash. */
function off(bodies: Point[][], opens: Point[][] = [], extra: Prim[] = []): Prim[] {
  const out: Prim[] = [];
  for (const b of bodies) {
    const runs = slashRuns(b, true);
    if (!runs) out.push(...body(poly(b, { closed: true })));
    else out.push(...plate(poly(b, { closed: true })), ...edge(...runs.map((r) => poly(r))));
  }
  for (const o of opens) out.push(...(slashRuns(o, false) ?? [o]).map((r) => poly(r)));
  return [...out, ...extra, line(3, 3, 21, 21)];
}

const G = 2.75;
const gPlus = (x = BX, y = BY): Prim[] => [line(x, y - G, x, y + G), line(x - G, y, x + G, y)];
const gMinus = (x = BX, y = BY): Prim[] => [line(x - G, y, x + G, y)];
const gX = (x = BX, y = BY): Prim[] => [line(x - 2.25, y - 2.25, x + 2.25, y + 2.25), line(x + 2.25, y - 2.25, x - 2.25, y + 2.25)];
const gCheck = (x = BX, y = BY): Prim[] => [poly([[x - 2.75, y], [x - 0.75, y + 2], [x + 2.75, y - 2]])];
const gAlert = (x = BX, y = BY): Prim[] => [line(x, y - 2.75, x, y + 0.25), dot(x, y + 2.5)];
const gZap = (x = BX, y = BY): Prim[] => [poly([[x + 1, y - 3], [x - 2.25, y + 0.5], [x + 2.25, y - 0.5], [x - 1, y + 3]], { r: 0.5 })];
const gSearch = (x = BX, y = BY): Prim[] => [circle(x - 0.5, y - 0.5, 2.25), line(x + 1.15, y + 1.15, x + 2.75, y + 2.75)];
type Dir = 'down' | 'left' | 'up' | 'right';
function gArrow(dir: Dir, x = BX, y = BY): Prim[] {
  const k = { down: 0, left: 1, up: 2, right: 3 }[dir];
  const r = ([px, py]: Xy): Point => {
    let a = px;
    let b = py;
    for (let i = 0; i < k; i++) [a, b] = [-b, a];
    return [x + a, y + b];
  };
  const s = r([0, -G]);
  const e = r([0, G]);
  return [line(s[0], s[1], e[0], e[1]), poly([r([-2.5, 0.25]), r([0, G]), r([2.5, 0.25])])];
}

const pct = (x: number, y: number): Prim[] => [line(x - 2.5, y + 2.5, x + 2.5, y - 2.5), dot(x - 1.9, y - 1.9), dot(x + 1.9, y + 1.9)];

const tagPts: Point[] = [[3, 3, 2], [11.5, 3, 1], [21, 12.5, 1.5], [12.5, 21, 1.5], [3, 11.5, 1]];
const hTagPts = (m: boolean): Point[] =>
  ([[2.5, 6.5, 2], [15.5, 6.5, 1], [21.5, 12, 1], [15.5, 17.5, 1], [2.5, 17.5, 2]] as Point[]).map((p) =>
    m ? ([24 - p[0], p[1], p[2] ?? 0] as Point) : p,
  );
const hTag = (m: boolean, percent: boolean): Prim[] => [
  ...body(poly(hTagPts(m), { closed: true })),
  circle(m ? 8 : 16, 12, 1.25),
  ...(percent ? pct(m ? 15.5 : 8.5, 12) : []),
];

const pkgPts: Point[] = [[3.5, 8, 1], [5.5, 3.5, 1], [18.5, 3.5, 1], [20.5, 8, 1], [20.5, 20.5, 2.5], [3.5, 20.5, 2.5]];
const pkgInner = (): Prim[] => [line(3.5, 8, 20.5, 8), poly([[10, 3.5], [10, 11, 0.75], [14, 11, 0.75], [14, 3.5]])];
const pkg = (): Prim[] => [...body(poly(pkgPts, { closed: true })), ...pkgInner()];
const pkgB = (badge: Prim[]): Prim[] => [bite(pkgPts), ...pkgInner(), ...badge];

function truckBody(): Prim {
  const o = poly([[19, 17], [21.5, 17, 1.5], [21.5, 12.5, 1], [17.5, 8.5, 1], [14, 8.5, 1], [14, 4, 1], [2.5, 4, 2], [2.5, 17, 1.5], [5, 17]]) as PathPrim;
  const tail = 'A2 2 0 0 1 9 17H15A2 2 0 0 1 19 17Z';
  return path(o.d + tail, { sharp: o.sharp + tail, role: 'body' });
}
const truck = (): Prim[] => [truckBody(), circle(7, 17, 2), circle(17, 17, 2)];
const TX = 8.25;
const TY = 9.5;
const truckWith = (g: Prim[]): Prim[] => [...truck(), ...g];
const ring = (cx: number, cy: number, r: number): Point[] =>
  Array.from({ length: 49 }, (_, i): Point => [cx + r * dcos((i / 48) * 2 * Math.PI), cy + r * dsin((i / 48) * 2 * Math.PI)]);
const overWheel = (cx: number): Point[] =>
  Array.from({ length: 17 }, (_, i): Point => [cx - 2 * dcos((i / 16) * Math.PI), 17 - 2 * dsin((i / 16) * Math.PI)]);
const TRUCK_OFF_FRONT = 14.5;
const truckOffPts: Point[] = [
  [2.5, 4, 2], [14, 4, 1], [14, 8.5, 1], [17.5, 8.5, 1], [21.5, 12.5, 1], [21.5, 17, 1.5],
  ...overWheel(TRUCK_OFF_FRONT).reverse(), ...overWheel(7).reverse(), [2.5, 17, 1.5],
];

const caseRect = (): Point[] => rectPts(2.5, 7, 19, 13.5, 2.5);
const caseHandle = (): Prim => poly([[9, 7], [9, 4.5, 1], [15, 4.5, 1], [15, 7]]);

const bagPts: Point[] = [[5, 3, 1], [19, 3, 1], [20.5, 21, 2.5], [3.5, 21, 2.5]];
const bagPurse: Point[] = [[6, 9.5, 1.5], [18, 9.5, 1.5], [20.5, 20.5, 2.5], [3.5, 20.5, 2.5]];
const purseHandle = (): Prim => path('M8 9.5V8A4 4 0 0 1 16 8V9.5');
const basketPts: Point[] = [[2.5, 10, 1], [21.5, 10, 1], [19.5, 20.5, 2], [4.5, 20.5, 2]];
const basketHandle = (): Prim => path('M6.5 10A5.5 5.5 0 0 1 17.5 10');
const basketB = (g: Prim[]): Prim[] => [bite(basketPts), basketHandle(), line(7, 13.5, 7, 17.5), line(10, 13.5, 10, 16.5), ...g];

const cart = (): Prim[] => [
  ...body(poly([[5.01, 5.5, 0.75], [21.5, 5.5, 1], [19.75, 14.5, 1], [7.5, 14.5, 0.75]], { closed: true })),
  poly([[2.5, 2.75], [4.25, 2.75, 0.75], [7.5, 14.5, 1], [8, 17.25, 1], [19, 17.25]]),
  circle(9.25, 20.5, 1),
  circle(17.5, 20.5, 1),
];

const hexOut = radial(12, 12, [9.5], 6);
const hexIn = radial(12, 12, [9.1], 6);

const TICKET = 'M4.5 6H19.5A2 2 0 0 1 21.5 8V10A2 2 0 0 0 21.5 14V16A2 2 0 0 1 19.5 18H4.5A2 2 0 0 1 2.5 16V14A2 2 0 0 0 2.5 10V8A2 2 0 0 1 4.5 6Z';
const TICKET_SHARP = 'M2.5 6H21.5V10A2 2 0 0 0 21.5 14V18H2.5V14A2 2 0 0 0 2.5 10Z';

export const commerce = defineIcons('commerce', {
  'badge-percent': {
    tags: ['discount', 'sale'],
    draw: [...body(poly(radial(12, 12, [9.75, 8], 8), { closed: true, r: 1.25 })), ...pct(12, 12)],
  },
  bikini: {
    tags: ['swimwear', 'beach'],
    draw: [
      ...body(
        poly([[4.5, 10.5], [7.75, 4.5], [11, 10.5]], { closed: true, r: 1 }),
        poly([[13, 10.5], [16.25, 4.5], [19.5, 10.5]], { closed: true, r: 1 }),
        poly([[3.5, 13.5, 1], [20.5, 13.5, 1], [14.5, 20.5, 1.5], [9.5, 20.5, 1.5]], { closed: true }),
      ),
      line(2.5, 10.5, 21.5, 10.5),
    ],
  },
  'bow-tie': {
    tags: ['formal', 'suit'],
    draw: [
      ...body(poly([[2.5, 6.5, 1.5], [10, 10, 1], [14, 10, 1], [21.5, 6.5, 1.5], [21.5, 17.5, 1.5], [14, 14, 1], [10, 14, 1], [2.5, 17.5, 1.5]], { closed: true })),
      line(10, 10, 10, 14),
      line(14, 10, 14, 14),
    ],
  },
  box: {
    tags: ['cube', 'parcel'],
    draw: [...body(poly(hexOut, { closed: true, r: 1.5 })), poly([[hexIn[5][0], hexIn[5][1]], [12, 12], [hexIn[1][0], hexIn[1][1]]]), line(12, 12, 12, hexIn[3][1])],
  },
  bra: {
    tags: ['lingerie'],
    draw: [
      ...body(path('M3 17.5V14A4.5 4.5 0 0 1 12 14A4.5 4.5 0 0 1 21 14V17.5Z')),
      line(12, 14, 12, 17.5),
      line(4.98, 10.27, 6.5, 4),
      line(19.02, 10.27, 17.5, 4),
    ],
  },
  briefcase: {
    tags: ['work', 'business'],
    draw: [...body(poly(caseRect(), { closed: true })), caseHandle(), line(2.5, 12.5, 21.5, 12.5)],
  },
  'briefcase-arrow-down': {
    tags: ['work'],
    draw: [bite(caseRect()), caseHandle(), line(2.5, 12.5, 12.5, 12.5), ...gArrow('down')],
  },
  'briefcase-off': {
    draw: off([caseRect()], [[[9, 7], [9, 4.5, 1], [15, 4.5, 1], [15, 7]], [[2.5, 12.5], [21.5, 12.5]]]),
  },
  cap: {
    tags: ['baseball', 'hat'],
    draw: [
      ...body(path('M3.5 15A7.5 7.5 0 0 1 18.5 15Z'), poly([[11, 15], [20.5, 15, 1], [21.5, 18, 1], [13, 18, 1]], { closed: true })),
      path('M11 7.5C9.5 9.5 9 12 9 15'),
    ],
  },
  'clothes-button': {
    tags: ['sewing'],
    draw: [...body(circle(12, 12, 9)), circle(12, 12, 6.5), dot(9.75, 9.75), dot(14.25, 9.75), dot(9.75, 14.25), dot(14.25, 14.25)],
  },
  'concierge-bell': {
    tags: ['service', 'hotel', 'reception'],
    draw: [...body(path('M4 17A8 8 0 0 1 20 17Z')), line(2.5, 20, 21.5, 20), line(12, 9, 12, 5.5), line(10, 5.5, 14, 5.5)],
  },
  container: {
    tags: ['shipping', 'cargo'],
    draw: [...body(rect(2, 6, 20, 12, 1.5)), line(6, 9, 6, 15), line(10, 9, 10, 15), line(14, 9, 14, 15), line(18, 9, 18, 15)],
  },
  coupon: {
    tags: ['voucher', 'discount', 'ticket'],
    draw: [
      ...body(
        path('M4.5 6H19.5A2 2 0 0 1 21.5 8V10A2 2 0 0 0 21.5 14V16A2 2 0 0 1 19.5 18H4.5A2 2 0 0 1 2.5 16V14A2 2 0 0 0 2.5 10V8A2 2 0 0 1 4.5 6Z', {
          sharp: 'M2.5 6H21.5V10A2 2 0 0 0 21.5 14V18H2.5V14A2 2 0 0 0 2.5 10Z',
        }),
      ),
      ...pct(12, 12),
    ],
  },
  dress: {
    tags: ['clothing', 'fashion'],
    draw: [
      ...body(
        poly(
          [[8.75, 2.5, 0.5], [10, 2.5, 0.5], [12, 5, 1.5], [14, 2.5, 0.5], [15.25, 2.5, 0.5], [15.5, 8, 1.5], [14.5, 11, 1], [20, 20.5, 1.5], [4, 20.5, 1.5], [9.5, 11, 1], [8.5, 8, 1.5]],
          { closed: true },
        ),
      ),
      line(9.5, 11, 14.5, 11),
    ],
  },
  gem: {
    tags: ['diamond', 'jewel', 'premium'],
    draw: [
      ...body(poly([[6.5, 4, 1], [17.5, 4, 1], [21.5, 9.5, 1], [12, 21, 1], [2.5, 9.5, 1]], { closed: true })),
      line(2.5, 9.5, 21.5, 9.5),
      poly([[10, 4], [8.5, 9.5], [12, 20.5]]),
      poly([[14, 4], [15.5, 9.5], [12, 20.5]]),
    ],
  },
  gift: {
    draw: [
      ...body(rect(3, 8, 18, 4.5, 1.5)),
      poly([[4.5, 12.5], [4.5, 21, 2], [19.5, 21, 2], [19.5, 12.5]]),
      line(12, 8, 12, 21),
      path('M12 8C10.5 8 7 8 7 5.5A2.2 2.2 0 0 1 9.3 3.4C11 3.6 12 6 12 8Z'),
      path('M12 8C13.5 8 17 8 17 5.5A2.2 2.2 0 0 0 14.7 3.4C13 3.6 12 6 12 8Z'),
    ],
  },
  glasses: {
    tags: ['eyewear', 'spectacles'],
    draw: [...body(circle(6.5, 14, 4), circle(17.5, 14, 4)), path('M10.5 13.25A1.5 1.5 0 0 1 13.5 13.25'), line(2.6, 12.75, 4.5, 6.5), line(21.4, 12.75, 19.5, 6.5)],
  },
  handbag: {
    tags: ['purse'],
    draw: [...body(poly(bagPurse, { closed: true })), purseHandle(), line(10.5, 13, 13.5, 13)],
  },
  'handbag-search': {
    tags: ['purse', 'find'],
    draw: [bite(bagPurse), purseHandle(), line(9.5, 13, 12.5, 13), ...gSearch()],
  },
  hanger: {
    tags: ['clothes', 'wardrobe'],
    draw: [...body(poly([[12, 9, 1], [21, 16, 1.5], [20, 18, 1.5], [4, 18, 1.5], [3, 16, 1.5]], { closed: true })), path('M9.75 5.5A2.25 2.25 0 1 1 12 7.75V9')],
  },
  hat: {
    tags: ['fedora'],
    draw: [...body(poly([[6.5, 15], [7.5, 5.5, 2], [16.5, 5.5, 2], [17.5, 15]], { closed: true }), rect(2.5, 15, 19, 3.5, 1.75)), line(6.87, 11.5, 17.13, 11.5)],
  },
  jacket: {
    tags: ['coat', 'clothing'],
    draw: [
      ...body(poly([[9, 3, 1], [4.5, 4.5, 2], [3, 20.5, 1], [21, 20.5, 1], [19.5, 4.5, 2], [15, 3, 1], [12, 6.5, 0.75]], { closed: true })),
      line(12, 6.5, 12, 20.5),
      line(6.5, 9, 6.5, 20.5),
      line(17.5, 9, 17.5, 20.5),
    ],
  },
  lipstick: {
    tags: ['makeup', 'beauty', 'cosmetics'],
    draw: [...body(rect(7.5, 14, 9, 7.5, 1.5)), poly([[9, 14], [9, 10.5, 0.75], [15, 10.5, 0.75], [15, 14]]), poly([[10.25, 10.5], [10.25, 5.5, 1], [13.75, 3, 1], [13.75, 10.5]])],
  },
  luggage: {
    tags: ['suitcase', 'travel'],
    draw: [
      ...body(rect(6, 5.5, 12, 13.5, 2.5)),
      poly([[9.5, 5.5], [9.5, 3, 1], [14.5, 3, 1], [14.5, 5.5]]),
      line(10, 9, 10, 15.5),
      line(14, 9, 14, 15.5),
      dot(9, 21),
      dot(15, 21),
    ],
  },
  necktie: {
    tags: ['tie', 'formal'],
    draw: [
      ...body(
        poly([[9.5, 3, 0.75], [14.5, 3, 0.75], [13.5, 6.5, 0.5], [10.5, 6.5, 0.5]], { closed: true }),
        poly([[10.5, 6.5, 0.5], [13.5, 6.5, 0.5], [16, 17, 1], [12, 21.5, 1], [8, 17, 1]], { closed: true }),
      ),
    ],
  },
  package: { tags: ['parcel', 'delivery', 'shipping'], draw: pkg() },
  'package-alert': { tags: ['parcel'], draw: pkgB(gAlert()) },
  'package-arrow-down': { tags: ['parcel', 'receive'], draw: pkgB(gArrow('down')) },
  'package-arrow-left': { tags: ['parcel', 'return'], draw: pkgB(gArrow('left')) },
  'package-arrow-right': { tags: ['parcel', 'send'], draw: pkgB(gArrow('right')) },
  'package-arrow-up': { tags: ['parcel', 'send'], draw: pkgB(gArrow('up')) },
  'package-check': { tags: ['parcel', 'delivered'], draw: pkgB(gCheck()) },
  'package-minus': { tags: ['parcel', 'remove'], draw: pkgB(gMinus()) },
  'package-open': {
    tags: ['parcel', 'unbox'],
    draw: [
      ...body(poly(rectPts(3.5, 10, 17, 10.5, 2.5).map((p, i) => (i < 2 ? ([p[0], p[1], 1] as Point) : p)), { closed: true })),
      poly([[3.5, 10], [2.5, 5, 0.75], [8.5, 3.5, 0.75], [10.5, 10]]),
      poly([[20.5, 10], [21.5, 5, 0.75], [15.5, 3.5, 0.75], [13.5, 10]]),
    ],
  },
  'package-plus': { tags: ['parcel', 'add'], draw: pkgB(gPlus()) },
  'package-x': { tags: ['parcel', 'cancel'], draw: pkgB(gX()) },
  'package-zap': { tags: ['parcel', 'express'], draw: pkgB(gZap()) },
  pants: {
    tags: ['trousers', 'jeans'],
    draw: [...body(poly([[5, 3, 1], [19, 3, 1], [20, 20.5, 1], [14, 20.5, 1], [12, 9.5, 0.5], [10, 20.5, 1], [4, 20.5, 1]], { closed: true })), line(4.8, 6.5, 19.2, 6.5)],
  },
  'paper-bag': {
    tags: ['grocery', 'takeaway'],
    draw: [
      ...body(poly([[5, 4, 0.5], [7.33, 6, 0.5], [9.67, 4, 0.5], [12, 6, 0.5], [14.33, 4, 0.5], [16.67, 6, 0.5], [19, 4, 0.5], [19, 21, 2], [5, 21, 2]], { closed: true })),
      line(5, 9.5, 19, 9.5),
    ],
  },
  percent: { tags: ['discount', 'sale'], draw: [line(5, 19, 19, 5), circle(7, 7, 2.5), circle(17, 17, 2.5)] },
  'perfume-bottle': {
    tags: ['fragrance', 'beauty'],
    draw: [...body(rect(4.5, 10, 15, 11.5, 3.5)), rect(9, 3, 6, 4, 1), line(10.5, 7, 10.5, 10), line(13.5, 7, 13.5, 10)],
  },
  receipt: {
    tags: ['bill', 'invoice'],
    draw: [
      ...body(poly([[5, 2.5, 2], [19, 2.5, 2], [19, 21.5, 0.5], [16.67, 19.75, 0.5], [14.33, 21.5, 0.5], [12, 19.75, 0.5], [9.67, 21.5, 0.5], [7.33, 19.75, 0.5], [5, 21.5, 0.5]], { closed: true })),
      line(8.5, 7.5, 15.5, 7.5),
      line(8.5, 11.5, 15.5, 11.5),
      line(8.5, 15.5, 12.5, 15.5),
    ],
  },
  'ring-diamond': {
    tags: ['engagement', 'jewelry'],
    draw: [...body(poly([[9.25, 2.75, 0.5], [14.75, 2.75, 0.5], [16.5, 5, 0.5], [12, 9, 0.5], [7.5, 5, 0.5]], { closed: true })), circle(12, 15.25, 6.25)],
  },
  shirt: {
    tags: ['t-shirt', 'clothing'],
    draw: [
      ...body(
        poly(
          [[8.5, 3.5, 1], [3, 6.5, 1], [4.5, 11, 1], [7, 10, 0.5], [7, 20.5, 1.5], [17, 20.5, 1.5], [17, 10, 0.5], [19.5, 11, 1], [21, 6.5, 1], [15.5, 3.5, 1], [12, 5.5, 2]],
          { closed: true },
        ),
      ),
    ],
  },
  'shopping-bag': {
    tags: ['shop', 'buy'],
    draw: [...body(poly(bagPts, { closed: true })), line(4.67, 7, 19.33, 7), path('M8.5 10.5A3.5 3.5 0 0 0 15.5 10.5')],
  },
  'shopping-bag-check': {
    tags: ['shop', 'bought'],
    draw: [bite(bagPts), line(4.67, 7, 19.33, 7), path('M8.5 10A3.5 3.5 0 0 0 15.5 10'), ...gCheck()],
  },
  'shopping-basket': {
    tags: ['shop', 'grocery'],
    draw: [...body(poly(basketPts, { closed: true })), basketHandle(), line(9, 13.5, 9, 17.5), line(12, 13.5, 12, 17.5), line(15, 13.5, 15, 17.5)],
  },
  'shopping-basket-plus': { tags: ['shop', 'add'], draw: basketB(gPlus()) },
  'shopping-basket-search': { tags: ['shop', 'find'], draw: basketB(gSearch()) },
  'shopping-cart': { tags: ['shop', 'checkout'], draw: cart() },
  'shopping-cart-plus': { tags: ['shop', 'add'], draw: [...cart(), ...gPlus(13.25, 10)] },
  shorts: {
    tags: ['clothing'],
    draw: [...body(poly([[4, 4, 1], [20, 4, 1], [21.5, 16, 1], [14, 17.5, 1], [12, 11.5, 0.5], [10, 17.5, 1], [2.5, 16, 1]], { closed: true })), line(3.56, 7.5, 20.44, 7.5)],
  },
  skirt: {
    tags: ['clothing'],
    draw: [
      ...body(poly([[7.5, 4, 1], [16.5, 4, 1], [20.5, 19.5, 1.5], [3.5, 19.5, 1.5]], { closed: true })),
      line(6.73, 7, 17.27, 7),
      line(10, 7, 8.5, 19.5),
      line(14, 7, 15.5, 19.5),
    ],
  },
  sneaker: {
    tags: ['shoe', 'trainer'],
    draw: [
      ...body(poly([[2.5, 7.5, 1], [6.5, 7.5, 1], [8.5, 10, 1.5], [13, 11.5, 2], [19.5, 13.5, 3], [21.5, 17, 1.5], [21.5, 19, 1], [2.5, 19, 1]], { closed: true })),
      line(2.5, 16, 20.9, 16),
      line(10.5, 10.9, 9.75, 13),
      line(13.25, 11.6, 12.5, 13.6),
    ],
  },
  socks: {
    tags: ['clothing'],
    draw: [
      ...body(poly([[6.5, 3, 1], [13.5, 3, 1], [13.5, 11.5, 1], [19, 14.5, 2.5], [20, 18, 2], [17.5, 21, 2], [11, 19.5, 2.5], [6.5, 15, 3]], { closed: true })),
      line(6.5, 6.5, 13.5, 6.5),
    ],
  },
  store: {
    tags: ['shop', 'storefront', 'market'],
    draw: [
      ...body(poly([[4.5, 3, 1], [19.5, 3, 1], [21.5, 8.5, 1], [20, 8.5], [20, 20.5, 1.5], [4, 20.5, 1.5], [4, 8.5], [2.5, 8.5, 1]], { closed: true })),
      line(2.5, 8.5, 21.5, 8.5),
      line(9, 3, 8, 8.5),
      line(12, 3, 12, 8.5),
      line(15, 3, 16, 8.5),
      poly([[10, 20.5], [10, 15, 1], [14, 15, 1], [14, 20.5]]),
    ],
  },
  sunglasses: {
    tags: ['eyewear', 'summer'],
    draw: [
      ...body(path('M2.5 9.5H10.5V12A4 4 0 0 1 2.5 12Z'), path('M13.5 9.5H21.5V12A4 4 0 0 1 13.5 12Z')),
      line(10.5, 10.5, 13.5, 10.5),
    ],
  },
  tag: {
    tags: ['label'],
    draw: [
      ...body(poly([[3, 3, 2], [11.5, 3, 1], [21, 12.5, 1.5], [12.5, 21, 1.5], [3, 11.5, 1]], { closed: true })),
      circle(7.75, 7.75, 1.25),
    ],
  },
  'tag-horizontal-end': { tags: ['label', 'price'], draw: hTag(false, false) },
  'tag-horizontal-end-percent': { tags: ['label', 'discount'], draw: hTag(false, true) },
  'tag-horizontal-start': { tags: ['label', 'price'], draw: hTag(true, false) },
  'tag-horizontal-start-percent': { tags: ['label', 'discount'], draw: hTag(true, true) },
  'tag-off': { tags: ['label'], draw: off([tagPts.map((p) => [24 - p[0], p[1], p[2] ?? 0] as Point)], [], [circle(16.25, 7.75, 1.25)]) },
  tags: {
    tags: ['labels'],
    draw: [
      ...body(...place([poly(tagPts, { closed: true })], 0.8, 10.25, 12.5)),
      ...place([circle(7.75, 7.75, 1.25)], 0.8, 10.25, 12.5),
      poly([[13.6, 5.1], [21.5, 13, 1.5], [14.5, 20]]),
    ],
  },
  truck: { tags: ['delivery', 'shipping', 'lorry'], draw: truck() },
  'truck-arrow-down': { tags: ['delivery'], draw: truckWith(gArrow('down', TX, TY)) },
  'truck-arrow-left': { tags: ['delivery', 'return'], draw: truckWith(gArrow('left', TX, TY)) },
  'truck-arrow-right': { tags: ['delivery', 'dispatch'], draw: truckWith(gArrow('right', TX, TY)) },
  'truck-arrow-up': { tags: ['delivery'], draw: truckWith(gArrow('up', TX, TY)) },
  'truck-check': { tags: ['delivered'], draw: truckWith(gCheck(TX, TY)) },
  'truck-electric': { tags: ['ev', 'delivery'], draw: truckWith(gZap(TX, TY)) },
  'truck-fast': {
    tags: ['express', 'delivery', 'shipping'],
    draw: [...place(truck(), 0.7, 14.75, 12), line(2.5, 9, 6, 9), line(3.5, 12.5, 6, 12.5)],
  },
  'truck-minus': { tags: ['delivery'], draw: truckWith(gMinus(TX, TY)) },
  'truck-off': {
    tags: ['delivery'],
    // The front axle sits under the back of the cab, where its wheel keeps an arc beside the slash.
    draw: off([truckOffPts], [ring(7, 17, 2), ring(TRUCK_OFF_FRONT, 17, 2)]),
  },
  'truck-plus': { tags: ['delivery'], draw: truckWith(gPlus(TX, TY)) },
  'truck-x': { tags: ['delivery', 'cancel'], draw: truckWith(gX(TX, TY)) },
  underwear: {
    tags: ['briefs', 'clothing'],
    draw: [...body(poly([[2.5, 6, 1], [21.5, 6, 1], [21.5, 10, 1], [15, 18, 1.5], [9, 18, 1.5], [2.5, 10, 1]], { closed: true })), line(2.5, 9, 21.5, 9)],
  },
  weight: {
    tags: ['mass', 'heavy'],
    draw: [...body(poly([[6.5, 9.5, 1.5], [17.5, 9.5, 1.5], [20.5, 20.5, 2.5], [3.5, 20.5, 2.5]], { closed: true })), circle(12, 5, 2.25)],
  },
  'weight-tilde': {
    tags: ['approximate', 'mass'],
    draw: [
      ...body(poly([[6.5, 9.5, 1.5], [17.5, 9.5, 1.5], [20.5, 20.5, 2.5], [3.5, 20.5, 2.5]], { closed: true })),
      circle(12, 5, 2.25),
      path('M8.5 15.25C9.5 13.5 10.75 13.5 12 14.75S14.5 16 15.5 14.25'),
    ],
  },
  boxes: {
    tags: ['inventory', 'stock', 'warehouse'],
    draw: [
      ...body(poly([[2.5, 21.5, 2], [2.5, 12.5, 1.5], [6.75, 12.5], [6.75, 3.5, 1.5], [17.25, 3.5, 1.5], [17.25, 12.5], [21.5, 12.5, 1.5], [21.5, 21.5, 2]], { closed: true })),
      line(6.75, 12.5, 17.25, 12.5),
      line(12, 12.5, 12, 21.5),
      line(6.75, 7.5, 17.25, 7.5),
      line(2.5, 16.5, 21.5, 16.5),
    ],
  },
  ticket: {
    tags: ['admission', 'event', 'pass'],
    draw: [...body(path(TICKET, { sharp: TICKET_SHARP })), dot(15, 8.75), dot(15, 12), dot(15, 15.25)],
  },
});
