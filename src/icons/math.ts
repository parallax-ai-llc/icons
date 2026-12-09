import { body, circle, defineIcons, dot, inCircle, inSquare, line, path, poly, type Prim } from '../core.ts';

const braceL = (x: number): Prim =>
  poly([[x + 3.5, 4], [x + 1.5, 4, 1.5], [x + 1.5, 10.5, 1.25], [x - 1, 12], [x + 1.5, 13.5, 1.25], [x + 1.5, 20, 1.5], [x + 3.5, 20]]);
const braceR = (x: number): Prim =>
  poly([[x - 3.5, 4], [x - 1.5, 4, 1.5], [x - 1.5, 10.5, 1.25], [x + 1, 12], [x - 1.5, 13.5, 1.25], [x - 1.5, 20, 1.5], [x - 3.5, 20]]);
const bracketL = (x: number): Prim => poly([[x + 4, 4], [x, 4, 1], [x, 20, 1], [x + 4, 20]]);
const bracketR = (x: number): Prim => poly([[x - 4, 4], [x, 4, 1], [x, 20, 1], [x - 4, 20]]);
const parenL = (x: number): Prim => path(`M${x} 3.5A13 13 0 0 0 ${x} 20.5`);
const parenR = (x: number): Prim => path(`M${x} 3.5A13 13 0 0 1 ${x} 20.5`);
const ellipsis: Prim[] = [dot(8.5, 12), dot(12, 12), dot(15.5, 12)];

const wave = (y: number): Prim => path(`M5 ${y + 1.25}C6.5 ${y - 1.75} 9 ${y - 2} 12 ${y}S17.5 ${y + 2} 19 ${y - 1.25}`);

const fn: Prim[] = [path('M17 4h-2a3 3 0 0 0-3 3v10a3 3 0 0 1-3 3H7', { sharp: 'M17 4H12V20H7' }), line(8.5, 10, 15.5, 10)];
const pi: Prim[] = [line(4.5, 6.5, 19.5, 6.5), path('M9.5 6.5v8c0 2.2-.7 4-2 5.5'), path('M15 6.5v11a2.5 2.5 0 0 0 2.5 2.5h1.5', { sharp: 'M15 6.5V20h4' })];
const sigma: Prim[] = [poly([[18, 6.5], [18, 4, 1], [6, 4], [12.5, 12], [6, 20], [18, 20, 1], [18, 17.5]])];
const tally = (n: number): Prim[] => Array.from({ length: n }, (_, i) => line(12 + (i - (n - 1) / 2) * 4.5, 4, 12 + (i - (n - 1) / 2) * 4.5, 20));

export const math = defineIcons('math', {
  angle: { tags: ['degree', 'geometry'], draw: [poly([[20, 5], [4, 20], [21, 20]]), path('M9.1 15.2A7 7 0 0 1 11 20')] },
  asterisk: { tags: ['star', 'multiply', 'required'], draw: [line(12, 4, 12, 20), line(5.07, 8, 18.93, 16), line(5.07, 16, 18.93, 8)] },
  'brace-left': { tags: ['curly', 'code'], draw: [braceL(10)] },
  'brace-right': { tags: ['curly', 'code'], draw: [braceR(14)] },
  braces: { tags: ['curly', 'code', 'json'], draw: [braceL(4), braceR(20)] },
  'braces-ellipsis': { tags: ['curly', 'code', 'object'], draw: [braceL(4), braceR(20), ...ellipsis] },
  'bracket-left': { tags: ['square', 'code'], draw: [bracketL(10)] },
  'bracket-right': { tags: ['square', 'code'], draw: [bracketR(14)] },
  brackets: { tags: ['square', 'code', 'array'], draw: [bracketL(4), bracketR(20)] },
  'brackets-ellipsis': { tags: ['square', 'code', 'array'], draw: [bracketL(4), bracketR(20), ...ellipsis] },
  divide: { tags: ['division', 'calculate'], draw: [line(5, 12, 19, 12), dot(12, 6.5), dot(12, 17.5)] },
  equal: { tags: ['equals', 'calculate'], draw: [line(5, 9, 19, 9), line(5, 15, 19, 15)] },
  'equal-approximately': { tags: ['about', 'almost'], draw: [wave(9), wave(15)] },
  'equal-approximately-not': { tags: ['about', 'different'], draw: [wave(9), wave(15), line(16.5, 4.5, 7.5, 19.5)] },
  'equal-not': { tags: ['different', 'unequal'], draw: [line(5, 9, 19, 9), line(5, 15, 19, 15), line(16.5, 4.5, 7.5, 19.5)] },
  'circle-function': { tags: ['formula', 'math'], draw: inCircle(fn) },
  function: { tags: ['formula', 'math'], draw: fn },
  'square-function': { tags: ['formula', 'math'], draw: inSquare(fn) },
  'greater-than': { tags: ['compare', 'more'], draw: [poly([[6, 5], [18, 12], [6, 19]])] },
  'greater-than-equal': { tags: ['compare', 'more'], draw: [poly([[6, 4], [18, 9.5], [6, 15]]), line(6, 20, 18, 20)] },
  hash: { tags: ['number', 'hashtag', 'pound'], draw: [line(10, 3.5, 8, 20.5), line(16, 3.5, 14, 20.5), line(4, 9, 20, 9), line(4, 15, 20, 15)] },
  infinity: {
    tags: ['loop', 'forever', 'unlimited'],
    draw: [path('M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.3 5.5-4s3.6-4 5.5-4a4 4 0 0 1 0 8c-1.9 0-3.5-1.3-5.5-4z')],
  },
  lambda: { tags: ['greek', 'function'], draw: [poly([[6, 4], [8, 4, 1.5], [18, 20]]), line(12.4, 11, 6, 20)] },
  'less-than': { tags: ['compare', 'fewer'], draw: [poly([[18, 5], [6, 12], [18, 19]])] },
  'less-than-equal': { tags: ['compare', 'fewer'], draw: [poly([[18, 4], [6, 9.5], [18, 15]]), line(6, 20, 18, 20)] },
  'math-symbols': {
    tags: ['calculate', 'operators'],
    draw: [
      line(7, 4, 7, 10), line(4, 7, 10, 7),
      line(14, 7, 20, 7),
      line(4.75, 14.75, 9.25, 19.25), line(9.25, 14.75, 4.75, 19.25),
      line(14, 15, 20, 15), line(14, 19, 20, 19),
    ],
  },
  minus: { draw: [line(5, 12, 19, 12)] },
  'minus-forward-slash-plus': { tags: ['plus minus', 'sign'], draw: [line(3.5, 7, 9.5, 7), line(18, 4.5, 6, 19.5), line(17, 14, 17, 20), line(14, 17, 20, 17)] },
  omega: { tags: ['greek', 'ohm'], draw: [path('M4 20h4v-2.5a7 7 0 1 1 8 0V20h4')] },
  parentheses: { tags: ['round brackets', 'code'], draw: [parenL(7), parenR(17)] },
  'parentheses-ellipsis': { tags: ['round brackets', 'arguments'], draw: [parenL(7), parenR(17), ...ellipsis] },
  'parentheses-x': { tags: ['round brackets', 'variable'], draw: [parenL(7), parenR(17), line(9.5, 9.5, 14.5, 14.5), line(14.5, 9.5, 9.5, 14.5)] },
  'parenthesis-left': { tags: ['round bracket'], draw: [parenL(13.6)] },
  'parenthesis-right': { tags: ['round bracket'], draw: [parenR(10.4)] },
  phi: { tags: ['greek', 'golden ratio'], draw: [...body(circle(12, 12, 5.5)), line(12, 3, 12, 21)] },
  'circle-pi': { tags: ['greek', 'constant'], draw: inCircle(pi) },
  pi: { tags: ['greek', 'constant'], draw: pi },
  'square-pi': { tags: ['greek', 'constant'], draw: inSquare(pi) },
  plus: { tags: ['add', 'new'], draw: [line(12, 5, 12, 19), line(5, 12, 19, 12)] },
  'plus-forward-slash-minus': { tags: ['plus minus', 'sign'], draw: [line(7, 4, 7, 10), line(4, 7, 10, 7), line(18, 4.5, 6, 19.5), line(14.5, 17, 20.5, 17)] },
  radical: { tags: ['square root', 'sqrt'], draw: [poly([[3, 13], [6, 13], [9.5, 20], [14.5, 4, 0.5], [21, 4]])] },
  radicand: { tags: ['square root', 'sqrt'], draw: [poly([[3, 13], [6, 13], [9.5, 20], [14.5, 4, 0.5], [21, 4]]), line(15, 9.5, 20, 16), line(20, 9.5, 15, 16)] },
  radius: { tags: ['circle', 'geometry'], draw: [...body(circle(12, 12, 9)), dot(12, 12), line(12.5, 11.5, 18.36, 5.64)] },
  'circle-sigma': { tags: ['sum', 'total'], draw: inCircle(sigma) },
  sigma: { tags: ['sum', 'total'], draw: sigma },
  'square-sigma': { tags: ['sum', 'total'], draw: inSquare(sigma) },
  'tally-1': { tags: ['count', 'one'], draw: tally(1) },
  'tally-2': { tags: ['count', 'two'], draw: tally(2) },
  'tally-3': { tags: ['count', 'three'], draw: tally(3) },
  'tally-4': { tags: ['count', 'four'], draw: tally(4) },
  'tally-5': { tags: ['count', 'five'], draw: [...tally(4), line(3, 18, 21, 6)] },
  variable: {
    tags: ['x', 'unknown', 'algebra'],
    draw: [path('M4.5 7.5c1.8-.8 3.4-.3 4.3 1.3l5.4 9.5c.9 1.6 2.5 2.1 4.3 1.3'), line(17.5, 7, 7, 19.5)],
  },
  'x-line-top': { tags: ['mean', 'average', 'x bar'], draw: [line(6, 4, 18, 4), line(7, 9, 17, 20), line(17, 9, 7, 20)] },
});
