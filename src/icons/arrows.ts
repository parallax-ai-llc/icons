import { body, circle, datan2, dcos, defineIcons, dot, dsin, edge, line, path, plate, poly, rect, type Prim } from '../core.ts';

type M = [number, number, number, number];
const R90: M = [0, -1, 1, 0];
const R180: M = [-1, 0, 0, -1];
const R270: M = [0, 1, -1, 0];
const FX: M = [-1, 0, 0, 1];
const FY: M = [1, 0, 0, -1];
const TR: M = [0, 1, 1, 0];
const mul = (a: M, b: M): M => [
  a[0] * b[0] + a[1] * b[2],
  a[0] * b[1] + a[1] * b[3],
  a[2] * b[0] + a[3] * b[2],
  a[2] * b[1] + a[3] * b[3],
];

const n3 = (v: number) => String(Math.round(v * 1000) / 1000);
const pt = (m: M, x: number, y: number): [number, number] => [
  12 + m[0] * (x - 12) + m[1] * (y - 12),
  12 + m[2] * (x - 12) + m[3] * (y - 12),
];

function tPath(m: M, d: string): string {
  const toks = [...d.matchAll(/([MLHVACZ])|(-?(?:\d+\.?\d*|\.\d+))/g)].map((t): string | number => t[1] ?? Number(t[2]));
  const flip = m[0] * m[3] - m[1] * m[2] < 0;
  const swap = m[0] === 0;
  let out = '';
  let cmd = '';
  let cx = 0;
  let cy = 0;
  let i = 0;
  const P = (x: number, y: number) => pt(m, x, y).map(n3).join(' ');
  while (i < toks.length) {
    if (typeof toks[i] === 'string') cmd = toks[i++] as string;
    const n = () => toks[i++] as number;
    if (cmd === 'Z') {
      out += 'Z';
      continue;
    }
    if (cmd === 'M' || cmd === 'L') {
      cx = n();
      cy = n();
      out += `${cmd}${P(cx, cy)}`;
      if (cmd === 'M') cmd = 'L';
    } else if (cmd === 'H') {
      cx = n();
      out += `L${P(cx, cy)}`;
    } else if (cmd === 'V') {
      cy = n();
      out += `L${P(cx, cy)}`;
    } else if (cmd === 'C') {
      const a = [n(), n(), n(), n(), n(), n()];
      cx = a[4];
      cy = a[5];
      out += `C${P(a[0], a[1])} ${P(a[2], a[3])} ${P(a[4], a[5])}`;
    } else if (cmd === 'A') {
      let rx = n();
      let ry = n();
      n();
      const large = n();
      const sweep = n();
      cx = n();
      cy = n();
      if (swap) [rx, ry] = [ry, rx];
      out += `A${n3(rx)} ${n3(ry)} 0 ${large} ${flip ? 1 - sweep : sweep} ${P(cx, cy)}`;
    }
  }
  return out;
}

function T(m: M, prims: Prim[]): Prim[] {
  return prims.map((p) => {
    if (p.kind === 'line') {
      const [x1, y1] = pt(m, p.x1, p.y1);
      const [x2, y2] = pt(m, p.x2, p.y2);
      return { ...p, x1, y1, x2, y2 };
    }
    if (p.kind === 'circle') {
      const [cx, cy] = pt(m, p.cx, p.cy);
      return { ...p, cx, cy };
    }
    if (p.kind === 'rect') {
      const [ax, ay] = pt(m, p.x, p.y);
      const [bx, by] = pt(m, p.x + p.w, p.y + p.h);
      return { ...p, x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) };
    }
    return { ...p, d: tPath(m, p.d), sharp: tPath(m, p.sharp) };
  });
}

function hd(x: number, y: number, deg: number, s = 6): Prim {
  const a = (deg * Math.PI) / 180;
  const dx = dcos(a);
  const dy = dsin(a);
  const bx = x - s * dx;
  const by = y - s * dy;
  return poly([[bx - s * dy, by + s * dx], [x, y], [bx + s * dy, by - s * dx]]);
}

function arrow(x1: number, y1: number, x2: number, y2: number, s = 6): Prim[] {
  return [line(x1, y1, x2, y2), hd(x2, y2, (datan2(y2 - y1, x2 - x1) * 180) / Math.PI, s)];
}

function corner(x: number, y: number, deg: number, arm: number): Prim {
  return hd(x, y, deg, arm / Math.SQRT2);
}

function arcArrow(cx: number, cy: number, r: number, a0: number, a1: number, s = 4): Prim[] {
  const p = (a: number) => [cx + r * dcos((a * Math.PI) / 180), cy + r * dsin((a * Math.PI) / 180)].map(n3).join(' ');
  const end = [cx + r * dcos((a1 * Math.PI) / 180), cy + r * dsin((a1 * Math.PI) / 180)];
  const bend = (s / r / 2) * (180 / Math.PI);
  return [path(`M${p(a0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p(a1)}`), hd(end[0], end[1], a1 + 90 - bend, s)];
}

function dbox(x: number, y: number, w: number, h: number, skip: string[] = [], r = 1.5, a = 2.25): Prim[] {
  const out: Prim[] = [];
  const cor = (k: string, px: number, py: number, sx: number, sy: number) => {
    if (!skip.includes(k)) out.push(poly([[px + sx * a, py], [px, py, r], [px, py + sy * a]]));
  };
  cor('tl', x, y, 1, 1);
  cor('tr', x + w, y, -1, 1);
  cor('br', x + w, y + h, -1, -1);
  cor('bl', x, y + h, 1, -1);
  const side = (k: string, len: number, at: (t: number) => [number, number, number, number]) => {
    if (skip.includes(k)) return;
    const inner = len - 2 * a;
    const n = Math.max(0, Math.round((inner - 3.25) / 5.25));
    const gap = (inner - n * 2) / (n + 1);
    for (let j = 0; j < n; j++) {
      const t = a + gap + j * (2 + gap);
      out.push(line(...at(t)));
    }
  };
  side('t', w, (t) => [x + t, y, x + t + 2, y]);
  side('b', w, (t) => [x + t, y + h, x + t + 2, y + h]);
  side('l', h, (t) => [x, y + t, x, y + t + 2]);
  side('r', h, (t) => [x + w, y + t, x + w, y + t + 2]);
  return out;
}

const ORTH: Record<string, M> = { right: [1, 0, 0, 1], down: R90, left: R180, up: R270 };
const DIAG: Record<string, M> = { 'up-right': [1, 0, 0, 1], 'down-right': R90, 'down-left': R180, 'up-left': R270 };

const big = (shaft: number, x0: number, tip: number): Prim[] => {
  const hb = tip - 9;
  return body(
    poly(
      [[x0, 8.5, 1.5], [hb, 8.5, 0.5], [hb, 3.5, 1.5], [tip, 12, 1.5], [hb, 20.5, 1.5], [hb, 15.5, 0.5], [x0, 15.5, 1.5]],
      { closed: true },
    ),
  ).concat(shaft ? [line(shaft, 8.5, shaft, 15.5)] : []);
};
const BIG = big(0, 3, 20.5);
const BIG_DASH = big(3.5, 7.5, 20.5);
const BIG_SHORT = big(0, 5.5, 18.5);

const OUT_PANEL = [...dbox(2.5, 5.75, 12.5, 12.5, ['r']), ...arrow(8.75, 12, 21.5, 12, 4)];
const OUT_PANEL_DIAG = [...dbox(2.5, 9, 12.5, 12.5, ['tr']), line(8.75, 15.25, 21, 3), corner(21, 3, -45, 6)];
const IN_PANEL = [...dbox(9, 5.75, 12.5, 12.5, ['l']), ...arrow(2.5, 12, 16, 12, 4)];
const IN_PANEL_DIAG = [...dbox(9, 2.5, 12.5, 12.5, ['bl']), line(3, 21, 16.25, 7.75), corner(16.25, 7.75, -45, 4)];

const sortArrow = (up: boolean, lens: number[]): Prim[] => [
  ...(up ? arrow(6.5, 20.5, 6.5, 3.5, 4) : arrow(6.5, 3.5, 6.5, 20.5, 4)),
  ...lens.map((l, k) => line(13, 6 + k * 6, 13 + l, 6 + k * 6)),
];

const THROUGH = [line(10, 3.5, 10, 20.5), line(3, 12, 6.5, 12), ...arrow(13.5, 12, 21, 12, 5)];
const TO_LINE = [line(20.5, 4, 20.5, 20), ...arrow(3.5, 12, 16.5, 12, 6)];

const PAIR = [...arrow(20, 7.5, 4, 7.5, 4), ...arrow(4, 16.5, 20, 16.5, 4)];
const PAIR_HARPOON = [poly([[8.5, 5], [4, 9.5], [20, 9.5]]), poly([[4, 14.5], [20, 14.5], [15.5, 19]])];
const PAIR_STAGGER = [...arrow(15, 7.5, 3.5, 7.5, 4), ...arrow(9, 16.5, 20.5, 16.5, 4)];
const PAIR_RING = [...arrow(16, 7.5, 3.5, 7.5, 4), circle(19, 7.5, 1.75), ...arrow(8, 16.5, 20.5, 16.5, 4), circle(5, 16.5, 1.75)];

const UTURN = [path('M19 20.5V9.5A4.75 4.75 0 0 0 9.5 9.5V19.5'), hd(9.5, 19.5, 90, 4.5)];
const UTURN_LINE = [path('M19 20.5V9A4.75 4.75 0 0 0 9.5 9V16'), hd(9.5, 16, 90, 4.5), line(4, 20.5, 14, 20.5)];

const BRACKET = [poly([[17.5, 5], [20.5, 5, 1.5], [20.5, 19, 1.5], [17.5, 19]]), ...arrow(3.5, 12, 17.5, 12, 5)];

const CORNER = [poly([[4, 4], [4, 15.5, 3.5], [20, 15.5]]), poly([[15, 10.5], [20, 15.5], [15, 20.5]])];

const EXPAND = [...dbox(3, 3, 18, 18, ['tr'], 2.5, 3), line(9, 15, 21, 3), poly([[16, 3], [21, 3], [21, 8]])];
const EXPAND_BOX = [
  ...dbox(3, 3, 18, 18, ['tr', 'bl', 'l', 'b'], 2.5, 3),
  ...body(rect(3, 13, 8, 8, 2.5)),
  line(14, 10, 21, 3),
  poly([[16, 3], [21, 3], [21, 8]]),
];

const EXPAND_H = [line(12, 4, 12, 20), ...arrow(9, 12, 3, 12, 4), ...arrow(15, 12, 21, 12, 4)];
const MOVE_H = [line(2.5, 12, 21.5, 12), hd(2.5, 12, 180, 3), hd(21.5, 12, 0, 3)];
const MOVE_DIAG = [line(3.5, 20.5, 20.5, 3.5), corner(20.5, 3.5, -45, 5), corner(3.5, 20.5, 135, 5)];
const MOVE_UP = [line(12, 21.5, 12, 2.5), hd(12, 2.5, -90, 3.5)];
const MOVE_UR = [line(4, 20, 20, 4), corner(20, 4, -45, 5)];

const SQ_OUT = [
  ...plate(rect(3, 7, 14, 14, 2.5)),
  ...edge(poly([[11.5, 7], [3, 7, 2.5], [3, 21, 2.5], [17, 21, 2.5], [17, 12.5]])),
  line(10, 14, 21, 3),
  corner(21, 3, -45, 6),
];
const SQ_IN = [
  ...plate(rect(7, 3, 14, 14, 2.5)),
  ...edge(poly([[12.5, 17], [21, 17, 2.5], [21, 3, 2.5], [7, 3, 2.5], [7, 11.5]])),
  line(3, 21, 15, 9),
  corner(15, 9, -45, 4.5),
];

const ROT_SQ = [poly([[19.5, 13], [19.5, 20, 3], [4.5, 20, 3], [4.5, 5.5, 3], [15.5, 5.5]]), hd(15.5, 5.5, 0, 3.5)];

const REFRESH_CW = [...arcArrow(12, 12, 8.5, 195, 330, 3.5), ...arcArrow(12, 12, 8.5, 15, 150, 3.5)];
const ROTATE_CW = [path('M20.5 12A8.5 8.5 0 1 1 18 6L20.5 8.5'), poly([[20.5, 3.5], [20.5, 8.5], [15.5, 8.5]])];
const ARROW_UR = [line(6.5, 17.5, 17, 7), poly([[8, 6.5], [17.5, 6.5], [17.5, 16]])];
const FROM_LINE = [line(3.5, 4, 3.5, 20), ...arrow(7.5, 12, 20.5, 12, 6)];

const SWAP = [path('M3.5 9.5A14 14 0 0 1 20.5 9.5'), hd(20.5, 9.5, 30, 4)];

const dirs = <K extends string>(prefix: string, map: Record<K, M>, draw: Prim[], suffix = '', tags?: string[]) =>
  Object.fromEntries(
    (Object.entries(map) as [K, M][]).map(([k, m]) => [`${prefix}${k}${suffix}`, { tags, draw: T(m, draw) }]),
  );

export const arrows = defineIcons('arrows', {
  ...dirs('arrow-big-', ORTH, BIG),
  ...dirs('arrow-big-', ORTH, BIG_DASH, '-dash'),
  ...dirs('arrow-big-', ORTH, BIG_SHORT, '-short'),
  'arrow-left': { tags: ['back'], draw: [line(19.5, 12, 4.5, 12), poly([[10.5, 6], [4.5, 12], [10.5, 18]])] },
  'arrow-right': { tags: ['next'], draw: [line(4.5, 12, 19.5, 12), poly([[13.5, 6], [19.5, 12], [13.5, 18]])] },
  'arrow-up': { draw: [line(12, 19.5, 12, 4.5), poly([[6, 10.5], [12, 4.5], [18, 10.5]])] },
  'arrow-down': { draw: [line(12, 4.5, 12, 19.5), poly([[6, 13.5], [12, 19.5], [18, 13.5]])] },
  'arrow-up-right': { draw: ARROW_UR },
  'arrow-down-right': { draw: T(R90, ARROW_UR) },
  'arrow-down-left': { draw: T(R180, ARROW_UR) },
  'arrow-up-left': { draw: T(R270, ARROW_UR) },
  ...dirs('arrow-', ORTH, OUT_PANEL, '-dashed-panel'),
  ...dirs('arrow-', DIAG, OUT_PANEL_DIAG, '-dashed-panel'),
  ...dirs('arrow-in-', ORTH, IN_PANEL, '-dashed-panel'),
  ...dirs('arrow-in-', DIAG, IN_PANEL_DIAG, '-dashed-panel'),
  'arrow-down-narrow-wide': { tags: ['sort', 'ascending'], draw: sortArrow(false, [3.5, 6, 8]) },
  'arrow-down-wide-narrow': { tags: ['sort', 'descending'], draw: sortArrow(false, [8, 6, 3.5]) },
  'arrow-up-narrow-wide': { tags: ['sort', 'ascending'], draw: sortArrow(true, [3.5, 6, 8]) },
  'arrow-up-wide-narrow': { tags: ['sort', 'descending'], draw: sortArrow(true, [8, 6, 3.5]) },
  ...dirs('arrow-', ORTH, THROUGH, '-through-line'),
  ...dirs('arrow-', ORTH, TO_LINE, '-to-line'),
  'arrow-left-right': { tags: ['swap', 'exchange'], draw: PAIR },
  'arrow-left-right-2': { tags: ['swap', 'exchange'], draw: PAIR_HARPOON },
  'arrow-left-right-3': { tags: ['swap', 'exchange'], draw: PAIR_STAGGER },
  'arrow-right-left': { tags: ['swap', 'exchange'], draw: T(FX, PAIR) },
  'arrow-right-left-2': { tags: ['swap', 'exchange'], draw: T(FX, PAIR_HARPOON) },
  'arrow-right-left-3': { tags: ['swap', 'exchange'], draw: T(FX, PAIR_STAGGER) },
  'arrow-right-left-4': { tags: ['swap', 'exchange'], draw: PAIR_RING },
  'arrow-up-down': { tags: ['sort', 'swap'], draw: T(TR, PAIR) },
  'arrow-up-down-2': { tags: ['sort', 'swap'], draw: T(TR, PAIR_HARPOON) },
  'arrow-up-down-3': { tags: ['sort', 'swap'], draw: T(TR, PAIR_STAGGER) },
  'arrow-down-up': { tags: ['sort', 'swap'], draw: T(mul(TR, FX), PAIR) },
  'arrow-down-up-2': { tags: ['sort', 'swap'], draw: T(mul(TR, FX), PAIR_HARPOON) },
  'arrow-down-up-3': { tags: ['sort', 'swap'], draw: T(mul(TR, FX), PAIR_STAGGER) },
  'arrow-pull': { tags: ['pull down', 'drag'], draw: [circle(12, 5.5, 2.5), ...arrow(12, 8, 12, 20.5, 5)] },
  'arrow-swap': { tags: ['exchange', 'switch'], draw: [...SWAP, ...T(R180, SWAP)] },
  'arrow-u-turn-left': { tags: ['return'], draw: UTURN },
  'arrow-u-turn-right': { tags: ['return'], draw: T(FX, UTURN) },
  'arrow-u-turn-left-line': { draw: UTURN_LINE },
  'arrow-u-turn-left-line-flip': { draw: T(FY, UTURN_LINE) },
  'arrow-u-turn-right-line': { draw: T(FX, UTURN_LINE) },
  'arrow-u-turn-right-line-flip': { draw: T(R180, UTURN_LINE) },
  'arrow-u-turn-up-line': { draw: T(R90, UTURN_LINE) },
  'arrow-u-turn-up-line-flip': { draw: T(mul(FX, R90), UTURN_LINE) },
  'arrow-u-turn-down-line': { draw: T(mul(FY, R90), UTURN_LINE) },
  'arrow-u-turn-down-line-flip': { draw: T(R270, UTURN_LINE) },
  ...dirs('bracket-arrow-', ORTH, BRACKET),
  'corner-down-right': { draw: CORNER },
  'corner-down-left': { draw: T(FX, CORNER) },
  'corner-right-down': { draw: T(TR, CORNER) },
  'corner-left-down': { draw: T(mul(FX, TR), CORNER) },
  'corner-right-up': { draw: T(mul(FY, TR), CORNER) },
  'corner-left-up': { draw: T(mul(R180, TR), CORNER) },
  ...dirs('expand-dashed-', DIAG, EXPAND, '', ['enlarge', 'resize']),
  ...dirs('expand-dashed-', DIAG, EXPAND_BOX, '-box', ['enlarge', 'resize']),
  'expand-horizontal': { tags: ['widen'], draw: EXPAND_H },
  'expand-vertical': { tags: ['heighten'], draw: T(R90, EXPAND_H) },
  'log-in': {
    tags: ['sign in'],
    draw: [poly([[14, 3.5], [20.5, 3.5, 3], [20.5, 20.5, 3], [14, 20.5]]), line(3.5, 12, 15, 12), poly([[10.5, 7.5], [15, 12], [10.5, 16.5]])],
  },
  'log-out': {
    tags: ['sign out'],
    draw: [poly([[10, 3.5], [3.5, 3.5, 3], [3.5, 20.5, 3], [10, 20.5]]), line(9, 12, 20.5, 12), poly([[16, 7.5], [20.5, 12], [16, 16.5]])],
  },
  merge: {
    tags: ['combine', 'join'],
    draw: [
      poly([[6, 20.5], [6, 18.5, 1.5], [12, 12.5, 2], [12, 3.5]]),
      poly([[18, 20.5], [18, 18.5, 1.5], [12, 12.5]]),
      hd(12, 3.5, -90, 4.5),
    ],
  },
  split: {
    tags: ['fork', 'branch'],
    draw: [poly([[12, 21], [12, 12, 1.5], [5, 5]]), line(12, 12, 19, 5), corner(5, 5, -135, 5), corner(19, 5, -45, 5)],
  },
  'split-2': {
    tags: ['fork', 'branch'],
    draw: [line(7, 21, 7, 3.5), hd(7, 3.5, -90, 3.5), path('M7 18C7 13.5 17 14 17 9V3.5'), hd(17, 3.5, -90, 3.5)],
  },
  move: {
    draw: [
      line(12, 2.5, 12, 21.5),
      line(2.5, 12, 21.5, 12),
      poly([[9, 5.5], [12, 2.5], [15, 5.5]]),
      poly([[9, 18.5], [12, 21.5], [15, 18.5]]),
      poly([[5.5, 9], [2.5, 12], [5.5, 15]]),
      poly([[18.5, 9], [21.5, 12], [18.5, 15]]),
    ],
  },
  'move-3d': {
    tags: ['axis', 'xyz'],
    draw: [
      line(9, 15, 9, 3), hd(9, 3, -90, 3),
      line(9, 15, 21, 15), hd(21, 15, 0, 3),
      line(9, 15, 3, 21), corner(3, 21, 135, 4.25),
    ],
  },
  'move-dashed-panel': {
    tags: ['drag'],
    draw: [
      ...dbox(3, 3, 18, 18, ['t', 'b', 'l', 'r'], 2.5, 3.5),
      line(12, 5.5, 12, 18.5), line(5.5, 12, 18.5, 12),
      hd(12, 5.5, -90, 2.25), hd(12, 18.5, 90, 2.25), hd(5.5, 12, 180, 2.25), hd(18.5, 12, 0, 2.25),
    ],
  },
  'move-diagonal': { draw: MOVE_DIAG },
  'move-diagonal-flip': { draw: T(FX, MOVE_DIAG) },
  'move-horizontal': { draw: MOVE_H },
  'move-vertical': { draw: T(R90, MOVE_H) },
  ...dirs('move-', { up: [1, 0, 0, 1] as M, right: R90, down: R180, left: R270 }, MOVE_UP),
  ...dirs('move-', DIAG, MOVE_UR),
  redirect: { tags: ['forward', 'route'], draw: [path('M4.5 20.5V15A7 7 0 0 1 11.5 8H19.5'), hd(19.5, 8, 0, 4.5)] },
  undo: { draw: [poly([[9, 14], [4, 9], [9, 4]]), path('M4 9H15.5A5 5 0 0 1 15.5 19H11')] },
  redo: { draw: [poly([[15, 14], [20, 9], [15, 4]]), path('M20 9H8.5A5 5 0 0 0 8.5 19H13')] },
  'undo-dot': { draw: [poly([[9, 14], [4, 9], [9, 4]]), path('M4 9H15.5A5 5 0 0 1 15.5 19H11'), dot(6, 19)] },
  'redo-dot': { draw: [poly([[15, 14], [20, 9], [15, 4]]), path('M20 9H8.5A5 5 0 0 0 8.5 19H13'), dot(18, 19)] },
  refresh: {
    tags: ['reload', 'sync'],
    draw: [
      path('M3.5 12A8.5 8.5 0 0 1 19.5 8'),
      poly([[19.5, 3.5], [19.5, 8], [15, 8]]),
      path('M20.5 12A8.5 8.5 0 0 1 4.5 16'),
      poly([[4.5, 20.5], [4.5, 16], [9, 16]]),
    ],
  },
  'refresh-cw': { tags: ['reload', 'sync'], draw: REFRESH_CW },
  'refresh-ccw': { tags: ['reload', 'sync'], draw: T(FX, REFRESH_CW) },
  'refresh-ccw-dot': { tags: ['reload', 'sync'], draw: [...T(FX, REFRESH_CW), dot(12, 12)] },
  'refresh-cw-alert': { tags: ['sync error', 'warning'], draw: [...REFRESH_CW, line(12, 8.5, 12, 12.5), dot(12, 15.5)] },
  'refresh-cw-off': {
    tags: ['sync disabled'],
    // The two arrows are turned so the slash passes between them and cuts neither.
    draw: [...arcArrow(12, 12, 8.5, 252, 378, 3.5), ...arcArrow(12, 12, 8.5, 72, 198, 3.5), line(3, 3, 21, 21)],
  },
  'rotate-ccw': {
    tags: ['reset'],
    draw: [path('M3.5 12A8.5 8.5 0 1 0 6 6L3.5 8.5'), poly([[3.5, 3.5], [3.5, 8.5], [8.5, 8.5]])],
  },
  'rotate-cw': { draw: ROTATE_CW },
  'rotate-cw-plus': { draw: [...ROTATE_CW, line(12, 9, 12, 15), line(9, 12, 15, 12)] },
  'rotate-cw-square': { draw: ROT_SQ },
  'rotate-ccw-square': { draw: T(FX, ROT_SQ) },
  'rotate-3d': {
    tags: ['orbit', 'spin'],
    // A ring orbiting an upright axis: the axis is in front of the far side of the ring and
    // behind the near side, and the ring opens on the left for the arrowhead.
    draw: [
      line(12, 2.5, 12, 14.5),
      line(12, 18.5, 12, 21.5),
      path('M5.037 9.419A8.5 4.5 0 1 1 4.639 14.25'),
      hd(4.639, 14.25, -137.48, 3.5),
    ],
  },
  'scale-3d': {
    tags: ['resize', 'axis'],
    draw: [line(3.5, 3.5, 3.5, 12), line(12, 20.5, 20.5, 20.5), ...body(rect(3.5, 12, 8.5, 8.5, 2)), line(14.5, 9.5, 20.5, 3.5), corner(20.5, 3.5, -45, 5)],
  },
  ...dirs('square-arrow-out-', DIAG, SQ_OUT),
  ...dirs('square-arrow-in-', DIAG, SQ_IN),
  'square-arrow-out-up-right-off': {
    draw: [
      ...plate(rect(3, 7, 14, 14, 2.5)),
      ...edge(poly([[3, 11], [3, 21, 2.5], [15, 21]])),
      line(13.8, 10.2, 21, 3),
      corner(21, 3, -45, 6),
      line(3, 3, 21, 21),
    ],
  },
  'external-link': {
    tags: ['open', 'new tab'],
    draw: [
      ...plate(rect(3.5, 3.5, 17, 17, 3)),
      ...edge(poly([[11, 3.5], [3.5, 3.5, 3], [3.5, 20.5, 3], [20.5, 20.5, 3], [20.5, 13]])),
      poly([[14.5, 3.5], [20.5, 3.5], [20.5, 9.5]]),
      line(20.5, 3.5, 11.5, 12.5),
    ],
  },
  'arrow-down-from-line': { tags: ['download', 'drop'], draw: T(R90, FROM_LINE) },
  'arrow-up-from-line': { tags: ['upload', 'lift'], draw: T(R270, FROM_LINE) },
  combine: {
    tags: ['join', 'unite'],
    draw: [
      rect(2.5, 2.5, 7, 7, 1.5),
      rect(2.5, 14.5, 7, 7, 1.5),
      poly([[9.5, 6], [12, 6, 1.5], [12, 18, 1.5], [9.5, 18]]),
      line(12, 12, 14.5, 12),
      ...body(rect(14.5, 8.5, 7, 7, 1.5)),
    ],
  },
  'corner-up-right': { draw: T(FY, CORNER) },
  orbit: {
    tags: ['planet', 'space', 'moon'],
    draw: [...body(circle(12, 12, 4)), path('M19.935 8.954A8.5 8.5 0 1 1 15.046 4.065'), circle(18.01, 5.99, 2)],
  },
});
