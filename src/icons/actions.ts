import { body, circle, datan2, dcos, defineIcons, detail, dhypot, dot, dsin, edge, line, path, place, plate, poly, radial, rect, shift } from '../core.ts';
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
const BADGE: Hole = { c: [18, 18], g: 6 };
const badged = (prims: Prim[], mark: Prim[]) => [...cut(prims, [BADGE]), ...mark];

const gPlus = (x: number, y: number, a = 3.25) => [line(x, y - a, x, y + a), line(x - a, y, x + a, y)];
const gMinus = (x: number, y: number, a = 3.25) => [line(x - a, y, x + a, y)];
const gX = (x: number, y: number, a = 2.75) => [line(x - a, y - a, x + a, y + a), line(x + a, y - a, x - a, y + a)];
const gCheck = (x: number, y: number) => [poly([[x - 3.25, y + 0.1], [x - 1, y + 2.35], [x + 3.25, y - 2.4]])];
const gAlert = (x: number, y: number) => [line(x, y - 3.5, x, y + 0.5), dot(x, y + 3.75)];
const gInfo = (x: number, y: number) => [line(x, y - 0.5, x, y + 3.75), dot(x, y - 3.5)];
const gQuestion = (x: number, y: number) =>
  shift([path('M9.6 9.5A2.6 2.6 0 0 1 14.6 10.3C14.6 12 12 12.3 12 14'), dot(12, 17)], x - 12, y - 12.4);
const gCode = (x: number, y: number) => [
  poly([[x - 1.25, y - 3], [x - 4, y], [x - 1.25, y + 3]]),
  poly([[x + 1.25, y - 3], [x + 4, y], [x + 1.25, y + 3]]),
];
const gTerminal = (x: number, y: number) => [poly([[x - 3.25, y - 2.75], [x - 0.5, y], [x - 3.25, y + 2.75]]), line(x + 0.75, y + 2.75, x + 3.5, y + 2.75)];
const gStar = (x: number, y: number) => [poly(radial(x, y + 0.4, [5, 2.5], 5), { closed: true, r: 0.6 })];
const gArrow = (x: number, y: number) => [line(x - 3.75, y, x + 3.5, y), poly([[x + 0.5, y - 3], [x + 3.5, y], [x + 0.5, y + 3]])];
const gCog = (x: number, y: number) => [poly(radial(x, y, [4.5, 3.25], 6), { closed: true, r: 0.75 }), dot(x, y)];
const gKey = (x: number, y: number) => [
  circle(x - 1.9, y + 1.9, 2.1),
  line(x - 0.4, y + 0.4, x + 3.5, y - 3.5),
  line(x + 2.1, y - 2.1, x + 3.5, y - 0.7),
];
const gLock = (x: number, y: number) => [
  rect(x - 3.25, y - 0.5, 6.5, 5, 1),
  path(`M${x - 1.75} ${y - 0.5}V${y - 2}A1.75 1.75 0 0 1 ${x + 1.75} ${y - 2}V${y - 0.5}`),
];
const gSearch = (x: number, y: number) => [circle(x - 0.75, y - 0.75, 2.75), line(x + 1.35, y + 1.35, x + 3.5, y + 3.5)];
const gUser = (x: number, y: number) => [circle(x, y - 2.5, 1.75), path(`M${x - 3.75} ${y + 4.5}A3.75 3 0 0 1 ${x + 3.75} ${y + 4.5}`)];

const HEART = 'M12 20.5C12 20.5 3 15.25 3 9A4.75 4.75 0 0 1 12 6.6A4.75 4.75 0 0 1 21 9C21 15.25 12 20.5 12 20.5Z';
const heart = () => body(path(HEART));
const gHeart = (x: number, y: number) => place(detail(heart()), 0.42, x, y);
const ZAP: P2[] = [[13, 2.5], [4, 13.5], [12, 13.5], [11, 21.5], [20, 10.5], [12, 10.5]];
const zap = () => body(poly(ZAP, { closed: true, r: 1 }));
const STAR = radial(12, 12.6, [10.25, 5.1], 5);
const rp = (i: number, r = 1): Point => [STAR[i][0], STAR[i][1], r];
const star = () => body(poly(STAR, { closed: true, r: 1 }));
const FLAME =
  'M12 21.5A7 7 0 0 1 5 14.5C5 10.5 8 8.5 9 5C11 6.5 11.5 8.5 11 10.5C13 9.5 14 7 13.5 2.5C17 5 19 9.5 19 14.5A7 7 0 0 1 12 21.5Z';
const flame = () => body(path(FLAME));
const ring = () => body(circle(12, 12, 9.5));
const SHIELD = 'M12 2.5L19.5 5.25V11C19.5 15.75 16.5 19.5 12 21.5C7.5 19.5 4.5 15.75 4.5 11V5.25Z';
const shield = (...inner: Prim[][]) => [...body(path(SHIELD)), ...inner.flat()];
const badge = (...inner: Prim[][]) => [...body(poly(radial(12, 12, [9.75, 8], 8), { closed: true, r: 1.25 })), ...inner.flat()];
const octagon = (...inner: Prim[][]) => [...body(poly(radial(12, 12, [9.75], 8, 22.5), { closed: true, r: 1.5 })), ...inner.flat()];
const lock = () => [...body(rect(4.5, 10.5, 15, 11, 3)), path('M8 10.5V7.5A4 4 0 0 1 16 7.5V10.5'), line(12, 14.75, 12, 17.25)];
const key = () => [...body(circle(8, 16, 4.5)), line(11.25, 12.75, 20.5, 3.5), line(17.5, 6.5, 20, 9), line(14.75, 9.25, 16.75, 11.25)];
const FUNNEL: Point[] = [[3, 4, 1], [21, 4, 1], [14, 12.5, 0.5], [14, 19.5, 0.5], [10, 21.5, 0.5], [10, 12.5, 0.5]];
const funnel = () => body(poly(FUNNEL, { closed: true }));
const EYE = 'M2.5 12C4.6 7.6 8 5.5 12 5.5S19.4 7.6 21.5 12C19.4 16.4 16 18.5 12 18.5S4.6 16.4 2.5 12Z';
const BULB = 'M9 17C9 15 5.5 13.25 5.5 9.25A6.5 6.5 0 0 1 18.5 9.25C18.5 13.25 15 15 15 17Z';
const bulb = () => [...body(path(BULB)), line(9.5, 20.5, 14.5, 20.5)];
const clockBadge = () => [...body(circle(18, 18, 3.75)), poly([[18, 16], [18, 18], [19.5, 19]])];

// zap-off keeps the upright bolt with a narrower cut than the other off icons, so the pieces
// stay large enough to read as the bolt.
const zapOff = () => [...cut(zap(), [{ seg: [3.5, 3.5, 20.5, 20.5], g: 2.3 }]), line(3.5, 3.5, 20.5, 20.5)];
// filter-off: the funnel is moved off the slash, whose line would otherwise run along its left side.
const filterOff = () => off(place(funnel(), 0.82, 10.4, 13.6, 12, 12.75));
const gGlobe = (x: number, y: number) => [
  circle(x, y, 5),
  path(`M${x} ${y - 5}A2.25 5 0 0 1 ${x} ${y + 5}A2.25 5 0 0 1 ${x} ${y - 5}Z`),
  line(x - 5, y, x + 5, y),
];

const keyhole = () => [circle(12, 15, 1.5), line(12, 16.5, 12, 18.5)];
const PENCIL: Point[] = [[16, 4, 1.5], [20, 8, 1.5], [8, 20, 0.5], [3.5, 20.5, 0.5], [4, 16, 0.5]];

export const actions = defineIcons('actions', {
  alert: { tags: ['warning', 'exclamation', 'attention'], draw: [line(12, 3.5, 12, 15), dot(12, 20)] },
  'alert-double': {
    tags: ['warning', 'exclamation', 'urgent'],
    draw: [line(8.5, 3.5, 8.5, 15), dot(8.5, 20), line(15.5, 3.5, 15.5, 15), dot(15.5, 20)],
  },
  badge: { tags: ['seal', 'award'], draw: badge() },
  'badge-alert': { tags: ['warning'], draw: badge(gAlert(12, 12)) },
  'badge-check': {
    tags: ['verified'],
    draw: [...body(poly(radial(12, 12, [9.75, 8], 8), { closed: true, r: 1.25 })), poly([[8.25, 12.25], [10.75, 14.75], [15.75, 9.5]])],
  },
  'badge-code': { tags: ['developer'], draw: badge(gCode(12, 12)) },
  'badge-info': { tags: ['about'], draw: badge(gInfo(12, 12)) },
  'badge-minus': { tags: ['remove'], draw: badge(gMinus(12, 12)) },
  'badge-plus': { tags: ['add', 'new'], draw: badge(gPlus(12, 12)) },
  'badge-question': { tags: ['help'], draw: badge(gQuestion(12, 12)) },
  'badge-star': { tags: ['favorite', 'featured'], draw: badge(gStar(12, 12)) },
  'badge-terminal': { tags: ['console', 'command'], draw: badge(gTerminal(12, 12)) },
  'badge-x': { tags: ['unverified', 'invalid'], draw: badge(gX(12, 12)) },
  ban: { tags: ['block'], draw: [...ring(), line(5.3, 5.3, 18.7, 18.7)] },
  'ban-square': { tags: ['block', 'forbidden'], draw: [...body(rect(3, 3, 18, 18, 3)), line(3.88, 3.88, 20.12, 20.12)] },
  'ban-square-flip': { tags: ['block', 'forbidden'], draw: [...body(rect(3, 3, 18, 18, 3)), line(20.12, 3.88, 3.88, 20.12)] },
  bomb: {
    tags: ['explosive', 'danger'],
    draw: [
      ...body(circle(10, 14.5, 7)),
      poly([[13.6, 8.1], [15.1, 6.6], [17.9, 9.4], [16.4, 10.9]], { r: 0.75 }),
      path('M16.5 7.5C17.25 5.25 18.75 3.75 21.5 3.5'),
      path('M6.5 13A3.75 3.75 0 0 1 8.75 10.75'),
    ],
  },
  check: { tags: ['done', 'ok'], draw: [poly([[5, 12.5], [10, 17.5], [19, 7]])] },
  delete: {
    tags: ['backspace', 'erase', 'remove'],
    draw: [
      ...body(poly([[21.5, 5, 2.5], [21.5, 19, 2.5], [8.5, 19, 1.5], [2.5, 12, 1], [8.5, 5, 1.5]], { closed: true })),
      line(11.5, 9.5, 16.5, 14.5),
      line(16.5, 9.5, 11.5, 14.5),
    ],
  },
  'double-check': {
    tags: ['read', 'seen', 'done'],
    draw: [poly([[2, 12.5], [6.75, 17.25], [15.5, 7]]), poly([[11.25, 16], [12.5, 17.25], [21.5, 7]])],
  },
  download: {
    draw: [
      poly([[3.5, 14], [3.5, 20.5, 3], [20.5, 20.5, 3], [20.5, 14]]),
      line(12, 3.5, 12, 15),
      poly([[7, 10], [12, 15], [17, 10]]),
    ],
  },
  explosion: {
    tags: ['boom', 'blast', 'bang'],
    draw: body(
      poly(
        [[12, 2.5], [14, 7.5], [19, 4.5], [17.25, 9.75], [21.5, 11.5], [17.25, 14], [19.5, 19.5], [13.75, 16.75], [11.5, 21.5], [9.75, 16.5], [4, 19], [6.5, 13.75], [2.5, 11], [7, 9.25], [5, 4], [10, 7]],
        { closed: true, r: 0.6 },
      ),
    ),
  },
  eye: {
    tags: ['view', 'show'],
    draw: [...body(path(EYE)), circle(12, 12, 3)],
  },
  'eye-closed': {
    tags: ['hide', 'sleep'],
    draw: [
      path('M2.5 9.5C4.6 13.6 8 15.5 12 15.5S19.4 13.6 21.5 9.5'),
      line(12, 15.5, 12, 19),
      line(6.75, 14.25, 5, 17.25),
      line(17.25, 14.25, 19, 17.25),
      line(3.75, 11.5, 2, 13.5),
      line(20.25, 11.5, 22, 13.5),
    ],
  },
  'eye-off': {
    tags: ['hide'],
    draw: [...body(path(EYE)), circle(12, 12, 3), line(3.5, 3.5, 20.5, 20.5)],
  },
  filter: { draw: [...funnel()] },
  'filter-dashed-panel': {
    tags: ['funnel', 'sort'],
    draw: [
      line(3, 6, 3, 9), line(3, 15, 3, 18), line(21, 6, 21, 9), line(21, 15, 21, 18),
      line(6, 3, 9, 3), line(15, 3, 18, 3), line(6, 21, 9, 21), line(15, 21, 18, 21),
      ...place(funnel(), 0.5, 12, 12.25),
    ],
  },
  'filter-off': { tags: ['funnel', 'clear'], draw: filterOff() },
  'fire-extinguisher': {
    tags: ['safety', 'fire'],
    draw: [
      ...body(path('M5.5 21.5V13A4.25 4.25 0 0 1 14 13V21.5Z')),
      line(5.5, 16.5, 14, 16.5),
      line(9.75, 8.75, 9.75, 6),
      line(6, 3.5, 13, 5),
      path('M9.75 6H15.5A3 3 0 0 1 18.5 9V17.5'),
      poly([[17, 21], [18.5, 17.5], [20, 21]]),
    ],
  },
  flame: { tags: ['hot', 'trending'], draw: flame() },
  'flame-2': {
    tags: ['fire', 'hot'],
    draw: [
      ...body(path('M12 21.5A6.5 6.5 0 0 1 5.5 15C5.5 10.5 9 7.5 12 2.5C15 7.5 18.5 10.5 18.5 15A6.5 6.5 0 0 1 12 21.5Z')),
      path('M12 18.75A2.5 2.5 0 0 1 9.5 16.25C9.5 14.75 10.5 13.75 12 11.75C13.5 13.75 14.5 14.75 14.5 16.25A2.5 2.5 0 0 1 12 18.75Z'),
    ],
  },
  'flame-off': { tags: ['fire', 'cold'], draw: off(flame()) },
  'hand-heart': {
    tags: ['care', 'charity', 'donate'],
    draw: [
      ...place(heart(), 0.42, 13.5, 6.5),
      line(2.5, 13, 2.5, 21),
      path('M5.5 14H9C10.25 14 11 14.75 11.75 15.5H14.25A1.5 1.5 0 0 1 14.25 18.5H10'),
      path('M5.5 20.5H14.5C15.5 20.5 16.25 20.1 16.9 19.5L20.9 15.6A1.5 1.5 0 0 0 18.8 13.5L16.75 15.4'),
    ],
  },
  heart: { tags: ['like', 'favorite'], draw: heart() },
  'heart-crack': {
    tags: ['broken', 'breakup'],
    draw: [...heart(), poly([[12, 6.6], [10, 10.25], [13.75, 12.75], [11.5, 16.5]])],
  },
  'heart-handshake': {
    tags: ['partnership', 'trust', 'deal'],
    draw: [
      ...heart(),
      path('M12 6.6L9 9.6A1.75 1.75 0 0 0 11.5 12.1L13 10.75A2.25 2.25 0 0 1 16 10.75L19.8 14'),
      line(16.25, 11, 13.25, 14),
      line(18.4, 12.8, 15.4, 15.8),
    ],
  },
  'heart-off': { tags: ['unlike', 'dislike'], draw: off(heart()) },
  'heart-plus': { tags: ['like', 'add', 'favorite'], draw: badged(heart(), gPlus(18, 18)) },
  'heart-zap': { tags: ['energy', 'health'], draw: [...heart(), ...place(detail(zap()), 0.56, 12, 12.6)] },
  hearts: {
    tags: ['love', 'likes'],
    draw: [...place(heart(), 0.68, 9, 14), ...place(heart(), 0.45, 17.5, 7)],
  },
  info: { draw: [...ring(), line(12, 11, 12, 16.5), dot(12, 7.75)] },
  key: { tags: ['password'], draw: key() },
  'key-off': { tags: ['password', 'revoke'], draw: off(key()) },
  'key-round': {
    tags: ['password', 'access'],
    draw: [...body(circle(8.5, 15.5, 5.5)), dot(7, 17), line(12.4, 11.6, 20.5, 3.5), line(17.75, 6.25, 20, 8.5)],
  },
  'key-square': {
    tags: ['password', 'access'],
    draw: [
      ...body(rect(2.5, 12.5, 9, 9, 2.5)),
      dot(7, 17),
      line(10.27, 13.23, 20.5, 3),
      line(17.5, 6, 20, 8.5),
      line(14.75, 8.75, 16.75, 10.75),
    ],
  },
  lifebuoy: {
    tags: ['help', 'support', 'rescue'],
    draw: [
      ...body(circle(12, 12, 9.5)),
      circle(12, 12, 4),
      line(14.83, 9.17, 18.72, 5.28),
      line(9.17, 9.17, 5.28, 5.28),
      line(9.17, 14.83, 5.28, 18.72),
      line(14.83, 14.83, 18.72, 18.72),
    ],
  },
  lightbulb: { tags: ['idea', 'tip'], draw: bulb() },
  'lightbulb-on': {
    tags: ['idea', 'tip', 'light'],
    draw: [
      ...place(bulb(), 0.78, 12, 13.5),
      line(12, 1.5, 12, 3),
      line(4.5, 4.5, 5.6, 5.6),
      line(19.5, 4.5, 18.4, 5.6),
      line(2, 11, 3.5, 11),
      line(22, 11, 20.5, 11),
    ],
  },
  lock: {
    tags: ['private', 'secure'],
    draw: [...body(rect(4.5, 10.5, 15, 11, 3)), path('M8 10.5V7.5A4 4 0 0 1 16 7.5V10.5'), line(12, 14.75, 12, 17.25)],
  },
  'lock-check': { tags: ['secure', 'verified'], draw: badged(lock(), gCheck(18, 18)) },
  'lock-clock': { tags: ['timeout', 'schedule'], draw: badged(lock(), clockBadge()) },
  'lock-off': { tags: ['unsecure', 'public'], draw: off(lock()) },
  'lock-plus': { tags: ['secure', 'add'], draw: badged(lock(), gPlus(18, 18)) },
  'more-horizontal': { tags: ['menu', 'ellipsis'], draw: [dot(5.5, 12), dot(12, 12), dot(18.5, 12)] },
  'more-vertical': { tags: ['menu', 'ellipsis'], draw: [dot(12, 5.5), dot(12, 12), dot(12, 18.5)] },
  'octagon-alert': { tags: ['warning', 'error'], draw: octagon(gAlert(12, 12)) },
  'octagon-minus': { tags: ['stop', 'block'], draw: octagon(gMinus(12, 12)) },
  'octagon-x': { tags: ['stop', 'error'], draw: octagon(gX(12, 12)) },
  password: {
    tags: ['secret', 'pin', 'login'],
    draw: [...body(rect(2.5, 6.5, 19, 11, 3)), dot(6.75, 12), dot(10, 12), dot(13.25, 12), line(17, 9.5, 17, 14.5)],
  },
  question: {
    tags: ['help', 'unknown'],
    draw: [path('M7.75 7.75A4.25 4.25 0 0 1 16.25 8.75C16.25 12 12 12.25 12 15.5'), dot(12, 20)],
  },
  shield: { tags: ['security', 'protection'], draw: shield() },
  'shield-alert': { draw: shield([line(12, 8, 12, 12), dot(12, 15.25)]) },
  'shield-arrow-right': { tags: ['security', 'forward'], draw: shield(gArrow(12, 11.5)) },
  'shield-check': { tags: ['security'], draw: shield([poly([[8.75, 12], [11, 14.25], [15.25, 9.5]])]) },
  'shield-cog': { tags: ['security', 'settings'], draw: shield(gCog(12, 11.5)) },
  'shield-globe': { tags: ['security', 'network', 'web'], draw: shield(gGlobe(12, 11.5)) },
  'shield-heart': { tags: ['care', 'insurance'], draw: shield(gHeart(12, 11.5)) },
  'shield-info': { tags: ['security'], draw: shield(gInfo(12, 11.5)) },
  'shield-key': { tags: ['security', 'access'], draw: shield(gKey(12, 11.5)) },
  'shield-lock': { tags: ['security', 'private'], draw: shield(gLock(12, 11.75)) },
  'shield-minus': { tags: ['security', 'remove'], draw: shield(gMinus(12, 11.5)) },
  'shield-off': { draw: shield([line(3.5, 3.5, 20.5, 20.5)]) },
  'shield-plus': { tags: ['security', 'add'], draw: shield(gPlus(12, 11.5)) },
  'shield-question': { tags: ['security', 'help'], draw: shield(gQuestion(12, 11.5)) },
  'shield-search': { tags: ['security', 'scan'], draw: shield(gSearch(12, 11.5)) },
  'shield-terminal': { tags: ['security', 'console'], draw: shield(gTerminal(12, 11.5)) },
  'shield-user': { tags: ['security', 'account'], draw: shield(gUser(12, 11.25)) },
  'shield-x': { tags: ['security', 'unsafe'], draw: shield(gX(12, 11.5)) },
  siren: {
    tags: ['alarm', 'emergency', 'police'],
    draw: [
      ...body(path('M6 18V12A6 6 0 0 1 18 12V18Z'), rect(3.5, 18, 17, 3.5, 1.25)),
      path('M9.5 15V12.25A2.5 2.5 0 0 1 12 9.75'),
      line(12, 1.5, 12, 3),
      line(4.25, 4.75, 5.25, 5.75),
      line(19.75, 4.75, 18.75, 5.75),
    ],
  },
  star: { tags: ['favorite'], draw: star() },
  'star-half': {
    tags: ['rating'],
    draw: [
      ...body(poly([rp(5, 0), rp(6), rp(7), rp(8), rp(9), rp(0, 0.5)], { closed: true })),
      poly([rp(0, 0.5), rp(1), rp(2), rp(3), rp(4), rp(5, 0)]),
    ],
  },
  'star-off': { tags: ['unfavorite'], draw: off(star()) },
  'star-shooting': {
    tags: ['wish', 'meteor'],
    draw: [...place(star(), 0.62, 15.25, 8.75), line(2.5, 17.5, 7.75, 12.25), line(5.5, 21.5, 11.75, 15.25), line(2.5, 21.5, 4, 20)],
  },
  stars: {
    tags: ['rating', 'favorites'],
    draw: [...place(star(), 0.62, 8.75, 14.5), ...place(star(), 0.38, 18, 5.5), ...place(star(), 0.38, 18.5, 17.5)],
  },
  'triangle-alert': {
    tags: ['warning', 'caution'],
    draw: [...body(poly([[12, 3], [21.5, 20], [2.5, 20]], { closed: true, r: 2.5 })), line(12, 9.5, 12, 13.5), dot(12, 16.75)],
  },
  unlock: {
    draw: [...body(rect(4.5, 10.5, 15, 11, 3)), path('M8 10.5V7.5A4 4 0 0 1 15.75 6.1'), line(12, 14.75, 12, 17.25)],
  },
  upload: {
    draw: [
      poly([[3.5, 14], [3.5, 20.5, 3], [20.5, 20.5, 3], [20.5, 14]]),
      line(12, 15, 12, 3.5),
      poly([[7, 8.5], [12, 3.5], [17, 8.5]]),
    ],
  },
  x: { tags: ['close', 'cancel'], draw: [line(6, 6, 18, 18), line(18, 6, 6, 18)] },
  zap: { tags: ['flash', 'fast'], draw: zap() },
  'zap-off': { tags: ['power', 'disabled'], draw: zapOff() },
  'zoom-in': {
    draw: [...body(circle(10.5, 10.5, 7)), line(15.75, 15.75, 20.5, 20.5), line(10.5, 8, 10.5, 13), line(8, 10.5, 13, 10.5)],
  },
  'zoom-out': { draw: [...body(circle(10.5, 10.5, 7)), line(15.75, 15.75, 20.5, 20.5), line(8, 10.5, 13, 10.5)] },
  trash: {
    tags: ['delete', 'remove'],
    draw: [
      ...body(poly([[5.5, 6], [6.5, 21, 2.5], [17.5, 21, 2.5], [18.5, 6]], { closed: true })),
      line(3.5, 6, 20.5, 6),
      poly([[9, 6], [9, 3.5, 1], [15, 3.5, 1], [15, 6]]),
      line(10, 10.5, 10, 16.5),
      line(14, 10.5, 14, 16.5),
    ],
  },
  pencil: {
    tags: ['edit'],
    draw: [
      ...body(poly([[16, 4, 1.5], [20, 8, 1.5], [8, 20, 0.5], [3.5, 20.5, 0.5], [4, 16, 0.5]], { closed: true })),
      line(13.25, 6.75, 17.25, 10.75),
    ],
  },
  'check-check': {
    tags: ['done', 'complete', 'read'],
    draw: [poly([[5, 7], [8.5, 10.5], [18.5, 2.5]]), poly([[5, 16.5], [8.5, 20], [18.5, 12]])],
  },
  handshake: {
    tags: ['deal', 'agreement', 'partnership'],
    draw: [
      line(2.5, 6, 2.5, 14),
      line(21.5, 6, 21.5, 14),
      path('M21.5 7.5H17.5L14.75 6.25C13.9 5.85 12.9 6 12.25 6.6L8.75 9.75A1.6 1.6 0 0 0 11 12L13.25 10.25C14 9.65 15.1 9.7 15.8 10.35L19.5 13.75H21.5'),
      path('M2.5 7.5H5.5L9.25 6.5'),
      path('M2.5 13H5L10.5 18.5C11.25 19.25 12.5 19.25 13.25 18.5L17 15.25'),
      line(12.75, 13.25, 10, 16),
      line(15, 14.75, 12.25, 17.5),
    ],
  },
  'lock-keyhole': {
    tags: ['secure', 'private'],
    draw: [...body(rect(4.5, 10.5, 15, 11, 3)), path('M8 10.5V7.5A4 4 0 0 1 16 7.5V10.5'), ...keyhole()],
  },
  'lock-keyhole-open': {
    tags: ['unlocked', 'unsecure'],
    draw: [...body(rect(4.5, 10.5, 15, 11, 3)), path('M8 10.5V7.5A4 4 0 0 1 15.75 6.1'), ...keyhole()],
  },
  'pencil-line': {
    tags: ['edit', 'write', 'sign'],
    draw: [...place([...body(poly(PENCIL, { closed: true })), line(13.25, 6.75, 17.25, 10.75)], 0.82, 10.75, 10.5), line(13, 20.5, 21, 20.5)],
  },
  'shield-half': {
    tags: ['security', 'partial', 'protection'],
    draw: [
      ...body(path('M12 2.5L4.5 5.25V11C4.5 15.75 7.5 19.5 12 21.5Z', { sharp: 'M12 2.5L4.5 5.25V11C4.5 15.75 7.5 19.5 12 21.5Z' })),
      path('M12 2.5L19.5 5.25V11C19.5 15.75 16.5 19.5 12 21.5'),
    ],
  },
  vote: {
    tags: ['ballot', 'election', 'poll'],
    draw: [
      ...body(rect(3, 12.5, 18, 9, 2.5)),
      poly([[7, 12.5], [7, 4.5, 1.5], [17, 4.5, 1.5], [17, 12.5]]),
      poly([[9.5, 8.75], [11.25, 10.5], [14.5, 7]]),
    ],
  },
});
