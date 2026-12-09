import { body, circle, datan2, dcos, defineIcons, dhypot, dsin, edge, line, path, plate, poly, radial, rect } from '../core.ts';
import type { Point, Prim } from '../core.ts';

type P2 = [number, number];
type Hole = { seg: [number, number, number, number]; g: number } | { c: P2; g: number };

const f = (n: number) => String(Math.round(n * 100) / 100);

function arcPts(x1: number, y1: number, rx: number, ry: number, deg: number, fa: number, fs: number, x2: number, y2: number): P2[] {
  const phi = (deg * Math.PI) / 180;
  const cs = dcos(phi);
  const sn = dsin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const xp = cs * dx + sn * dy;
  const yp = -sn * dx + cs * dy;
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  const lam = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry);
  if (lam > 1) {
    rx *= Math.sqrt(lam);
    ry *= Math.sqrt(lam);
  }
  const den = rx * rx * yp * yp + ry * ry * xp * xp;
  const num = rx * rx * ry * ry - den;
  const co = (fa !== fs ? 1 : -1) * Math.sqrt(Math.max(0, den ? num / den : 0));
  const cxp = (co * rx * yp) / ry;
  const cyp = (-co * ry * xp) / rx;
  const cx = cs * cxp - sn * cyp + (x1 + x2) / 2;
  const cy = sn * cxp + cs * cyp + (y1 + y2) / 2;
  const ang = (ux: number, uy: number, vx: number, vy: number) => datan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const t1 = ang(1, 0, (xp - cxp) / rx, (yp - cyp) / ry);
  let dt = ang((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
  if (!fs && dt > 0) dt -= 2 * Math.PI;
  if (fs && dt < 0) dt += 2 * Math.PI;
  const n = Math.max(2, Math.ceil(Math.abs(dt) / (Math.PI / 24)));
  const out: P2[] = [];
  for (let i = 1; i <= n; i++) {
    const t = t1 + (dt * i) / n;
    out.push([cs * rx * dcos(t) - sn * ry * dsin(t) + cx, sn * rx * dcos(t) + cs * ry * dsin(t) + cy]);
  }
  return out;
}

function sample(d: string): { pts: P2[]; closed: boolean }[] {
  const toks = [...d.matchAll(/([MmLlHhVvCcSsAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/g)].map((m): string | number => m[1] ?? Number(m[2]));
  const subs: { pts: P2[]; closed: boolean }[] = [];
  let cur = { pts: [] as P2[], closed: false };
  let x = 0, y = 0, sx = 0, sy = 0, i = 0, cmd = '';
  let lc: P2 | null = null;
  const n = () => toks[i++] as number;
  while (i < toks.length) {
    if (typeof toks[i] === 'string') cmd = toks[i++] as string;
    const C = cmd.toUpperCase();
    const ox = cmd === C ? 0 : x;
    const oy = cmd === C ? 0 : y;
    if (C === 'Z') {
      if (x !== sx || y !== sy) cur.pts.push([sx, sy]);
      cur.closed = true;
      x = sx;
      y = sy;
      lc = null;
      continue;
    }
    if (C === 'M') {
      x = ox + n();
      y = oy + n();
      cur = { pts: [[x, y]], closed: false };
      subs.push(cur);
      sx = x;
      sy = y;
      cmd = cmd === C ? 'L' : 'l';
      lc = null;
      continue;
    }
    if (C === 'L' || C === 'H' || C === 'V') {
      if (C !== 'V') x = ox + n();
      if (C !== 'H') y = oy + n();
      cur.pts.push([x, y]);
      lc = null;
    } else if (C === 'C' || C === 'S') {
      const c1: P2 = C === 'C' ? [ox + n(), oy + n()] : lc ? [2 * x - lc[0], 2 * y - lc[1]] : [x, y];
      const c2: P2 = [ox + n(), oy + n()];
      const e: P2 = [ox + n(), oy + n()];
      for (let k = 1; k <= 16; k++) {
        const t = k / 16;
        const u = 1 - t;
        cur.pts.push([
          u * u * u * x + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * e[0],
          u * u * u * y + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * e[1],
        ]);
      }
      lc = c2;
      [x, y] = e;
    } else if (C === 'A') {
      const a = [n(), n(), n(), n(), n()];
      const ex = ox + n();
      const ey = oy + n();
      cur.pts.push(...arcPts(x, y, a[0], a[1], a[2], a[3], a[4], ex, ey));
      x = ex;
      y = ey;
      lc = null;
    }
  }
  return subs;
}

function inHole(p: P2, holes: Hole[]): boolean {
  return holes.some((h) => {
    if ('c' in h) return dhypot(p[0] - h.c[0], p[1] - h.c[1]) < h.g;
    const [ax, ay, bx, by] = h.seg;
    const vx = bx - ax;
    const vy = by - ay;
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * vx + (p[1] - ay) * vy) / (vx * vx + vy * vy)));
    return dhypot(p[0] - ax - vx * t, p[1] - ay - vy * t) < h.g;
  });
}

function cutD(d: string, holes: Hole[]): { hit: boolean; out: string } {
  let hit = false;
  const runs: P2[][] = [];
  for (const { pts, closed } of sample(d)) {
    const at = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const mine: P2[][] = [];
    let run: P2[] | null = inHole(pts[0], holes) ? null : [pts[0]];
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1];
      const b = pts[k];
      const steps = Math.max(1, Math.ceil(dhypot(b[0] - a[0], b[1] - a[1]) / 0.15));
      let prevIn = inHole(a, holes);
      let prevT = 0;
      for (let j = 1; j <= steps; j++) {
        const t = j / steps;
        const pin = inHole(at(a, b, t), holes);
        if (pin !== prevIn) {
          hit = true;
          let lo = prevT;
          let hi = t;
          for (let m = 0; m < 12; m++) {
            const mid = (lo + hi) / 2;
            if (inHole(at(a, b, mid), holes) === prevIn) lo = mid;
            else hi = mid;
          }
          const q = at(a, b, (lo + hi) / 2);
          if (prevIn) run = [q];
          else if (run) {
            run.push(q);
            mine.push(run);
            run = null;
          }
        }
        prevIn = pin;
        prevT = t;
      }
      if (!prevIn && run) run.push(b);
    }
    if (run) mine.push(run);
    if (closed && mine.length > 1 && !inHole(pts[0], holes)) {
      const last = mine.pop() as P2[];
      mine[0] = [...last, ...mine[0].slice(1)];
    }
    if (inHole(pts[0], holes)) hit = true;
    runs.push(...mine);
  }
  const len = (r: P2[]) => r.slice(1).reduce((s, p, k) => s + dhypot(p[0] - r[k][0], p[1] - r[k][1]), 0);
  const out = runs
    .filter((r) => len(r) > 0.4)
    .map((r) => 'M' + r.map((p) => `${f(p[0])} ${f(p[1])}`).join('L'))
    .join('');
  return { hit, out };
}

function toD(p: Prim): [string, string] {
  if (p.kind === 'path') return [p.d, p.sharp];
  if (p.kind === 'line') return [`M${p.x1} ${p.y1}L${p.x2} ${p.y2}`, `M${p.x1} ${p.y1}L${p.x2} ${p.y2}`];
  if (p.kind === 'circle') {
    const d = `M${p.cx - p.r} ${p.cy}A${p.r} ${p.r} 0 1 0 ${p.cx + p.r} ${p.cy}A${p.r} ${p.r} 0 1 0 ${p.cx - p.r} ${p.cy}Z`;
    return [d, d];
  }
  const q = poly([[p.x, p.y, p.r], [p.x + p.w, p.y, p.r], [p.x + p.w, p.y + p.h, p.r], [p.x, p.y + p.h, p.r]], { closed: true });
  return q.kind === 'path' ? [q.d, q.sharp] : ['', ''];
}

function cut(prims: Prim[], holes: Hole[]): Prim[] {
  return prims.flatMap((p) => {
    if (p.kind === 'circle' && p.r === 0.6) return inHole([p.cx, p.cy], holes) ? [] : [p];
    const [d, s] = toD(p);
    const a = cutD(d, holes);
    const b = cutD(s, holes);
    if (!a.hit && !b.hit) return [p];
    if (!a.out) return [];
    const open = path(a.out, { sharp: b.out || a.out });
    // A cut body keeps its uncut shape as the plate; the cut outline is its edge.
    return p.role === 'body' ? [...plate(p), ...edge(open)] : [open];
  });
}

const SLASH: Hole = { seg: [3.5, 3.5, 20.5, 20.5], g: 2.6 };
const off = (prims: Prim[]) => [...cut(prims, [SLASH]), line(3.5, 3.5, 20.5, 20.5)];

function turn(pts: Point[], deg: number, cx = 12, cy = 12, s = 1): Point[] {
  const a = (deg * Math.PI) / 180;
  const c = dcos(a);
  const n = dsin(a);
  return pts.map((p) => {
    const x = cx + s * (p[0] * c - p[1] * n);
    const y = cy + s * (p[0] * n + p[1] * c);
    return p.length === 3 ? [x, y, p[2] * s] : [x, y];
  });
}
const seg = (a: Point[]) => line(a[0][0], a[0][1], a[1][0], a[1][1]);

const WRENCH: Point[] = [
  [-10, 2, 2], [-10, -2, 2], [1.5, -2, 1], [3.5, -4.5, 1.25], [8.5, -4.5, 1.25], [10, -1.6, 0.5], [7, -1.6, 0.5],
  [7, 1.6, 0.5], [10, 1.6, 0.5], [8.5, 4.5, 1.25], [3.5, 4.5, 1.25], [1.5, 2, 1],
];
const wrench = (deg = -45, s = 1, x = 12, y = 12) => body(poly(turn(WRENCH, deg, x, y, s), { closed: true }));

const DRIVER: Point[] = [[-10, -3, 2.5], [-1.5, -3, 2.5], [-1.5, 3, 2.5], [-10, 3, 2.5]];
const driver = (deg: number, s = 1, x = 12, y = 12, grip = true) => [
  ...body(poly(turn(DRIVER, deg, x, y, s), { closed: true })),
  ...(grip ? [seg(turn([[-7.5, 0], [-4, 0]], deg, x, y, s))] : []),
  seg(turn([[-1.5, 0], [9.75, 0]], deg, x, y, s)),
];

const PENCIL: Point[] = [[-9.5, -2.5, 1.5], [5, -2.5, 0.5], [9.5, 0, 0.75], [5, 2.5, 0.5], [-9.5, 2.5, 1.5]];
const pencil = (deg: number, x = 12, y = 12) => [
  ...body(poly(turn(PENCIL, deg, x, y), { closed: true })),
  seg(turn([[5, -2.5], [5, 2.5]], deg, x, y)),
  seg(turn([[-6, -2.5], [-6, 2.5]], deg, x, y)),
];

const ruler = (deg: number, x = 12, y = 12, hw = 3.5, len = 9.5) => [
  ...body(poly(turn([[-len, -hw, 1.5], [len, -hw, 1.5], [len, hw, 1.5], [-len, hw, 1.5]], deg, x, y), { closed: true })),
  ...[-6, -3, 0, 3, 6].map((t, i) => seg(turn([[t, -hw], [t, -hw + (i % 2 ? 2 : 3)]], deg, x, y))),
];

const FLASHLIGHT: Point[] = [
  [6.5, 2.5, 1.5], [17.5, 2.5, 1.5], [17.5, 6, 0.75], [14.5, 10, 0.75], [14.5, 21.5, 1.5], [9.5, 21.5, 1.5], [9.5, 10, 0.75], [6.5, 6, 0.75],
];
const flashlight = () => [...body(poly(FLASHLIGHT, { closed: true })), line(6.5, 6, 17.5, 6), line(12, 13, 12, 15.5)];

// The ruler passes under the pencil: its outline is cut open around the pencil and its
// plate is the two halves, so the fill style keeps a gap between ruler and pencil.
const RULER_GAP = 4.4;
const rulerHalf = (sign: 1 | -1): Point[] =>
  turn([[sign * 10, -3.5, 1.5], [sign * RULER_GAP, -3.5, 0.5], [sign * RULER_GAP, 3.5, 0.5], [sign * 10, 3.5, 1.5]], 45);
const crossedRuler = (): Prim[] => [
  ...plate(poly(rulerHalf(-1), { closed: true }), poly(rulerHalf(1), { closed: true })),
  ...edge(
    ...cut([poly(turn([[-10, -3.5, 1.5], [10, -3.5, 1.5], [10, 3.5, 1.5], [-10, 3.5, 1.5]], 45), { closed: true })], [
      { seg: [2, 22, 22, 2], g: RULER_GAP },
    ]),
  ),
  ...[-8.5, -6, 6, 8.5].map((t, i) => seg(turn([[t, -3.5], [t, i === 1 || i === 2 ? -0.5 : -1.5]], 45))),
];

// Off variants: the object is turned or moved so the slash crosses it once, across its axis.
// flashlight-off: a longer flashlight turned so its axis crosses the slash, which cuts it
// between the head and the switch.
const FO = [45, 12.9, 11.1, 0.75] as const;
const FLASH_OFF = turn(
  [[-5.5, -10, 1.5], [5.5, -10, 1.5], [5.5, -6.5, 0.75], [2.5, -3, 0.75], [2.5, 10, 1.5], [-2.5, 10, 1.5], [-2.5, -3, 0.75], [-5.5, -6.5, 0.75]],
  ...FO,
);
const flashlightOff = () => [
  ...cut([...body(poly(FLASH_OFF, { closed: true })), seg(turn([[-5.5, -6.5], [5.5, -6.5]], ...FO)), seg(turn([[0, 6.25], [0, 8]], ...FO))], [
    { seg: [3.5, 3.5, 20.5, 20.5], g: 2.3 },
  ]),
  line(3.5, 3.5, 20.5, 20.5),
];

export const tools = defineIcons('tools', {
  bolt: { tags: ['nut', 'hardware'], draw: [...body(poly(radial(12, 12, [9.5], 6, 30), { closed: true, r: 1.5 })), circle(12, 12, 3.5)] },
  broom: {
    tags: ['clean', 'sweep'],
    draw: [
      line(20.5, 3.5, 13.5, 10.5),
      ...body(poly([[10.9, 8.9], [15.1, 13.1], [10.9, 21.6], [2.4, 13.1]], { closed: true, r: 1 })),
      line(7.5, 17, 10.5, 14),
      line(9.75, 19.25, 12.25, 16.75),
      line(5.25, 14.75, 8.75, 11.25),
    ],
  },
  crane: {
    tags: ['construction', 'lift'],
    draw: [
      line(3, 21.5, 11, 21.5),
      line(7, 21.5, 7, 3),
      line(2.5, 7, 21.5, 7),
      line(7, 3, 11.5, 7),
      ...body(rect(2.5, 9.5, 3, 3, 0.75), rect(15.5, 14, 5, 4, 1)),
      line(18, 7, 18, 14),
    ],
  },
  'drafting-compass': {
    tags: ['geometry', 'draw', 'design'],
    draw: [
      ...body(circle(12, 5.5, 2.25)),
      line(12, 3.25, 12, 1.75),
      line(10.9, 7.5, 5.5, 21),
      line(13.1, 7.5, 18.5, 21),
      path('M4.5 14A10.5 10.5 0 0 0 19.5 14'),
    ],
  },
  flashlight: { tags: ['torch', 'light'], draw: flashlight() },
  'flashlight-off': { tags: ['torch', 'dark'], draw: flashlightOff() },
  gripper: {
    tags: ['claw', 'robot', 'grab'],
    draw: [
      ...body(rect(8.5, 2.5, 7, 4.5, 1.5)),
      line(12, 7, 12, 10),
      line(6.5, 10, 17.5, 10),
      poly([[6.5, 10], [4, 14.5], [8, 20.5]], { r: 1 }),
      poly([[17.5, 10], [20, 14.5], [16, 20.5]], { r: 1 }),
    ],
  },
  hammer: {
    tags: ['build', 'construction'],
    draw: [
      ...body(poly([[8.5, 3.5, 0.5], [12.75, 3, 1], [21, 11.25, 1], [17.5, 14.75, 1], [11, 8.25, 1]], { closed: true })),
      line(14.25, 11.5, 4, 21.75),
    ],
  },
  'hard-hat': {
    tags: ['helmet', 'safety', 'construction'],
    draw: [
      ...body(path('M5 16.5V13.5A7 7 0 0 1 19 13.5V16.5Z'), rect(2.5, 16.5, 19, 4, 2)),
      line(10, 6.8, 10, 11),
      line(14, 6.8, 14, 11),
    ],
  },
  hook: {
    tags: ['crane', 'hang'],
    draw: [...body(circle(16, 4.5, 2)), path('M16 6.5V15A4.5 4.5 0 0 1 7 15V12.5'), line(7, 12.5, 9.25, 14.75)],
  },
  'pencil-ruler': {
    tags: ['design', 'draw', 'measure'],
    draw: [...ruler(90, 7.25, 12), ...pencil(90, 17, 12)],
  },
  'pencil-ruler-2': {
    tags: ['design', 'draw', 'measure'],
    draw: [...crossedRuler(), ...pencil(-45)],
  },
  'pipe-section': {
    tags: ['plumbing', 'tube'],
    draw: [...body(rect(2.5, 6, 3.5, 12, 1), rect(18, 6, 3.5, 12, 1)), line(6, 9, 18, 9), line(6, 15, 18, 15)],
  },
  ruler: { tags: ['measure', 'length'], draw: ruler(-45, 12, 12, 3.75) },
  'ruler-dimension-line': {
    tags: ['measure', 'width', 'size'],
    draw: [
      ...body(rect(2.5, 14, 19, 7, 1.5)),
      line(6, 14, 6, 16.5), line(9, 14, 9, 17.5), line(12, 14, 12, 16.5), line(15, 14, 15, 17.5), line(18, 14, 18, 16.5),
      line(2.5, 4, 2.5, 10),
      line(21.5, 4, 21.5, 10),
      line(2.5, 7, 21.5, 7),
      poly([[5.5, 4.5], [3, 7], [5.5, 9.5]]),
      poly([[18.5, 4.5], [21, 7], [18.5, 9.5]]),
    ],
  },
  scissors: {
    tags: ['cut'],
    draw: [...body(circle(6.5, 6.5, 3), circle(6.5, 17.5, 3)), line(20, 4, 8.75, 15.25), line(8.75, 8.75, 12, 12), line(14.5, 14.5, 20, 20)],
  },
  'scissors-horizontal': {
    tags: ['cut', 'trim'],
    draw: [
      ...body(circle(5, 8.5, 2.75), circle(5, 15.5, 2.75)),
      line(7.6, 9.6, 21.5, 15),
      line(7.6, 14.4, 12, 12.7),
      line(14.6, 11.7, 21.5, 9),
    ],
  },
  screwdriver: { tags: ['repair', 'fix'], draw: driver(-45) },
  toolbox: {
    tags: ['kit', 'repair'],
    draw: [
      ...body(rect(2.5, 8, 19, 12.5, 2.5)),
      poly([[8.5, 8], [8.5, 4.5, 1.5], [15.5, 4.5, 1.5], [15.5, 8]]),
      line(2.5, 13, 9.5, 13),
      line(14.5, 13, 21.5, 13),
      rect(9.5, 11.5, 5, 3, 1),
    ],
  },
  tools: {
    tags: ['settings', 'repair', 'maintenance'],
    draw: [...cut(wrench(-45, 0.9), [{ seg: [14.85, 14.85, 7.86, 7.86], g: 2.6 }]), ...driver(-135, 0.85, 13.9, 13.9, false)],
  },
  wrench: { tags: ['settings', 'repair', 'spanner'], draw: wrench() },
  'wrench-off': { tags: ['repair', 'disabled'], draw: off(wrench(-45, 0.85, 13, 11)) },
});
