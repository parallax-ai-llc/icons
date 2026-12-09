import { body, dcos, defineIcons, dhypot, dsin, edge, line, path, plate, poly, rect, type Point, type Prim } from '../core.ts';

type XY = [number, number];
type Tf = (p: XY) => XY;
const RAD = Math.PI / 180;
const n3 = (v: number) => Math.round(v * 1000) / 1000;
const fx = (p: XY) => `${n3(p[0])} ${n3(p[1])}`;

const moved: Tf = ([x, y]) => [x + 1, y];
const turns: Record<'up' | 'down' | 'left' | 'right', Tf> = {
  up: moved,
  down: (p) => {
    const [x, y] = moved(p);
    return [24 - x, 24 - y];
  },
  right: (p) => {
    const [x, y] = moved(p);
    return [24 - y, x];
  },
  // The left hand is the right one mirrored, so the thumb stays above the finger.
  left: (p) => {
    const [x, y] = moved(p);
    return [y, x];
  },
};

class Pen {
  d = '';
  t: Tf;
  sweep: 0 | 1;
  /** `mirror` is set when the transform flips the drawing, so arcs keep bending outward. */
  constructor(t: Tf = (p) => p, mirror = false) {
    this.t = t;
    this.sweep = mirror ? 0 : 1;
  }
  M(p: XY) {
    this.d += `M${fx(this.t(p))}`;
    return this;
  }
  L(p: XY) {
    this.d += `L${fx(this.t(p))}`;
    return this;
  }
  A(r: number, p: XY, large = 0) {
    this.d += `A${r} ${r} 0 ${large} ${this.sweep} ${fx(this.t(p))}`;
    return this;
  }
  Z() {
    this.d += 'Z';
    return this;
  }
}

function thumb(tip: XY, wall: number) {
  const u: XY = [-0.6, -0.8];
  const w = 1.75;
  const inner: XY = [tip[0] + w * 0.8, tip[1] - w * 0.6];
  const outer: XY = [tip[0] - w * 0.8, tip[1] + w * 0.6];
  const t = (wall - inner[0]) / -u[0];
  const join: XY = [wall, inner[1] - t * u[1]];
  return { inner, outer, join };
}

const onArc = (c: XY, r: number, a: number): XY => [c[0] + r * dcos(a * RAD), c[1] + r * dsin(a * RAD)];

const OPEN = thumb([4.75, 12.25], 6.5);
const openHand = (pen = new Pen()) =>
  pen
    .M(OPEN.join)
    .L([6.5, 7.25]).A(1.75, [10, 7.25])
    .L([10, 11]).L([10, 5.25]).A(1.75, [13.5, 5.25])
    .L([13.5, 11]).L([13.5, 6.25]).A(1.75, [17, 6.25])
    .L([17, 11.5]).L([17, 8.75]).A(1.75, [20.5, 8.75])
    .L([20.5, 14.5]).A(7, [13.5, 21.5])
    .L([10.5, 21.5]).A(4, [7.04, 19.5])
    .L(OPEN.outer).A(1.75, OPEN.inner)
    .Z().d;

const FIST = thumb([4.75, 14], 6.5);
const fist = () =>
  new Pen()
    .M(FIST.join)
    .L([6.5, 9.75]).A(1.75, [10, 9.75])
    .L([10, 11.75]).L([10, 8.75]).A(1.75, [13.5, 8.75])
    .L([13.5, 11.75]).L([13.5, 9.25]).A(1.75, [17, 9.25])
    .L([17, 12]).L([17, 10.75]).A(1.75, [20.5, 10.75])
    .L([20.5, 15]).A(6.5, [14, 21.5])
    .L([10.5, 21.5]).A(4, [7.04, 19.5])
    .L(FIST.outer).A(1.75, FIST.inner)
    .Z().d;

const POINT = thumb([4.5, 13.75], 8);
const pointer = (t: Tf, mirror = false) =>
  new Pen(t, mirror)
    .M(POINT.join)
    .L([8, 4.25]).A(1.75, [11.5, 4.25])
    .L([11.5, 13]).L([11.5, 11.25]).A(1.75, [15, 11.25])
    .L([15, 13.5]).L([15, 12.25]).A(1.75, [18.5, 12.25])
    .L([18.5, 15.5]).A(5.5, [13, 21])
    .L([11, 21]).A(3.5, [7.97, 19.25])
    .L(POINT.outer).A(1.75, POINT.inner)
    .Z().d;

const PALM: XY = [13.5, 14.5];
const handOff = () => [
  ...plate(path(openHand())),
  ...edge(
    path(
      new Pen()
        .M(onArc(PALM, 7, 57.8)).A(7, [13.5, 21.5])
        .L([10.5, 21.5]).A(4, [7.04, 19.5])
        .L(OPEN.outer).A(1.75, OPEN.inner)
        .L(OPEN.join).L([6.5, 9.9]).d,
    ),
    path(
      new Pen()
        .M([10, 6.6]).L([10, 5.25]).A(1.75, [13.5, 5.25])
        .L([13.5, 10.3]).L([13.5, 6.25]).A(1.75, [17, 6.25])
        .L([17, 11.5]).L([17, 8.75]).A(1.75, [20.5, 8.75])
        .L([20.5, 14.5]).A(7, onArc(PALM, 7, 19.9)).d,
    ),
  ),
  line(3, 3, 21, 21),
];

const arrow = (tip: XY, s: number): Point[] => [
  [tip[0], tip[1], 1],
  [tip[0] + 15.5 * s, tip[1] + 6 * s, 1.5 * s],
  [tip[0] + 8.5 * s, tip[1] + 8.5 * s, 0.5],
  [tip[0] + 6 * s, tip[1] + 15.5 * s, 1.5 * s],
];
const cursor = (tip: XY = [4.5, 4.5], s = 1) => body(poly(arrow(tip, s), { closed: true }));

const along = (p: XY, q: XY, d: number): XY => {
  const l = dhypot(q[0] - p[0], q[1] - p[1]);
  return [p[0] + ((q[0] - p[0]) * d) / l, p[1] + ((q[1] - p[1]) * d) / l];
};

function dashedFrame(pts: XY[], arm: number, keep: (p: Point[]) => boolean): Prim[] {
  const out: Point[][] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const prev = pts[(i - 1 + n) % n];
    const next = pts[(i + 1) % n];
    out.push([along(p, prev, arm), [p[0], p[1], 2.5], along(p, next, arm)]);
    const l = dhypot(next[0] - p[0], next[1] - p[1]);
    if (l > 15) {
      const s = (l - arm) / 2;
      out.push([along(p, next, s), along(p, next, s + arm)]);
    }
  }
  return out.filter(keep).map((p) => poly(p));
}

const FRAME: XY[] = [[2.5, 3.5], [19, 3.5], [19, 16.5], [2.5, 16.5]];
const frame = () => [
  ...plate(rect(2.5, 3.5, 16.5, 13, 2.5)),
  ...edge(poly([[11, 16.5], [2.5, 16.5, 2.5], [2.5, 3.5, 2.5], [19, 3.5, 2.5], [19, 8.5]])),
];
const frameCursor = () => cursor([12.5, 10.5], 0.55);
// In front of the frame plate the cursor is a line, so the fill style cuts it out of the plate.
const frameCursorLine = () => poly(arrow([12.5, 10.5], 0.55), { closed: true });

// cursor-off: the cursor is mirrored to point up and right, so the slash crosses it
// across its axis instead of running along it. The outline is cut where the slash passes.
const SLASH_GAP = 3.7;
const OFF_ARROW = arrow([4.5, 4.5], 1).map(([x, y, r]): Point => [24 - x, y, r ?? 0]);
const onC = (a: Point, b: Point, c: number): Point => {
  const ca = a[0] - a[1];
  const t = (c - ca) / (b[0] - b[1] - ca);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
};
const cursorOff = (): Prim[] => {
  const [tip, wing, notch, tail] = OFF_ARROW;
  return [
    ...plate(poly(OFF_ARROW, { closed: true })),
    ...edge(
      poly([onC(tail, tip, SLASH_GAP), tip, onC(tip, wing, SLASH_GAP)]),
      poly([onC(tip, wing, -SLASH_GAP), wing, onC(wing, notch, -SLASH_GAP)]),
      poly([onC(notch, tail, -SLASH_GAP), tail, onC(tail, tip, -SLASH_GAP)]),
    ),
    line(3, 3, 21, 21),
  ];
};

const WAVE = -12 * RAD;
const waving: Tf = ([x, y]) => {
  const mx = 24 - x - 12;
  const my = y - 12.5;
  return [12 + mx * dcos(WAVE) - my * dsin(WAVE), 12.25 + mx * dsin(WAVE) + my * dcos(WAVE)];
};

export const pointers = defineIcons('pointers', {
  cursor: { tags: ['pointer', 'select', 'arrow'], draw: cursor() },
  'mouse-pointer': {
    tags: ['arrow', 'select', 'click'],
    draw: body(
      poly(
        [[5.5, 2.5, 1], [5.5, 18.5, 1], [9.5, 15, 0.5], [12, 20.75, 0.75], [15, 19.5, 0.75], [12.5, 13.75, 0.5], [18, 13.75, 1]],
        { closed: true },
      ),
    ),
  },
  'cursor-click': {
    tags: ['tap', 'press'],
    draw: [
      ...cursor([9, 9], 0.75),
      line(9, 2.5, 9, 5),
      line(2.5, 9, 5, 9),
      line(4.4, 4.4, 6.1, 6.1),
      line(14, 4, 12.5, 5.5),
      line(4, 14, 5.5, 12.5),
    ],
  },
  'cursor-off': { tags: ['disabled'], draw: cursorOff() },
  'cursor-text': {
    tags: ['ibeam', 'type', 'caret'],
    draw: [
      path('M8.5 3.5A3.5 3.5 0 0 1 12 7A3.5 3.5 0 0 1 15.5 3.5'),
      path('M8.5 20.5A3.5 3.5 0 0 0 12 17A3.5 3.5 0 0 0 15.5 20.5'),
      line(12, 7, 12, 17),
      line(9.5, 12, 14.5, 12),
    ],
  },
  'cursor-signal': {
    tags: ['broadcast', 'live'],
    draw: [
      ...cursor([10, 10], 0.7),
      path(`M${fx(onArc([10, 10], 3.75, 195))}A3.75 3.75 0 0 1 ${fx(onArc([10, 10], 3.75, 255))}`),
      path(`M${fx(onArc([10, 10], 7, 195))}A7 7 0 0 1 ${fx(onArc([10, 10], 7, 255))}`),
    ],
  },
  'cursor-window': {
    tags: ['browser', 'click'],
    draw: [...frame(), line(2.5, 7.5, 19, 7.5), frameCursorLine()],
  },
  'cursor-panel': {
    tags: ['sidebar', 'click'],
    draw: [...frame(), line(7.5, 3.5, 7.5, 16.5), frameCursorLine()],
  },
  'cursor-dashed-panel': {
    tags: ['selection', 'area'],
    draw: [...dashedFrame(FRAME, 3, (p) => !p.some((q) => q[0] > 11 && q[1] > 9.5)), ...frameCursor()],
  },
  'hand-open': { tags: ['palm', 'stop', 'pan'], draw: body(path(openHand())) },
  'hand-open-off': { tags: ['palm', 'disabled'], draw: handOff() },
  'hand-closed': { tags: ['grab', 'fist', 'drag'], draw: body(path(fist())) },
  'hand-pointer': { tags: ['finger', 'click', 'link'], draw: body(path(pointer(turns.up))) },
  'hand-pointer-down': { tags: ['finger'], draw: body(path(pointer(turns.down))) },
  'hand-pointer-left': { tags: ['finger'], draw: body(path(pointer(turns.left, true))) },
  'hand-pointer-right': { tags: ['finger'], draw: body(path(pointer(turns.right))) },
  hand: { tags: ['wave', 'hello', 'palm'], draw: body(path(openHand(new Pen(waving, true)))) },
});
