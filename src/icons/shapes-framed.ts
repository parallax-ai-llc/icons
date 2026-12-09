import { body, circle, defineIcons, dot, inCircle, inSquare, line, path, poly, radial, rect, shift, type Point, type Prim } from '../core.ts';

type Def = { tags?: string[]; draw: Prim[] };

const both = (name: string, glyph: Prim[], tags?: string[]): Record<string, Def> => ({
  [`circle-${name}`]: { tags, draw: inCircle(glyph) },
  [`square-${name}`]: { tags, draw: inSquare(glyph) },
});
const onlyCircle = (name: string, glyph: Prim[], tags?: string[]): Record<string, Def> => ({
  [`circle-${name}`]: { tags, draw: inCircle(glyph) },
});
const onlySquare = (name: string, glyph: Prim[], tags?: string[]): Record<string, Def> => ({
  [`square-${name}`]: { tags, draw: inSquare(glyph) },
});

const mx = (pts: Point[]): Point[] => pts.map((p) => [24 - p[0], p[1], ...p.slice(2)] as Point);
const my = (pts: Point[]): Point[] => pts.map((p) => [p[0], 24 - p[1], ...p.slice(2)] as Point);
const seg = (pts: Point[]) => line(pts[0][0], pts[0][1], pts[1][0], pts[1][1]);

const arrowRight: Point[][] = [[[4.5, 12], [19.5, 12]], [[13.5, 6], [19.5, 12], [13.5, 18]]];
const arrowUp: Point[][] = [[[12, 19.5], [12, 4.5]], [[6, 10.5], [12, 4.5], [18, 10.5]]];
const arrowUpRight: Point[][] = [[[6.5, 17.5], [17, 7]], [[8, 6.5], [17.5, 6.5], [17.5, 16]]];
const arrow = (a: Point[][]) => [seg(a[0]), poly(a[1])];
const flip = (a: Point[][], f: (p: Point[]) => Point[]) => a.map(f);

const chevronDown: Point[] = [[6, 9], [12, 15], [18, 9]];
const chevronsDown: Point[][] = [[[6.5, 5.5], [12, 11], [17.5, 5.5]], [[6.5, 13], [12, 18.5], [17.5, 13]]];
const turnXY = (pts: Point[]): Point[] => pts.map((p) => [p[1], p[0], ...p.slice(2)] as Point);

const caretDown: Point[] = [[4.5, 8], [19.5, 8], [12, 17.5]];
const caret = (pts: Point[]) => [poly(pts, { closed: true, r: 1.5 })];

const bars = (xs: number[], from: number[], to: number[]) => xs.map((x, i) => line(x, from[i], x, to[i]));
const hbars = (ys: number[], from: number[], to: number[]) => ys.map((y, i) => line(from[i], y, to[i], y));
const BX = [7, 12, 17];

const alignBars = (rot: (x: number, y: number) => [number, number]) =>
  [
    [3.5, 4, 9.5, 18],
    [14.5, 9.5, 20.5, 18],
  ].map(([x1, y1, x2, y2]) => {
    const [ax, ay] = rot(x1, y1);
    const [bx, by] = rot(x2, y2);
    return rect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay), 1.5);
  });

const asterisk = (cx: number, cy: number, r: number) => [
  line(cx, cy - r, cx, cy + r),
  line(cx - r * 0.866, cy - r / 2, cx + r * 0.866, cy + r / 2),
  line(cx + r * 0.866, cy - r / 2, cx - r * 0.866, cy + r / 2),
];

const playTri: Point[] = [[7.5, 4.5], [19.5, 12], [7.5, 19.5]];
const speaker: Point[] = [[3, 9.5, 1], [7, 9.5, 0], [12, 5, 1], [12, 19, 1], [7, 14.5, 0], [3, 14.5, 1]];
const trendUp = [
  poly([[2.5, 17.5], [9, 11], [13, 15], [21.5, 6.5]], { r: 1 }),
  poly([[15.5, 6.5], [21.5, 6.5], [21.5, 12.5]]),
];
const trendDown = [
  poly([[2.5, 6.5], [9, 13], [13, 9], [21.5, 17.5]], { r: 1 }),
  poly([[15.5, 17.5], [21.5, 17.5], [21.5, 11.5]]),
];

export const shapesFramed = defineIcons('shapes', {
  ...both('activity', [poly([[2.5, 12], [6.5, 12], [9, 5], [15, 19], [17.5, 12], [21.5, 12]], { r: 0.75 })], ['pulse']),
  ...both('alert', [line(12, 5, 12, 12.5), dot(12, 18.5)], ['warning', 'error']),
  ...both('align-offset-bottom', alignBars((x, y) => [x, y])),
  ...both('align-offset-top', alignBars((x, y) => [x, 24 - y])),
  ...both('align-offset-left', alignBars((x, y) => [24 - y, x])),
  ...both('align-offset-right', alignBars((x, y) => [y, x])),
  ...both('arrow-down', arrow(flip(arrowUp, my))),
  ...both('arrow-down-left', arrow(flip(arrowUpRight, (p) => mx(my(p))))),
  ...both('arrow-down-right', arrow(flip(arrowUpRight, my))),
  ...both('arrow-left', arrow(flip(arrowRight, mx)), ['back']),
  ...both('arrow-right', arrow(arrowRight), ['next']),
  ...both('arrow-u-turn-left', [poly([[9, 4], [4, 9], [9, 14]]), path('M4 9H14.5A5.5 5.5 0 0 1 14.5 20H9')], ['undo']),
  ...both('arrow-u-turn-right', [poly([[15, 4], [20, 9], [15, 14]]), path('M20 9H9.5A5.5 5.5 0 0 0 9.5 20H15')], ['redo']),
  ...both('arrow-up', arrow(arrowUp)),
  ...both('arrow-up-left', arrow(flip(arrowUpRight, mx))),
  ...both('arrow-up-right', arrow(arrowUpRight)),
  ...both('asterisk', asterisk(12, 12, 7.5), ['required']),
  ...both('bar-chart', bars(BX, [19, 19, 19], [13, 9, 5]), ['stats', 'graph']),
  ...both('bar-chart-2', bars(BX, [19, 19, 19], [11, 5, 15]), ['stats', 'graph']),
  ...both('bar-chart-2-down', bars(BX, [5, 5, 5], [13, 19, 9]), ['stats', 'graph']),
  ...both('bar-chart-2-horizontal-end', hbars(BX, [19, 19, 19], [11, 5, 15]), ['stats', 'graph']),
  ...both('bar-chart-2-horizontal-start', hbars(BX, [5, 5, 5], [13, 19, 9]), ['stats', 'graph']),
  ...both('bar-chart-down', bars(BX, [5, 5, 5], [19, 15, 11]), ['stats', 'graph']),
  ...both('bar-chart-horizontal-end', hbars(BX, [19, 19, 19], [13, 9, 5]), ['stats', 'graph']),
  ...both('bar-chart-horizontal-start', hbars(BX, [5, 5, 5], [11, 15, 19]), ['stats', 'graph']),
  ...both('bookmark', [poly([[5.5, 21], [5.5, 3, 2.5], [18.5, 3, 2.5], [18.5, 21], [12, 16.5, 0.75]], { closed: true })], ['save']),
  ...both('braces', [
    poly([[9.5, 4], [8, 4, 1.5], [8, 10.25, 1.5], [5.5, 12], [8, 13.75, 1.5], [8, 20, 1.5], [9.5, 20]]),
    poly(mx([[9.5, 4], [8, 4, 1.5], [8, 10.25, 1.5], [5.5, 12], [8, 13.75, 1.5], [8, 20, 1.5], [9.5, 20]])),
  ], ['json', 'code']),
  ...both('caret-down', caret(caretDown), ['triangle']),
  ...both('caret-left', caret(mx(turnXY(caretDown))), ['triangle']),
  ...both('caret-right', caret(turnXY(caretDown)), ['triangle']),
  ...both('caret-up', caret(my(caretDown)), ['triangle']),
  ...both('check', [poly([[5.5, 12.5], [10, 17], [18.5, 7.5]])], ['done', 'success']),
  ...both('chevron-down', [poly(chevronDown)]),
  ...both('chevron-left', [poly(mx(turnXY(chevronDown)))], ['back']),
  ...both('chevron-right', [poly(turnXY(chevronDown))], ['next']),
  ...both('chevron-up', [poly(my(chevronDown))]),
  ...both('chevrons-down', chevronsDown.map((c) => poly(c))),
  ...both('chevrons-left', chevronsDown.map((c) => poly(mx(turnXY(c))))),
  ...both('chevrons-right', chevronsDown.map((c) => poly(turnXY(c)))),
  ...both('chevrons-up', chevronsDown.map((c) => poly(my(c)))),
  ...onlySquare('code', [poly([[9, 6.5], [3.5, 12], [9, 17.5]]), poly([[15, 6.5], [20.5, 12], [15, 17.5]])]),
  ...both('cursor', [poly([[6, 4], [18.5, 10.5], [12.5, 12.5], [10, 19]], { closed: true, r: 1 })], ['pointer', 'click']),
  ...both('diamond', [poly([[12, 3.5], [20.5, 12], [12, 20.5], [3.5, 12]], { closed: true, r: 1.5 })]),
  ...both('diff', [line(12, 4, 12, 12), line(8, 8, 16, 8), line(8, 18, 16, 18)], ['compare']),
  ...both('divide', [line(5.5, 12, 18.5, 12), dot(12, 6.5), dot(12, 17.5)], ['math']),
  ...onlyCircle('dollar-sign', [
    path('M16 8C15.4 6.8 14 6 12 6C9.8 6 8.5 7.2 8.5 9S10 11.4 12 12S15.5 13.2 15.5 15S14.2 18 12 18C10 18 8.6 17.2 8 16'),
    line(12, 3, 12, 21),
  ], ['money', 'usd', 'currency']),
  ...both('dot', [circle(12, 12, 1.75)]),
  ...onlySquare('eighth-note', [circle(9, 17, 3), line(12, 17, 12, 4), path('M12 4C12.5 7 17 7.5 17 11')], ['music']),
  ...both('equal', [line(5.5, 9.5, 18.5, 9.5), line(5.5, 14.5, 18.5, 14.5)], ['math']),
  ...onlyCircle('euro', [path('M17.5 6.5A7 7 0 1 0 17.5 17.5'), line(4.5, 9.5, 12.5, 9.5), line(4.5, 14.5, 12.5, 14.5)], ['money', 'currency']),
  ...both('heart', [path('M12 20.5C12 20.5 3 15.25 3 9A4.75 4.75 0 0 1 12 6.6A4.75 4.75 0 0 1 21 9C21 15.25 12 20.5 12 20.5Z')], ['like', 'favorite']),
  ...onlyCircle('indian-rupee', [line(6.5, 4.5, 17.5, 4.5), line(6.5, 9.5, 17.5, 9.5), path('M10.5 4.5A5 5 0 0 1 10.5 14.5H7L15 20.5')], ['money', 'currency', 'inr']),
  ...onlyCircle('japanese-yen', [poly([[6.5, 4], [12, 11], [17.5, 4]]), line(12, 11, 12, 20.5), line(7.5, 12.5, 16.5, 12.5), line(7.5, 17, 16.5, 17)], ['money', 'currency', 'jpy']),
  ...onlySquare('list', [line(9, 6, 20.5, 6), line(9, 12, 20.5, 12), line(9, 18, 20.5, 18), dot(4.25, 6), dot(4.25, 12), dot(4.25, 18)]),
  ...onlySquare('list-check', [line(4, 4.5, 20, 4.5), line(4, 10.5, 20, 10.5), poly([[4, 17.5], [7, 20.5], [12.5, 14.5]]), line(15.5, 17.5, 20, 17.5)], ['todo', 'task']),
  ...both('list-filter', [line(4, 6.5, 20, 6.5), line(7, 12, 17, 12), line(10, 17.5, 14, 17.5)], ['sort']),
  ...onlySquare('list-plus', [line(3.5, 5, 20.5, 5), line(3.5, 11, 10, 11), line(3.5, 17, 10, 17), line(17, 10.5, 17, 19.5), line(12.5, 15, 21.5, 15)], ['add']),
  ...both('menu', [line(5, 6.5, 19, 6.5), line(5, 12, 19, 12), line(5, 17.5, 19, 17.5)], ['hamburger']),
  ...both('minus', [line(5.5, 12, 18.5, 12)], ['subtract', 'remove']),
  ...both('moon', [path('M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5A6.75 6.75 0 0 0 20.5 14.5Z')], ['dark', 'theme']),
  ...both('more-horizontal', [dot(6, 12), dot(12, 12), dot(18, 12)], ['ellipsis', 'options']),
  ...both('more-vertical', [dot(12, 6), dot(12, 12), dot(12, 18)], ['ellipsis', 'options']),
  ...both('navigation', [poly([[12, 3.5], [19, 20], [12, 16], [5, 20]], { closed: true, r: 1 })], ['location', 'direction']),
  ...both('pause', [line(9, 6.5, 9, 17.5), line(15, 6.5, 15, 17.5)]),
  ...both('percent', [line(18, 6, 6, 18), circle(7.5, 7.5, 2.5), circle(16.5, 16.5, 2.5)], ['discount']),
  ...both('play', [poly(playTri, { closed: true, r: 2 })], ['start']),
  ...both('play-off', [
    poly([[8.5, 12.9], [8.5, 19.5], [12.56, 16.96]], { r: 2 }),
    poly([[17.98, 13.58], [20.5, 12], [9.57, 5.17]], { r: 2 }),
    line(4.5, 4.5, 19.5, 19.5),
  ], ['disabled']),
  ...both('plus', [line(12, 5.5, 12, 18.5), line(5.5, 12, 18.5, 12)], ['add', 'new']),
  ...onlyCircle('pound-sterling', [path('M16.5 6.5A4.5 4.5 0 0 0 9 9.5V15.5C9 17.5 8.25 19 6.5 20H17.5'), line(6.5, 13, 14, 13)], ['money', 'currency', 'gbp']),
  ...both('question', [path('M8.5 8.5A3.75 3.75 0 0 1 15.75 9.75C15.75 12.5 12 13 12 15.25'), dot(12, 19.5)], ['help']),
  ...both('radical', [poly([[3.5, 13], [6.5, 13], [10, 19.5], [14, 4.5], [20.5, 4.5]], { r: 0.5 })], ['square root', 'math']),
  ...both('record', [circle(12, 12, 5.5)], ['rec']),
  ...both('search', [circle(10.5, 10.5, 7), line(15.75, 15.75, 20.5, 20.5)], ['find']),
  ...both('slash', [line(17.5, 5, 6.5, 19)]),
  ...both('star', [poly(radial(12, 12.6, [10.25, 5.1], 5), { closed: true, r: 1 })], ['favorite']),
  ...both('stop', [rect(6.5, 6.5, 11, 11, 1.5)]),
  ...onlyCircle('swiss-franc', [poly([[17, 4.5], [9, 4.5], [9, 19.5]]), line(9, 11, 15.5, 11), line(6, 16, 13, 16)], ['money', 'currency', 'chf']),
  'square-terminal': {
    tags: ['console'],
    draw: [...body(rect(3, 3, 18, 18, 3)), poly([[7.5, 9], [10.5, 12], [7.5, 15]]), line(12.5, 15, 16.5, 15)],
  },
  ...onlySquare('terminal-asterisk', [poly([[2.5, 7], [7.5, 12], [2.5, 17]]), ...asterisk(16, 12, 5)], ['console', 'password']),
  ...both('trending-down', trendDown, ['decrease', 'loss']),
  ...both('trending-up', trendUp, ['increase', 'growth']),
  'circle-user': {
    tags: ['account', 'profile', 'avatar'],
    draw: [...body(circle(12, 12, 9.5)), circle(12, 9.75, 3.25), path('M6.5 19.2A7 7 0 0 1 17.5 19.2')],
  },
  ...onlyCircle('volume-low', shift([poly(speaker, { closed: true }), path('M15.5 9A4 4 0 0 1 15.5 15')], 2.25, 0), ['sound', 'audio']),
  ...both('x', [line(7, 7, 17, 17), line(17, 7, 7, 17)], ['close', 'cancel']),
  ...both('zap', [poly([[13, 2.5], [4, 13.5], [12, 13.5], [11, 21.5], [20, 10.5], [12, 10.5]], { closed: true, r: 1 })], ['flash', 'fast']),
});
