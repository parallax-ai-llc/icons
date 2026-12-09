import { body, circle, defineIcons, dhypot, dot, edge, line, path, place, plate, poly, radial, rect, type Point, type Prim } from '../core.ts';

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

const dollar = (): Prim[] => [
  path('M16.25 7.75C15.75 6.25 14.25 5.25 12 5.25C9.25 5.25 7.75 6.75 7.75 8.5C7.75 10.5 9.5 11.25 12 12C14.5 12.75 16.25 13.5 16.25 15.5C16.25 17.25 14.75 18.75 12 18.75C9.75 18.75 8.25 17.75 7.75 16.25'),
  line(12, 2.75, 12, 21.25),
];

const note = (): Point[] => rectPts(2.5, 6, 19, 12, 2.5);
const note2 = (): Point[] => rectPts(2.5, 6, 19, 12, 1);
const noteArcs = (all: boolean): Prim[] => [
  path('M2.5 9A3 3 0 0 0 5.5 6'),
  path('M18.5 6A3 3 0 0 0 21.5 9'),
  path('M5.5 18A3 3 0 0 0 2.5 15'),
  ...(all ? [path('M21.5 15A3 3 0 0 0 18.5 18')] : []),
];
const noteB = (g: Prim[]): Prim[] => [bite(note()), circle(8.75, 12, 2.5), ...g];
const note2B = (g: Prim[]): Prim[] => [bite(note2()), ...noteArcs(false), circle(9.25, 12, 2.5), ...g];

const card = (): Point[] => rectPts(2.5, 4.5, 19, 14, 3);
const cardB = (g: Prim[]): Prim[] => [bite(card()), line(2.5, 9.5, 21.5, 9.5), line(6, 14.5, 9, 14.5), ...g];

const bagPts: Point[] = [[9.5, 8, 1], [14.5, 8, 1], [20.5, 14.5, 6], [20.5, 20.5, 3], [3.5, 20.5, 3], [3.5, 14.5, 6]];
const bagTop = (): Prim => body(poly([[9.5, 8, 0.5], [8, 3.5, 1], [16, 3.5, 1], [14.5, 8, 0.5]], { closed: true }))[0];
const bag = (): Prim[] => [...body(poly(bagPts, { closed: true })), bagTop()];
const bagB = (g: Prim[]): Prim[] => [bite(bagPts), bagTop(), ...g];

const bar = (x: number, y: number): Prim => poly([[x + 1.5, y, 0.75], [x + 8, y, 0.75], [x + 9.5, y + 6, 0.75], [x, y + 6, 0.75]], { closed: true });

export const finance = defineIcons('finance', {
  atm: {
    tags: ['cash', 'withdraw', 'bank'],
    draw: [
      ...body(rect(2.5, 3.5, 19, 7.5, 2.5)),
      line(6, 7.25, 18, 7.25),
      poly([[7, 7.25], [7, 20.5, 1.5], [17, 20.5, 1.5], [17, 7.25]]),
      circle(12, 15.5, 2),
    ],
  },
  'badge-dollar-sign': {
    tags: ['price', 'money'],
    draw: [...body(poly(radial(12, 12, [9.75, 8], 8), { closed: true, r: 1.25 })), ...place(dollar(), 0.5)],
  },
  banknote: { tags: ['money', 'cash', 'bill'], draw: [...body(poly(note(), { closed: true })), circle(12, 12, 2.5), dot(6, 12), dot(18, 12)] },
  'banknote-2': { tags: ['money', 'cash', 'bill'], draw: [...body(poly(note2(), { closed: true })), ...noteArcs(true), circle(12, 12, 2.5)] },
  'banknote-2-check': { tags: ['paid', 'cash'], draw: note2B(gCheck()) },
  'banknote-2-minus': { tags: ['cash'], draw: note2B(gMinus()) },
  'banknote-2-plus': { tags: ['cash'], draw: note2B(gPlus()) },
  'banknote-2-x': { tags: ['cash'], draw: note2B(gX()) },
  'banknote-check': { tags: ['paid', 'cash'], draw: noteB(gCheck()) },
  'banknote-minus': { tags: ['cash'], draw: noteB(gMinus()) },
  'banknote-plus': { tags: ['cash'], draw: noteB(gPlus()) },
  'banknote-x': { tags: ['cash'], draw: noteB(gX()) },
  bitcoin: {
    tags: ['crypto', 'btc'],
    draw: [
      path('M6.5 5.5H13.5A3.25 3.25 0 0 1 13.5 12H8.5M8.5 12H14.5A3.25 3.25 0 0 1 14.5 18.5H6.5'),
      line(8.5, 5.5, 8.5, 18.5),
      line(10, 3, 10, 5.5),
      line(13, 3, 13, 5.5),
      line(10, 18.5, 10, 21),
      line(13, 18.5, 13, 21),
    ],
  },
  'card-chip': {
    tags: ['emv', 'payment'],
    draw: [
      ...body(rect(4.5, 5.5, 15, 13, 2.5)),
      rect(9, 10, 6, 4, 1),
      line(4.5, 10, 9, 10),
      line(4.5, 14, 9, 14),
      line(15, 10, 19.5, 10),
      line(15, 14, 19.5, 14),
      line(12, 5.5, 12, 10),
      line(12, 14, 12, 18.5),
    ],
  },
  coin: { tags: ['money', 'credit'], draw: [...body(circle(12, 12, 9)), circle(12, 12, 6)] },
  coins: {
    tags: ['credits', 'money'],
    draw: [...body(circle(9, 9, 6)), path('M16.75 9.4A6 6 0 1 1 9.4 16.75')],
  },
  'credit-card': { tags: ['payment'], draw: [...body(rect(2.5, 5, 19, 14, 3)), line(2.5, 10, 21.5, 10), line(6, 15, 9, 15)] },
  'credit-card-2': {
    tags: ['payment', 'debit'],
    draw: [...body(rect(2.5, 5, 19, 14, 3)), rect(5.5, 8.5, 4.5, 3.5, 1), line(6, 15.5, 8, 15.5), line(10.5, 15.5, 12.5, 15.5), line(15, 15.5, 17, 15.5)],
  },
  'credit-card-check': { tags: ['paid', 'payment'], draw: cardB(gCheck()) },
  'credit-card-minus': { tags: ['payment'], draw: cardB(gMinus()) },
  'credit-card-off': { tags: ['payment', 'declined'], draw: off([rectPts(2.5, 5, 19, 14, 3)], [[[2.5, 10], [21.5, 10]], [[6, 15], [9, 15]]]) },
  'credit-card-plus': { tags: ['payment', 'add'], draw: cardB(gPlus()) },
  'credit-card-x': { tags: ['payment', 'declined'], draw: cardB(gX()) },
  'dollar-sign': { tags: ['usd', 'money', 'currency'], draw: dollar() },
  euro: {
    tags: ['eur', 'currency'],
    draw: [path('M17.5 6.64A7 7 0 1 0 17.5 17.36'), line(4, 10, 13, 10), line(4, 14, 12, 14)],
  },
  'gold-bars': { tags: ['bullion', 'wealth'], draw: body(bar(7.25, 6.75), bar(2.5, 12.75), bar(12, 12.75)) },
  'hand-coins': {
    tags: ['payment', 'savings', 'donate'],
    draw: [
      ...body(circle(16, 7, 3.5)),
      circle(8.5, 8, 2.5),
      path('M2.5 14H6L9.5 15.5H13A1.5 1.5 0 0 1 13 18.5H9'),
      path('M2.5 20.5H12.5L20 15.5A1.5 1.5 0 0 0 18 13.25L14.25 15.75'),
    ],
  },
  'indian-rupee': {
    tags: ['inr', 'currency'],
    draw: [line(6, 4, 18, 4), line(6, 8.5, 18, 8.5), path('M6 4H9.5C12.5 4 14.5 6 14.5 8.5S12.5 13 9.5 13H6L15 20.5')],
  },
  'japanese-yen': {
    tags: ['jpy', 'currency'],
    draw: [poly([[6.5, 3.5], [12, 11], [17.5, 3.5]]), line(12, 11, 12, 20.5), line(7.5, 13, 16.5, 13), line(7.5, 16.5, 16.5, 16.5)],
  },
  'money-bag': { tags: ['sack', 'savings'], draw: bag() },
  'money-bag-check': { tags: ['paid'], draw: bagB(gCheck()) },
  'money-bag-dollar-sign': { tags: ['sack', 'usd'], draw: [...bag(), ...place(dollar(), 0.42, 12, 14.5)] },
  'money-bag-minus': { draw: bagB(gMinus()) },
  'money-bag-plus': { draw: bagB(gPlus()) },
  'money-bag-x': { draw: bagB(gX()) },
  'piggy-bank': {
    tags: ['savings', 'deposit'],
    draw: [
      ...body(path('M4 13A7.5 5.5 0 0 1 19 13A7.5 5.5 0 0 1 4 13Z')),
      rect(19, 11, 2.5, 4, 1),
      line(8, 17.8, 8, 20.5),
      line(15, 17.8, 15, 20.5),
      poly([[8.5, 7.9], [9, 4.75, 0.5], [12, 7.55]]),
      dot(15.5, 11.5),
      path('M4 12C2.75 12 2.25 10.5 3.25 9.75'),
    ],
  },
  'pound-sterling': {
    tags: ['gbp', 'currency'],
    draw: [path('M17 6.5C16.5 4.5 15 3.5 13 3.5C10.5 3.5 9 5 9 7.5V15C9 17 8 19 6.5 20.5H18'), line(6.5, 12, 13.5, 12)],
  },
  'swiss-franc': { tags: ['chf', 'currency'], draw: [poly([[10, 21], [10, 3.5], [18, 3.5]]), line(10, 11, 16, 11), line(6, 16, 14, 16)] },
  treasure: {
    tags: ['chest', 'reward', 'loot'],
    draw: [
      ...body(poly([[3, 4.5, 3.5], [21, 4.5, 3.5], [21, 20.5, 2], [3, 20.5, 2]], { closed: true })),
      line(3, 10.5, 10, 10.5),
      line(14, 10.5, 21, 10.5),
      rect(10, 8.5, 4, 4.5, 1),
    ],
  },
  wallet: {
    tags: ['money', 'payment'],
    draw: [
      ...body(rect(2.5, 6, 19, 14.5, 3)),
      poly([[5, 6], [15.5, 3, 1], [17.5, 6]]),
      poly([[21.5, 10.5], [16.5, 10.5, 1.5], [16.5, 16, 1.5], [21.5, 16]]),
      dot(19, 13.25),
    ],
  },
  'wallet-cards': {
    tags: ['money', 'payment'],
    draw: [
      ...body(rect(2.5, 9.5, 19, 11, 3)),
      poly([[4.5, 9.5], [4.5, 7, 1.5], [19.5, 7, 1.5], [19.5, 9.5]]),
      poly([[6.5, 7], [6.5, 4.5, 1.5], [17.5, 4.5, 1.5], [17.5, 7]]),
      poly([[21.5, 13], [16.5, 13, 1.5], [16.5, 17.5, 1.5], [21.5, 17.5]]),
      dot(19, 15.25),
    ],
  },
});
