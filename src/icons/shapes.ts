import { body, circle, dacos, dasin, datan2, dcos, defineIcons, dhypot, dot, dsin, edge, line, path, plate, poly, radial, rect, type Point, type Prim } from '../core.ts';

type XY = [number, number];
const RAD = Math.PI / 180;
const n3 = (v: number) => Math.round(v * 1000) / 1000;
const at = (cx: number, cy: number, r: number, a: number): XY => [cx + r * dcos(a * RAD), cy + r * dsin(a * RAD)];
const xy = (p: XY) => `${n3(p[0])} ${n3(p[1])}`;

function arc(cx: number, cy: number, r: number, a0: number, a1: number): Prim {
  return path(`M${xy(at(cx, cy, r, a0))}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${xy(at(cx, cy, r, a1))}`);
}

function pie(cx: number, cy: number, r: number, a0: number, a1: number): Prim[] {
  if (a1 - a0 >= 360) return body(circle(cx, cy, r));
  const large = a1 - a0 > 180 ? 1 : 0;
  return body(path(`M${cx} ${cy}L${xy(at(cx, cy, r, a0))}A${r} ${r} 0 ${large} 1 ${xy(at(cx, cy, r, a1))}Z`));
}

function dashedRing(cx: number, cy: number, r: number, n = 8, gap = 24): Prim[] {
  const step = 360 / n;
  const out: Prim[] = [];
  for (let i = 0; i < n; i++) {
    const a = -90 + i * step;
    out.push(arc(cx, cy, r, a - (step - gap) / 2, a + (step - gap) / 2));
  }
  return out;
}

function dashedArc(cx: number, cy: number, r: number, a0: number, a1: number, gap = 18, dash = 18): Prim[] {
  const span = a1 - a0;
  const k = Math.max(1, Math.floor((span - gap) / (dash + gap)));
  const d = (span - gap * (k + 1)) / k;
  const out: Prim[] = [];
  for (let i = 0; i < k; i++) {
    const s = a0 + gap + i * (d + gap);
    out.push(arc(cx, cy, r, s, s + d));
  }
  return out;
}

function ringExcept(cx: number, cy: number, r: number, cuts: [number, number][]): Prim[] {
  const iv = cuts
    .map(([c, h]) => {
      const m = ((c % 360) + 360) % 360;
      return [m - h, m + h] as XY;
    })
    .sort((a, b) => a[0] - b[0]);
  const out: Prim[] = [];
  for (let i = 0; i < iv.length; i++) {
    const s = iv[i][1];
    const e = i + 1 < iv.length ? iv[i + 1][0] : iv[0][0] + 360;
    if (e - s > 1) out.push(arc(cx, cy, r, s, e));
  }
  return out;
}

const BADGE: XY = [18, 18];
const BADGE_CUT = 5.75;

function badgeCut(cx: number, cy: number, r: number): [number, number] {
  const dx = BADGE[0] - cx;
  const dy = BADGE[1] - cy;
  const d = dhypot(dx, dy);
  const cos = (r * r + d * d - BADGE_CUT * BADGE_CUT) / (2 * r * d);
  return [datan2(dy, dx) / RAD, dacos(Math.max(-1, Math.min(1, cos))) / RAD];
}

const ringBadge = (cx: number, cy: number, r: number) => [
  ...plate(circle(cx, cy, r)),
  ...edge(...ringExcept(cx, cy, r, [badgeCut(cx, cy, r)])),
];

const slashCuts = (r: number): [number, number][] => {
  const h = dasin(2.4 / r) / RAD;
  return [[45, h], [225, h]];
};

const badgePlus = () => [line(18, 14.5, 18, 21.5), line(14.5, 18, 21.5, 18)];
const badgeCheck = () => [poly([[14.5, 18], [16.75, 20.25], [21.25, 15.75]])];
const badgeLock = () => [
  rect(14.5, 17.5, 7, 4.5, 1),
  path('M16.25 17.5V16.25A1.75 1.75 0 0 1 19.75 16.25V17.5'),
];

function rayHit(verts: XY[], cx: number, cy: number, a: number): XY {
  const dx = dcos(a * RAD);
  const dy = dsin(a * RAD);
  for (let i = 0; i < verts.length; i++) {
    const p = verts[i];
    const q = verts[(i + 1) % verts.length];
    const ex = q[0] - p[0];
    const ey = q[1] - p[1];
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((p[0] - cx) * ey - (p[1] - cy) * ex) / den;
    const s = ((p[0] - cx) * dy - (p[1] - cy) * dx) / den;
    if (t > 0 && s >= -1e-9 && s <= 1 + 1e-9) return [cx + t * dx, cy + t * dy];
  }
  return [cx, cy];
}

function polySector(pts: Point[], a0: number, a1: number, r = 0.75, cx = 12, cy = 12): Prim[] {
  const verts = pts.map((p) => [p[0], p[1]] as XY);
  if (a1 - a0 >= 360) return body(poly(verts, { closed: true, r }));
  const inside = verts
    .map((v) => {
      const ang = datan2(v[1] - cy, v[0] - cx) / RAD;
      return { v, a: a0 + ((((ang - a0) % 360) + 360) % 360) };
    })
    .filter((o) => o.a > a0 + 1e-6 && o.a < a1 - 1e-6)
    .sort((x, y) => x.a - y.a)
    .map((o) => o.v);
  const out: Point[] = [[cx, cy], rayHit(verts, cx, cy, a0), ...inside, rayHit(verts, cx, cy, a1)];
  return body(poly(out, { closed: true, r }));
}

const along = (p: XY, q: XY, d: number): XY => {
  const l = dhypot(q[0] - p[0], q[1] - p[1]);
  return [p[0] + ((q[0] - p[0]) * d) / l, p[1] + ((q[1] - p[1]) * d) / l];
};

function dashedPieces(pts: XY[], arm: number, mids: number, midLen: number, r: number): Point[][] {
  const n = pts.length;
  const out: Point[][] = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const prev = pts[(i - 1 + n) % n];
    const next = pts[(i + 1) % n];
    out.push([along(p, prev, arm), [p[0], p[1], r], along(p, next, arm)]);
    const l = dhypot(next[0] - p[0], next[1] - p[1]);
    const g = (l - 2 * arm - mids * midLen) / (mids + 1);
    for (let k = 0; k < mids; k++) {
      const s = arm + g + k * (midLen + g);
      out.push([along(p, next, s), along(p, next, s + midLen)]);
    }
  }
  return out;
}

const dashed = (pts: XY[], arm: number, mids: number, midLen: number, r: number, keep: (p: Point[]) => boolean = () => true) =>
  dashedPieces(pts, arm, mids, midLen, r).filter(keep).map((p) => poly(p));

function dashPolyline(pts: XY[], dash: number, gap: number, r = 1.5, minLead = 1.75): Prim[] {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += dhypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const k = Math.floor((total - 2 * minLead + gap) / (dash + gap));
  const lead = (total - (k * dash + (k - 1) * gap)) / 2;
  const out: Prim[] = [];
  let cur: Point[] = [];
  let on = lead <= 0;
  let left = on ? dash : lead;
  if (on) cur.push(pts[0]);
  for (let i = 1; i < pts.length; i++) {
    let a = pts[i - 1];
    const b = pts[i];
    let seg = dhypot(b[0] - a[0], b[1] - a[1]);
    while (seg > 1e-9) {
      if (seg <= left) {
        left -= seg;
        if (on) cur.push(i < pts.length - 1 ? [b[0], b[1], r] : b);
        seg = 0;
      } else {
        const m = along(a, b, left);
        seg -= left;
        if (on) {
          cur.push(m);
          out.push(poly(cur));
          cur = [];
        } else {
          cur = [m];
        }
        on = !on;
        left = on ? dash : gap;
        a = m;
      }
    }
  }
  if (on && cur.length > 1) out.push(poly(cur));
  return out;
}

const R = 9.5;
const IR = 5.75;
const ring = () => circle(12, 12, R);

const SQ: XY[] = [[3, 3], [21, 3], [21, 21], [3, 21]];
const square = () => rect(3, 3, 18, 18, 3);
const innerSquare = radial(12, 12, [5 * Math.SQRT2], 4, 45);
const squareDashed = () => dashed(SQ, 3.5, 1, 3.5, 3);

const HEX = radial(12, 12, [9.75], 6);
const innerHex = radial(12, 12, [5.5], 6);
const hexOutline = () => poly(HEX, { closed: true, r: 1.5 });

const TRI: XY[] = [[12, 3], [21.5, 20], [2.5, 20]];
const DIAMOND: Point[] = [[12, 2.5], [21.5, 12], [12, 21.5], [2.5, 12]];
const diamond = () => body(poly(DIAMOND, { closed: true, r: 2 }));
const PENTA = radial(12, 12.9, [10], 5);

const check = () => poly([[8, 12.25], [10.75, 15], [16, 9.25]]);
const plus = () => [line(12, 8, 12, 16), line(8, 12, 16, 12)];
const minus = () => line(8, 12, 16, 12);

const progress = (p: number, glyph: Prim[] = []) => [arc(12, 12, R, -90, -90 + p), ...dashedArc(12, 12, R, -90 + p, 270), ...glyph];

const pip = (x: number, y: number) => dot(x, y);
const DA = 7.75;
const DB = 16.25;
const die = (...pips: XY[]) => [...body(rect(3, 3, 18, 18, 3.5)), ...pips.map(([x, y]) => pip(x, y))];

const HEX8: XY[] = [[12, 2.5], [20.5, 7.25], [20.5, 16.75], [12, 21.5], [3.5, 16.75], [3.5, 7.25]];
const hexDie = () => body(poly(HEX8, { closed: true, r: 1.5 }));

const PUZZLE = 'M9 7H12A2.75 2.75 0 1 1 16 7H19A2 2 0 0 1 21 9V19A2 2 0 0 1 19 21H9A2 2 0 0 1 7 19V16A2.75 2.75 0 1 1 7 12V9A2 2 0 0 1 9 7Z';
const PUZZLE_SHARP = 'M7 7H12A2.75 2.75 0 1 1 16 7H21V21H7V16A2.75 2.75 0 1 1 7 12Z';
const puzzle = () => body(path(PUZZLE, { sharp: PUZZLE_SHARP }));

const LA: Point[] = [[3, 3, 2.5], [15, 3, 2.5], [15, 9, 1], [9, 9, 1], [9, 15, 1], [3, 15, 2.5]];
const LB: Point[] = [[15, 9, 1], [21, 9, 2.5], [21, 21, 2.5], [9, 21, 2.5], [9, 15, 1], [15, 15, 1]];

function spiral(): Prim {
  // Five half turns, 1.8 apart, centred in the grid.
  const step = 1.8;
  const y = 11.1;
  const c0 = 12 + step;
  const c1 = 12;
  let d = `M${c1} ${y}`;
  for (let i = 1; i <= 5; i++) {
    const r = n3(step * i);
    const x = i % 2 ? c1 - r : c0 + r;
    d += `A${r} ${r} 0 0 1 ${n3(x)} ${y}`;
  }
  return path(d);
}

export const shapes = defineIcons('shapes', {
  circle: { tags: ['round', 'ellipse'], draw: body(ring()) },
  'circle-full': { tags: ['complete', 'pie'], draw: [ring(), ...pie(12, 12, IR, -90, 270)] },
  'circle-half': { tags: ['pie', 'progress'], draw: [ring(), ...pie(12, 12, IR, -90, 90)] },
  'circle-quarter': { tags: ['pie', 'progress'], draw: [ring(), ...pie(12, 12, IR, -90, 0)] },
  'circle-three-quarter': { tags: ['pie', 'progress'], draw: [ring(), ...pie(12, 12, IR, -90, 180)] },
  'circle-three-eighth': { tags: ['pie', 'progress'], draw: [ring(), ...pie(12, 12, IR, -90, 45)] },
  'circle-five-eighth': { tags: ['pie', 'progress'], draw: [ring(), ...pie(12, 12, IR, -90, 135)] },
  'circle-seven-eighth': { tags: ['pie', 'progress'], draw: [ring(), ...pie(12, 12, IR, -90, 225)] },
  'circle-dashed': { tags: ['draft', 'todo'], draw: dashedRing(12, 12, R) },
  'circle-dashed-full': { tags: ['done'], draw: [...dashedRing(12, 12, R), ...pie(12, 12, IR, -90, 270)] },
  'circle-dashed-half': { tags: ['in progress'], draw: [...dashedRing(12, 12, R), ...pie(12, 12, IR, -90, 90)] },
  'circle-dashed-quarter': { tags: ['started'], draw: [...dashedRing(12, 12, R), ...pie(12, 12, IR, -90, 0)] },
  'circle-dashed-three-quarter': { tags: ['review'], draw: [...dashedRing(12, 12, R), ...pie(12, 12, IR, -90, 180)] },
  'circle-dashed-check': { tags: ['done', 'task'], draw: [...dashedRing(12, 12, R), check()] },
  'circle-dashed-plus': { tags: ['add', 'new'], draw: [...dashedRing(12, 12, R), ...plus()] },
  'circle-dashed-minus': { tags: ['remove'], draw: [...dashedRing(12, 12, R), minus()] },
  'circle-dashed-user': {
    tags: ['avatar', 'guest'],
    draw: [...dashedRing(12, 12, R), ...body(circle(12, 9.5, 2.75)), path('M7.5 17.25A5.25 5.25 0 0 1 16.5 17.25')],
  },
  'circle-dot-dashed': { tags: ['target', 'pending'], draw: [...dashedRing(12, 12, R), ...body(circle(12, 12, 2.5))] },
  'circle-dot-lock': { tags: ['private', 'locked'], draw: [...ringBadge(12, 12, R), circle(11, 11, 2.5), ...badgeLock()] },
  'circle-check-plus': {
    tags: ['add', 'done'],
    draw: [...ringBadge(12, 12, R), poly([[7, 11.5], [9.5, 14], [14, 9]]), ...badgePlus()],
  },
  'circle-check-line': {
    tags: ['done', 'complete'],
    draw: [...body(circle(12, 10, 7.25)), poly([[8.75, 10.25], [11, 12.5], [15.25, 8]]), line(5, 20.75, 19, 20.75)],
  },
  'circle-off': { tags: ['disabled'], draw: [...plate(ring()), ...edge(...ringExcept(12, 12, R, slashCuts(R))), line(3, 3, 21, 21)] },
  'circle-slash-2': { tags: ['divide', 'none'], draw: [...body(ring()), line(8.25, 15.75, 15.75, 8.25)] },
  'circle-progress-half': { tags: ['loading'], draw: progress(180) },
  'circle-progress-quarter': { tags: ['loading'], draw: progress(90) },
  'circle-progress-three-quarter': { tags: ['loading'], draw: progress(270) },
  'circle-progress-check': { tags: ['done'], draw: progress(270, [check()]) },
  'circle-progress-plus': { tags: ['add'], draw: progress(270, plus()) },
  'circle-progress-x': { tags: ['cancel', 'failed'], draw: progress(270, [line(9.25, 9.25, 14.75, 14.75), line(14.75, 9.25, 9.25, 14.75)]) },
  'circle-progress-arrow-up': {
    tags: ['upload'],
    draw: progress(270, [line(12, 16.5, 12, 7.75), poly([[8.75, 11], [12, 7.75], [15.25, 11]])]),
  },
  'circle-progress-arrow-down': {
    tags: ['download'],
    draw: progress(270, [line(12, 7.5, 12, 16.25), poly([[8.75, 13], [12, 16.25], [15.25, 13]])]),
  },
  'circle-progress-pause': { draw: progress(270, [line(10, 8.75, 10, 15.25), line(14, 8.75, 14, 15.25)]) },
  'circle-progress-play': { draw: progress(270, body(poly([[10, 8.25], [16, 12], [10, 15.75]], { closed: true, r: 1.25 }))) },
  'circle-progress-stop': { draw: progress(270, body(rect(9, 9, 6, 6, 1.25))) },
  'circle-square': {
    tags: ['shapes', 'overlap'],
    draw: [path('M14.66 7A6 6 0 1 0 7 14.66'), ...body(rect(10, 10, 11, 11, 2.5))],
  },
  'circle-square-dashed': {
    tags: ['shapes', 'selection'],
    draw: [
      ...body(circle(9, 9, 6)),
      poly([[17.5, 10], [21, 10, 2.5], [21, 13.5]]),
      poly([[21, 17.5], [21, 21, 2.5], [17.5, 21]]),
      poly([[13.5, 21], [10, 21, 2.5], [10, 17.5]]),
    ],
  },
  circles: { tags: ['venn', 'overlap'], draw: [...body(circle(8.75, 12, 6.25)), circle(15.25, 12, 6.25)] },
  'circles-check': {
    tags: ['venn', 'match'],
    draw: [...body(circle(8.25, 10, 5.5)), ...ringBadge(14.25, 10, 5.5), ...badgeCheck()],
  },
  'circles-dashed': { tags: ['venn', 'draft'], draw: [...body(circle(8.75, 12, 6.25)), ...dashedRing(15.25, 12, 6.25, 6, 26)] },
  'circles-three': { tags: ['venn'], draw: [...body(circle(12, 7.75, 5)), circle(7.5, 15.75, 5), circle(16.5, 15.75, 5)] },
  'circles-five': {
    tags: ['rings'],
    draw: [
      ...body(circle(4.75, 10.25, 2.5), circle(12, 10.25, 2.5), circle(19.25, 10.25, 2.5)),
      circle(8.375, 13.75, 2.5), circle(15.625, 13.75, 2.5),
    ],
  },
  cone: { tags: ['3d', 'solid'], draw: [...body(path('M12 2.5L4 18A8 3 0 0 0 20 18Z')), path('M4 18A8 3 0 0 1 20 18')] },
  cylinder: {
    tags: ['3d', 'database'],
    draw: [...body(path('M4 6A8 3 0 0 1 20 6V18A8 3 0 0 1 4 18Z')), path('M4 6A8 3 0 0 0 20 6')],
  },
  cuboid: {
    tags: ['3d', 'box'],
    draw: [
      ...body(poly([[3, 8], [8, 3], [21, 3], [21, 16], [16, 21], [3, 21]], { closed: true, r: 1.5 })),
      poly([[3, 8], [16, 8], [21, 3]]),
      line(16, 8, 16, 21),
    ],
  },
  pyramid: {
    tags: ['3d', 'triangle'],
    draw: [...body(poly([[12, 2.5], [21.5, 16.5], [14, 21], [2.5, 17]], { closed: true, r: 1.25 })), line(12, 2.5, 14, 21)],
  },
  diamond: { tags: ['rhombus'], draw: diamond() },
  'diamond-dot': { draw: [...diamond(), dot(12, 12)] },
  'diamond-plus': { tags: ['add'], draw: [...diamond(), ...plus()] },
  'diamond-minus': { tags: ['remove'], draw: [...diamond(), minus()] },
  'diamond-check': { tags: ['done'], draw: [...diamond(), poly([[8.5, 12], [11, 14.5], [15.5, 9.75]])] },
  'diamond-alert': { tags: ['warning'], draw: [...diamond(), line(12, 7.5, 12, 12.5), dot(12, 15.75)] },
  'diamond-nodes': {
    tags: ['graph', 'network'],
    draw: [
      ...body(circle(12, 4.5, 2.25), circle(19.5, 12, 2.25), circle(12, 19.5, 2.25), circle(4.5, 12, 2.25)),
      line(14.3, 6.8, 17.2, 9.7),
      line(17.2, 14.3, 14.3, 17.2),
      line(9.7, 17.2, 6.8, 14.3),
      line(6.8, 9.7, 9.7, 6.8),
    ],
  },
  diamonds: {
    tags: ['pattern'],
    draw: body(
      ...[[12, 6.25], [6.25, 12], [17.75, 12], [12, 17.75]].map(([x, y]) =>
        poly([[x, y - 3.5], [x + 3.5, y], [x, y + 3.5], [x - 3.5, y]], { closed: true, r: 1 }),
      ),
    ),
  },
  'dice-1': { tags: ['game', 'random'], draw: die([12, 12]) },
  'dice-2': { tags: ['game', 'random'], draw: die([DB, DA], [DA, DB]) },
  'dice-3': { tags: ['game', 'random'], draw: die([DB, DA], [12, 12], [DA, DB]) },
  'dice-4': { tags: ['game', 'random'], draw: die([DA, DA], [DB, DA], [DA, DB], [DB, DB]) },
  'dice-5': { tags: ['game', 'random'], draw: die([DA, DA], [DB, DA], [12, 12], [DA, DB], [DB, DB]) },
  'dice-6': { tags: ['game', 'random'], draw: die([DA, DA], [DB, DA], [DA, 12], [DB, 12], [DA, DB], [DB, DB]) },
  'dice-6-horizontal': { tags: ['game', 'random'], draw: die([DA, DA], [12, DA], [DB, DA], [DA, DB], [12, DB], [DB, DB]) },
  'dice-d4': {
    tags: ['tabletop', 'rpg'],
    draw: [
      ...body(poly([[12, 2.5], [21.5, 19.5], [2.5, 19.5]], { closed: true, r: 2 })),
      line(12, 14, 12, 4.5),
      line(12, 14, 4.75, 18.5),
      line(12, 14, 19.25, 18.5),
    ],
  },
  'dice-d8': { tags: ['tabletop', 'rpg'], draw: [...hexDie(), poly([[12, 2.5], [20.5, 16.75], [3.5, 16.75]], { closed: true, r: 1 })] },
  'dice-d10': {
    tags: ['tabletop', 'rpg'],
    draw: [
      ...body(poly([[12, 2.5], [21, 11], [12, 21.5], [3, 11]], { closed: true, r: 1.5 })),
      poly([[3, 11], [12, 15], [21, 11]]),
      line(12, 2.5, 12, 15),
    ],
  },
  'dice-d12': {
    tags: ['tabletop', 'rpg'],
    draw: [
      ...body(poly(radial(12, 12, [9.75], 10), { closed: true, r: 1 })),
      poly(radial(12, 12, [4.75], 5), { closed: true, r: 0.5 }),
      ...radial(12, 12, [4.75], 5).map((p, i) => {
        const o = radial(12, 12, [9.75], 5)[i];
        return line(p[0], p[1], o[0], o[1]);
      }),
    ],
  },
  'dice-d20': {
    tags: ['tabletop', 'rpg'],
    draw: [
      ...hexDie(),
      poly([[12, 8], [16.75, 15.5], [7.25, 15.5]], { closed: true, r: 0.5 }),
      line(12, 8, 20.5, 7.25),
      line(12, 8, 3.5, 7.25),
      line(7.25, 15.5, 12, 21.5),
      line(16.75, 15.5, 12, 21.5),
      line(16.75, 15.5, 20.5, 7.25),
      line(7.25, 15.5, 3.5, 7.25),
    ],
  },
  dot: { tags: ['point', 'record'], draw: body(circle(12, 12, 3.5)) },
  hexagon: { tags: ['polygon'], draw: body(hexOutline()) },
  'hexagon-full': { tags: ['progress'], draw: [hexOutline(), ...polySector(innerHex, -90, 270)] },
  'hexagon-half': { tags: ['progress'], draw: [hexOutline(), ...polySector(innerHex, -90, 90)] },
  'hexagon-quarter': { tags: ['progress'], draw: [hexOutline(), ...polySector(innerHex, -90, 0)] },
  'hexagon-three-quarter': { tags: ['progress'], draw: [hexOutline(), ...polySector(innerHex, -90, 180)] },
  'hexagon-third': { tags: ['progress'], draw: [hexOutline(), ...polySector(innerHex, -90, 30)] },
  'hexagon-two-third': { tags: ['progress'], draw: [hexOutline(), ...polySector(innerHex, -90, 150)] },
  'hexagon-five-sixth': { tags: ['progress'], draw: [hexOutline(), ...polySector(innerHex, -90, 210)] },
  hexagons: {
    tags: ['honeycomb'],
    draw: body(
      poly(radial(7.25, 8.5, [4.25], 6), { closed: true, r: 1 }),
      poly(radial(16.75, 8.5, [4.25], 6), { closed: true, r: 1 }),
      poly(radial(12, 16.75, [4.25], 6), { closed: true, r: 1 }),
    ),
  },
  octagon: { tags: ['stop', 'polygon'], draw: body(poly(radial(12, 12, [10], 8, 22.5), { closed: true, r: 1.5 })) },
  'octagon-dot': { draw: [...body(poly(radial(12, 12, [10], 8, 22.5), { closed: true, r: 1.5 })), dot(12, 12)] },
  parallelogram: { tags: ['skew'], draw: body(poly([[7.5, 5], [21.5, 5], [16.5, 19], [2.5, 19]], { closed: true, r: 1.5 })) },
  pentagon: { tags: ['polygon'], draw: body(poly(PENTA, { closed: true, r: 1.5 })) },
  'pentagon-dashed': { tags: ['draft'], draw: dashed(PENTA as XY[], 3.25, 0, 0, 1.5) },
  puzzle: { tags: ['plugin', 'extension'], draw: puzzle() },
  'puzzle-check': {
    tags: ['plugin', 'installed'],
    draw: [
      ...plate(path(PUZZLE, { sharp: PUZZLE_SHARP })),
      ...edge(
        path('M13 21H9A2 2 0 0 1 7 19V16A2.75 2.75 0 1 1 7 12V9A2 2 0 0 1 9 7H12A2.75 2.75 0 1 1 16 7H19A2 2 0 0 1 21 9V13', {
          sharp: 'M13 21H7V16A2.75 2.75 0 1 1 7 12V7H12A2.75 2.75 0 1 1 16 7H21V13',
        }),
      ),
      ...badgeCheck(),
    ],
  },
  'puzzle-crack': { tags: ['broken', 'plugin'], draw: [...puzzle(), poly([[18, 7], [15.5, 10.5], [18, 14], [15, 17.5], [16, 21]])] },
  'puzzle-off': {
    tags: ['plugin', 'disabled'],
    draw: [
      ...plate(path(PUZZLE, { sharp: PUZZLE_SHARP })),
      ...edge(
        path('M10.5 7H12A2.75 2.75 0 1 1 16 7H19A2 2 0 0 1 21 9V17.5', { sharp: 'M10.5 7H12A2.75 2.75 0 1 1 16 7H21V17.5' }),
        path('M17.5 21H9A2 2 0 0 1 7 19V16A2.75 2.75 0 1 1 7 12V10.5', { sharp: 'M17.5 21H7V16A2.75 2.75 0 1 1 7 12V10.5' }),
      ),
      line(3, 3, 21, 21),
    ],
  },
  shadows: {
    tags: ['depth', 'layers'],
    draw: [...body(circle(9, 9, 6)), ...ringExcept(12, 12, 6, [[225, 92]]), ...ringExcept(15, 15, 6, [[225, 92]])],
  },
  shapes: {
    tags: ['geometry'],
    draw: body(
      poly([[12, 2.5], [16.75, 10.5], [7.25, 10.5]], { closed: true, r: 1.25 }),
      rect(3, 13.5, 7.5, 7.5, 1.5),
      circle(17.25, 17.25, 3.75),
    ),
  },
  'shapes-2': {
    tags: ['geometry'],
    draw: body(
      rect(3, 3, 7.5, 7.5, 1.5),
      circle(17.25, 6.75, 3.75),
      poly([[6.75, 13.5], [10.75, 20.75], [2.75, 20.75]], { closed: true, r: 1 }),
      poly([[17.25, 13], [21.5, 17.25], [17.25, 21.5], [13, 17.25]], { closed: true, r: 1 }),
    ),
  },
  'shapes-blend': { tags: ['overlap', 'mix'], draw: body(rect(3, 3, 12, 12, 2.5), circle(15, 15, 6.5)) },
  spiral: { tags: ['swirl', 'hypnotic'], draw: [spiral()] },
  square: { tags: ['stop'], draw: body(rect(4.5, 4.5, 15, 15, 3)) },
  'square-full': { tags: ['progress'], draw: [square(), ...polySector(innerSquare, -90, 270, 1.25)] },
  'square-half': { tags: ['progress'], draw: [square(), ...polySector(innerSquare, -90, 90, 1.25)] },
  'square-quarter': { tags: ['progress'], draw: [square(), ...polySector(innerSquare, -90, 0, 1.25)] },
  'square-three-quarter': { tags: ['progress'], draw: [square(), ...polySector(innerSquare, -90, 180, 1.25)] },
  'square-dashed': { tags: ['selection', 'draft'], draw: squareDashed() },
  'square-dashed-full': { tags: ['selection'], draw: [...squareDashed(), ...polySector(innerSquare, -90, 270, 1.25)] },
  'square-dashed-half': { tags: ['selection'], draw: [...squareDashed(), ...polySector(innerSquare, -90, 90, 1.25)] },
  'square-dashed-quarter': { tags: ['selection'], draw: [...squareDashed(), ...polySector(innerSquare, -90, 0, 1.25)] },
  'square-dashed-three-quarter': { tags: ['selection'], draw: [...squareDashed(), ...polySector(innerSquare, -90, 180, 1.25)] },
  'square-dashed-pen': {
    tags: ['edit', 'draft'],
    draw: [
      ...dashed(SQ, 3.5, 1, 3.5, 3, (p) => !p.some((q) => q[0] > 11 && q[1] < 13)),
      ...body(poly([[17.5, 3, 1.2], [21, 6.5, 1.2], [12.5, 15, 0.5], [8.5, 15.5, 0.5], [9, 11.5, 0.5]], { closed: true })),
    ],
  },
  'square-noise': {
    tags: ['grain', 'texture'],
    draw: [
      ...body(square()),
      dot(7.75, 7.75), dot(13, 7.5), dot(16.5, 11), dot(10, 12),
      dot(7.5, 16.25), dot(13.25, 15.5), dot(16.75, 16.75),
    ],
  },
  'square-padding': {
    tags: ['spacing', 'inset'],
    draw: [...body(square()), ...dashed([[7.5, 7.5], [16.5, 7.5], [16.5, 16.5], [7.5, 16.5]], 2.5, 0, 0, 1)],
  },
  'square-slash-2': { tags: ['divide'], draw: [...body(square()), line(8.25, 15.75, 15.75, 8.25)] },
  'square-split-bottom-right': { tags: ['layout', 'split'], draw: [...body(square()), poly([[12, 21], [12, 12], [21, 12]])] },
  'squares-unite': {
    tags: ['union', 'merge', 'boolean'],
    draw: body(poly([[3, 3, 2.5], [15, 3, 2.5], [15, 9, 1], [21, 9, 2.5], [21, 21, 2.5], [9, 21, 2.5], [9, 15, 1], [3, 15, 2.5]], { closed: true })),
  },
  'squares-intersect': {
    tags: ['boolean', 'overlap'],
    draw: [
      ...dashPolyline([[15, 9], [15, 3], [3, 3], [3, 15], [9, 15]], 2.5, 3),
      ...dashPolyline([[9, 15], [9, 21], [21, 21], [21, 9], [15, 9]], 2.5, 3),
      ...body(rect(9, 9, 6, 6, 1)),
    ],
  },
  'squares-subtract': {
    tags: ['boolean', 'minus'],
    draw: [...body(poly(LA, { closed: true })), ...dashPolyline([[15, 9], [21, 9], [21, 21], [9, 21], [9, 15]], 2.5, 3)],
  },
  'squares-exclude': { tags: ['boolean', 'xor'], draw: body(poly(LA, { closed: true }), poly(LB, { closed: true })) },
  'squares-divide': {
    tags: ['boolean', 'split'],
    draw: body(
      poly([[2.5, 2.5, 2.5], [15.5, 2.5, 2.5], [15.5, 7, 1], [7, 7, 1], [7, 15.5, 1], [2.5, 15.5, 2.5]], { closed: true }),
      rect(10, 10, 4, 4, 1),
      poly([[17, 8.5, 1], [21.5, 8.5, 2.5], [21.5, 21.5, 2.5], [8.5, 21.5, 2.5], [8.5, 17, 1], [17, 17, 1]], { closed: true }),
    ),
  },
  triangle: { tags: ['polygon'], draw: body(poly(TRI, { closed: true, r: 2.5 })) },
  'triangle-dot': { draw: [...body(poly(TRI, { closed: true, r: 2.5 })), dot(12, 14.5)] },
  'triangle-dashed': { tags: ['draft'], draw: dashed(TRI, 3.5, 1, 3.5, 2.5) },
  'triangle-right': { tags: ['right angle'], draw: body(poly([[20.5, 3.5], [20.5, 20.5], [3.5, 20.5]], { closed: true, r: 2 })) },
  'triangle-right-split': {
    tags: ['right angle', 'divide'],
    draw: [...body(poly([[20.5, 3.5], [20.5, 20.5], [3.5, 20.5]], { closed: true, r: 2 })), line(20.5, 20.5, 13, 13)],
  },
  'rectangle-ellipsis': { tags: ['input', 'field', 'password'], draw: [...body(rect(2, 6.5, 20, 11, 3)), dot(7.5, 12), dot(12, 12), dot(16.5, 12)] },
  'rectangle-horizontal': { tags: ['landscape', 'wide'], draw: body(rect(2, 5.5, 20, 13, 3)) },
  'rectangle-vertical': { tags: ['portrait', 'tall'], draw: body(rect(5.5, 2, 13, 20, 3)) },
  'square-split-horizontal': {
    tags: ['layout', 'halves'],
    draw: [
      ...plate(square()),
      ...edge(poly([[8.5, 3], [3, 3, 3], [3, 21, 3], [8.5, 21]]), poly([[15.5, 3], [21, 3, 3], [21, 21, 3], [15.5, 21]])),
      line(12, 2.5, 12, 21.5),
    ],
  },
  'square-split-vertical': {
    tags: ['layout', 'halves'],
    draw: [
      ...plate(square()),
      ...edge(poly([[3, 8.5], [3, 3, 3], [21, 3, 3], [21, 8.5]]), poly([[3, 15.5], [3, 21, 3], [21, 21, 3], [21, 15.5]])),
      line(2.5, 12, 21.5, 12),
    ],
  },
  dices: {
    tags: ['game', 'random', 'roll'],
    draw: [
      poly([[10, 6.75], [10, 2.5, 2.5], [21.5, 2.5, 2.5], [21.5, 14, 2.5], [17.25, 14]]),
      dot(13.75, 5.25),
      dot(18.75, 10.25),
      ...body(rect(2.5, 9, 12.5, 12.5, 3)),
      dot(5.75, 12.25),
      dot(8.75, 15.25),
      dot(11.75, 18.25),
    ],
  },
});
