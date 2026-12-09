import { body, defineIcons, dot, edge, line, path, plate, poly, type Point, type Prim } from '../core.ts';

const GAP = 4.25;
const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function cutOff(pts: Point[], closed = false, gap = GAP): Prim[] {
  const P = closed ? [...pts, pts[0]] : pts;
  const f = (p: Point) => p[0] - p[1];
  const pieces: Point[][] = [];
  let cur: Point[] = [];
  let startKept = false;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i];
    const b = P[i + 1];
    const ts = [0, 1];
    for (const g of [gap, -gap]) if ((f(a) - g) * (f(b) - g) < 0) ts.push((g - f(a)) / (f(b) - f(a)));
    ts.sort((m, n) => m - n);
    for (let k = 0; k < ts.length - 1; k++) {
      const t0 = ts[k];
      const t1 = ts[k + 1];
      if (Math.abs(f(lerp(a, b, (t0 + t1) / 2))) < gap) {
        if (cur.length > 1) pieces.push(cur);
        cur = [];
        continue;
      }
      if (!cur.length) {
        cur.push(t0 === 0 ? a : lerp(a, b, t0));
        if (i === 0 && t0 === 0) startKept = true;
      }
      cur.push(t1 === 1 ? b : lerp(a, b, t1));
    }
  }
  if (cur.length > 1) pieces.push(cur);
  if (closed && startKept && pieces.length > 1 && pieces[pieces.length - 1].at(-1) === P[P.length - 1]) {
    const last = pieces.pop() as Point[];
    pieces[0] = [...last.slice(0, -1), ...pieces[0]];
  }
  return pieces.map((p) => poly(p));
}
const slash = (): Prim => line(3, 3, 21, 21);

const pinShape: Point[] = [[10, 3.5], [10, 9.5], [6.5, 13], [6.5, 15.5], [17.5, 15.5], [17.5, 13], [14, 9.5], [14, 3.5]];

/**
 * The pin of `pin-off`, leaned 45 degrees so its axis crosses the slash at a
 * right angle: the slash parts the head from the base instead of running along
 * the pin. The pin turns about the point (12, PIN_CUT) of its axis, which lands
 * on the slash, at the middle of the grid.
 */
const PIN_CUT = 8.5;
const PIN_GAP = 3.75;
const leanPin = (pts: Point[]): Point[] =>
  pts.map((p) => {
    const u = p[0] - 12;
    const v = p[1] - PIN_CUT;
    const x = 12 + (u - v) * Math.SQRT1_2;
    const y = 12 + (u + v) * Math.SQRT1_2;
    const q: Point = [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000];
    return p[2] === undefined ? q : [q[0], q[1], p[2]];
  });
const pinLean = leanPin(pinShape);

const noteShape: Point[] = [[3.5, 3.5, 3], [20.5, 3.5, 3], [20.5, 15.5, 0], [15.5, 20.5, 0], [3.5, 20.5, 3]];
const noteFold: Point[] = [[15.5, 20.5], [15.5, 15.5, 1.5], [20.5, 15.5]];
const note = (): Prim[] => [...body(poly(noteShape, { closed: true })), poly(noteFold)];

const NX = 11;
const NY = 11;

export const stationery = defineIcons('stationery', {
  eraser: {
    draw: [
      ...body(poly([[8, 20.5, 0.5], [3.5, 16, 2], [13.5, 6, 2], [20, 12.5, 2], [12, 20.5, 0.5]], { closed: true })),
      line(12, 20.5, 20.5, 20.5),
      line(8.75, 11, 15.25, 17.5),
    ],
  },
  highlighter: {
    tags: ['marker'],
    draw: [
      ...body(poly([[15, 3, 1.5], [21, 9, 1.5], [13.5, 16.5, 0.5], [7.5, 10.5, 0.5]], { closed: true })),
      poly([[9, 12], [4, 17], [7, 20], [12, 15]], { closed: true, r: 0.5 }),
      line(11.5, 21, 20.5, 21),
    ],
  },
  notebook: {
    tags: ['journal', 'notes'],
    draw: [
      ...body(poly([[5.5, 2.5, 2.5], [20, 2.5, 2.5], [20, 21.5, 2.5], [5.5, 21.5, 2.5]], { closed: true })),
      line(3, 7, 8, 7),
      line(3, 12, 8, 12),
      line(3, 17, 8, 17),
      line(11, 2.5, 11, 21.5),
    ],
  },
  'notebook-pen': {
    tags: ['journal', 'write'],
    draw: [
      poly([[12, 2.5], [5.5, 2.5, 2.5], [5.5, 21.5, 2.5], [17, 21.5, 2.5], [17, 16]]),
      line(3, 7, 8, 7),
      line(3, 12, 7, 12),
      line(3, 17, 6.5, 17),
      ...body(poly([[17.5, 3, 1.2], [21, 6.5, 1.2], [12.5, 15, 0.5], [8.5, 15.5, 0.5], [9, 11.5, 0.5]], { closed: true })),
    ],
  },
  pin: {
    draw: [
      ...body(poly([[10, 3.5], [10, 9.5], [6.5, 13], [6.5, 15.5], [17.5, 15.5], [17.5, 13], [14, 9.5], [14, 3.5]], { closed: true, r: 0.75 })),
      line(8.5, 3.5, 15.5, 3.5),
      line(12, 15.5, 12, 21),
    ],
  },
  'pin-off': {
    draw: [
      ...plate(poly(pinLean, { closed: true, r: 0.75 })),
      ...edge(...cutOff(pinLean, true, PIN_GAP)),
      ...cutOff(leanPin([[8.5, 3.5], [15.5, 3.5]]), false, PIN_GAP),
      ...cutOff(leanPin([[12, 15.5], [12, 21]]), false, PIN_GAP),
      slash(),
    ],
  },
  stamp: {
    tags: ['approve', 'seal'],
    draw: [
      ...body(poly([[3.5, 13.5, 1.75], [20.5, 13.5, 1.75], [20.5, 18, 1.75], [3.5, 18, 1.75]], { closed: true })),
      path('M9.75 13.5V11C9.75 9.5 8.5 8.75 8.5 6.5A3.5 3.5 0 0 1 15.5 6.5C15.5 8.75 14.25 9.5 14.25 11V13.5'),
      line(5, 21, 19, 21),
    ],
  },
  sticker: {
    tags: ['emoji', 'label'],
    draw: [
      ...body(path('M21 12A9 9 0 1 0 12 21L21 12Z')),
      path('M12 21V16.5A4.5 4.5 0 0 1 16.5 12H21', { sharp: 'M12 21V12H21' }),
      dot(8.5, 9.5),
      dot(13, 8.5),
      path('M7 13.5C7.75 15 9 15.75 10.5 15.75'),
    ],
  },
  'sticky-note': { tags: ['memo', 'post-it'], draw: note() },
  'sticky-note-check': { tags: ['memo'], draw: [...note(), poly([[NX - 3, NY + 0.25], [NX - 1, NY + 2.25], [NX + 3, NY - 2.25]])] },
  'sticky-note-minus': { tags: ['memo'], draw: [...note(), line(NX - 3, NY, NX + 3, NY)] },
  'sticky-note-off': {
    tags: ['memo'],
    draw: [...plate(poly(noteShape, { closed: true })), ...edge(...cutOff(noteShape, true)), ...cutOff(noteFold), slash()],
  },
  'sticky-note-plus': { tags: ['memo'], draw: [...note(), line(NX, NY - 3, NX, NY + 3), line(NX - 3, NY, NX + 3, NY)] },
  'sticky-note-x': { tags: ['memo'], draw: [...note(), line(NX - 2.5, NY - 2.5, NX + 2.5, NY + 2.5), line(NX + 2.5, NY - 2.5, NX - 2.5, NY + 2.5)] },
  'sticky-notes': {
    tags: ['memo', 'post-it'],
    draw: [
      ...body(poly([[7.5, 7.5, 2.5], [21, 7.5, 2.5], [21, 16.5, 0], [16.5, 21, 0], [7.5, 21, 2.5]], { closed: true })),
      poly([[16.5, 21], [16.5, 16.5, 1.25], [21, 16.5]]),
      poly([[3, 17], [3, 3, 2.5], [17, 3]]),
    ],
  },
  tape: {
    tags: ['adhesive'],
    draw: [
      ...body(path('M10 3.5A7.5 7.5 0 1 0 10 18.5A7.5 7.5 0 1 0 10 3.5Z')),
      path('M10 8A3 3 0 1 0 10 14A3 3 0 1 0 10 8Z'),
      poly([[10, 18.5], [21.5, 18.5], [20.5, 16.75], [21.5, 15], [16.34, 15]]),
    ],
  },
  'notebook-text': {
    tags: ['journal', 'notes', 'lines'],
    draw: [
      ...body(poly([[5.5, 2.5, 2.5], [20, 2.5, 2.5], [20, 21.5, 2.5], [5.5, 21.5, 2.5]], { closed: true })),
      line(3, 7, 8, 7),
      line(3, 12, 8, 12),
      line(3, 17, 8, 17),
      line(11, 8, 16.5, 8),
      line(11, 12, 16.5, 12),
      line(11, 16, 14.5, 16),
    ],
  },
});
