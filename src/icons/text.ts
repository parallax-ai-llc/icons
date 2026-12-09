import { body, circle, defineIcons, detail, dot, inSquare, line, path, place, poly, rect, type Prim } from '../core.ts';

type Dir = 'up' | 'down' | 'left' | 'right';

const head = (x: number, y: number, dir: Dir, s = 3): Prim => {
  if (dir === 'down') return poly([[x - s, y - s], [x, y], [x + s, y - s]]);
  if (dir === 'up') return poly([[x - s, y + s], [x, y], [x + s, y + s]]);
  if (dir === 'left') return poly([[x + s, y - s], [x, y], [x + s, y + s]]);
  return poly([[x - s, y - s], [x, y], [x - s, y + s]]);
};

const vArrow = (x: number, y1: number, y2: number): Prim[] => [line(x, y1, x, y2), head(x, y2, y2 > y1 ? 'down' : 'up')];
const hArrow = (y: number, x1: number, x2: number): Prim[] => [line(x1, y, x2, y), head(x2, y, x2 > x1 ? 'right' : 'left')];
const hDouble = (y: number, x1: number, x2: number, s = 3): Prim[] => [line(x1, y, x2, y), head(x1, y, 'left', s), head(x2, y, 'right', s)];
const vDouble = (x: number, y1: number, y2: number): Prim[] => [line(x, y1, x, y2), head(x, y1, 'up'), head(x, y2, 'down')];

const letterA = (x0: number, y0: number, x1: number, y1: number): Prim[] => {
  const xc = (x0 + x1) / 2;
  const f = 0.64;
  const y = y0 + (y1 - y0) * f;
  return [
    poly([[x0, y1], [xc, y0, 0.75], [x1, y1]]),
    line(xc + (x0 - xc) * f, y, xc + (x1 - xc) * f, y),
  ];
};
const letterLowA = (cx: number, cy: number, r: number): Prim[] => [circle(cx, cy, r), line(cx + r, cy - r, cx + r, cy + r)];
const letterLowB = (x: number, top: number, cy: number, r: number): Prim[] => [line(x, top, x, cy + r), circle(x + r, cy, r)];
const letterB = (x: number, y: number, h: number, w: number): Prim[] => {
  const r1 = h / 4;
  return [
    ...body(path(`M${x} ${y}h${w - r1 - 0.5}a${r1} ${r1} 0 0 1 0 ${2 * r1}h0.5a${r1} ${r1} 0 0 1 0 ${2 * r1}H${x}z`)),
    line(x, y + 2 * r1, x + w - r1 - 0.5, y + 2 * r1),
  ];
};

const T: Prim[] = [poly([[4.5, 7], [4.5, 4], [19.5, 4], [19.5, 7]]), line(12, 4, 12, 20), line(9, 20, 15, 20)];

const ibeam = (x: number, y1: number, y2: number, w = 2.5): Prim[] => [
  path(`M${x - w} ${y1}a${w} ${w} 0 0 1 ${w} ${w}`),
  path(`M${x + w} ${y1}a${w} ${w} 0 0 0 ${-w} ${w}`),
  line(x, y1 + w, x, y2 - w),
  path(`M${x - w} ${y2}a${w} ${w} 0 0 0 ${w} ${-w}`),
  path(`M${x + w} ${y2}a${w} ${w} 0 0 1 ${-w} ${-w}`),
];

const digits: Record<number, Prim[]> = {
  1: [poly([[1, 2.5], [4, 0, 0.5], [4, 10]])],
  2: [path('M0 3a3 3 0 0 1 6 0c0 2.2-1.8 3.6-6 7h6')],
  3: [path('M0.5 0H6L2.8 4A3 3 0 1 1 0 8.8')],
  4: [poly([[4.5, 10], [4.5, 0], [0, 7], [6, 7]])],
  5: [path('M6 0H1.2L0.6 4.4A3 3 0 1 1 0 8.8')],
  6: [circle(3, 7, 3), path('M5.2 0.2C2.4 0.8 0.3 3.4 0 7')],
};
const digit = (n: number, x: number, y: number, s = 1): Prim[] => place(digits[n], s, x, y, 0, 0);

const H: Prim[] = [line(3.5, 5, 3.5, 19), line(10.5, 5, 10.5, 19), line(3.5, 12, 10.5, 12)];
const heading = (n: number) => ({ tags: ['title', `h${n}`], draw: [...H, ...digit(n, 14.5, 9)] });

const pilcrow: Prim[] = [path('M19 4H10.5a4.5 4.5 0 0 0 0 9H13'), line(13, 4, 13, 20), line(17, 4, 17, 20)];

/**
 * A quotation mark: a rounded block with a tail that tapers up and over it.
 * One closed outline, so the fill style is a solid mark. The closing mark is
 * the opening one turned half a circle.
 */
const quoteMark = (x: number, close: boolean): Prim => {
  const P = (px: number, py: number) => {
    const [u, v] = close ? [6.5 - px, 24 - py] : [px, py];
    return `${x + u} ${v}`;
  };
  const d =
    `M${P(5.75, 5.5)}C${P(2.25, 6.5)} ${P(0, 9)} ${P(0, 13)}V${P(0, 16.75).split(' ')[1]}` +
    `A1.5 1.5 0 0 0 ${P(1.5, 18.25)}H${P(5, 18.25).split(' ')[0]}A1.5 1.5 0 0 0 ${P(6.5, 16.75)}` +
    `V${P(6.5, 13.5).split(' ')[1]}A1.5 1.5 0 0 0 ${P(5, 12)}H${P(2.5, 12).split(' ')[0]}` +
    `C${P(2.5, 10)} ${P(3.75, 8.25)} ${P(6.25, 7.25)}Z`;
  const sharp =
    `M${P(5.75, 5.5)}C${P(2.25, 6.5)} ${P(0, 9)} ${P(0, 13)}V${P(0, 18.25).split(' ')[1]}` +
    `H${P(6.5, 18.25).split(' ')[0]}V${P(6.5, 12).split(' ')[1]}H${P(2.5, 12).split(' ')[0]}` +
    `C${P(2.5, 10)} ${P(3.75, 8.25)} ${P(6.25, 7.25)}Z`;
  return body(path(d, { sharp }))[0];
};
const quoteOpen = (x: number): Prim[] => [quoteMark(x, false)];
const quoteClose = (x: number): Prim[] => [quoteMark(x, true)];

const comma = (x: number, y: number): Prim[] => [dot(x, y), path(`M${x + 0.6} ${y}v2.4c0 2-0.9 3.4-2.6 4.6`)];

const alignRows = (rows: [number, number][]): Prim[] => rows.map(([a, b], i) => line(a, 6 + i * 6, b, 6 + i * 6));
const alignBox = (y: number): Prim[] => [...body(rect(3, 3, 18, 18, 3)), line(7, y, 17, y), line(7, y + 4.5, 13.5, y + 4.5)];

export const text = defineIcons('text', {
  'a-arrow-down': { tags: ['decrease', 'font size'], draw: [...letterA(3, 5, 12, 19), ...vArrow(18, 5, 19)] },
  'a-arrow-up': { tags: ['increase', 'font size'], draw: [...letterA(3, 5, 12, 19), ...vArrow(18, 19, 5)] },
  'a-text-cursor': { tags: ['edit', 'caret'], draw: [...letterA(3, 5, 12, 19), ...ibeam(18, 3.5, 20.5)] },
  'accent-grave': { tags: ['diacritic'], draw: [...letterLowA(11, 14.5, 4.5), line(9.5, 3.5, 12.5, 7)] },
  baseline: { tags: ['font'], draw: [...letterA(6, 3.5, 18, 16), line(3.5, 20.5, 20.5, 20.5)] },
  'baseline-shift': { tags: ['raise', 'font'], draw: [...letterA(3.5, 3.5, 13.5, 14.5), line(3, 20.5, 21, 20.5), ...vArrow(18.5, 16.5, 4)] },
  bold: { tags: ['strong', 'weight'], draw: letterB(6.5, 4, 16, 11) },
  'case-lower': { tags: ['lowercase', 'small'], draw: [...letterLowA(6.5, 14.5, 3.5), ...letterLowB(13.5, 6, 14.5, 3.5)] },
  'case-sensitive': { tags: ['match case'], draw: [...letterA(2.5, 6, 11, 18), ...letterLowA(16, 14.5, 3.5)] },
  'case-upper': { tags: ['uppercase', 'capital'], draw: [...letterA(2.5, 6, 11, 18), ...detail(letterB(13.5, 6, 12, 7))] },
  colon: { tags: ['punctuation'], draw: [dot(12, 8), dot(12, 16)] },
  comma: { tags: ['punctuation'], draw: comma(12, 10) },
  compact: { tags: ['line height', 'condense'], draw: [line(3, 10, 21, 10), line(3, 14, 21, 14), ...vArrow(12, 2.5, 6.5), ...vArrow(12, 21.5, 17.5)] },
  heading: { tags: ['title'], draw: [line(6, 4, 6, 20), line(18, 4, 18, 20), line(6, 12, 18, 12)] },
  'heading-1': heading(1),
  'heading-2': heading(2),
  'heading-3': heading(3),
  'heading-4': heading(4),
  'heading-5': heading(5),
  'heading-6': heading(6),
  input: { tags: ['field', 'form'], draw: [...body(rect(2, 6, 20, 12, 2.5)), line(6, 12, 13, 12)] },
  'input-cursor': { tags: ['field', 'caret'], draw: [...body(rect(2, 6, 20, 12, 2.5)), line(6, 12, 10, 12), line(13.5, 9, 13.5, 15)] },
  'input-text-cursor': {
    tags: ['field', 'caret'],
    draw: [
      poly([[14.5, 6], [2, 6, 2.5], [2, 18, 2.5], [14.5, 18]]),
      poly([[19.5, 6], [22, 6, 2.5], [22, 18, 2.5], [19.5, 18]]),
      line(6, 12, 11.5, 12),
      ...ibeam(17, 3, 21, 2),
    ],
  },
  italic: { tags: ['slant', 'oblique'], draw: [line(10, 4, 19, 4), line(5, 20, 14, 20), line(15, 4, 9, 20)] },
  kerning: {
    tags: ['spacing', 'font'],
    draw: [poly([[3, 3.5], [7, 14.5], [11, 3.5]]), poly([[11, 14.5], [15, 3.5, 0.75], [19, 14.5]]), line(12.75, 10, 17.25, 10), line(3.5, 19.5, 9, 19.5), head(9, 19.5, 'right', 2.5), line(20.5, 19.5, 15, 19.5), head(15, 19.5, 'left', 2.5)],
  },
  language: {
    tags: ['translate', 'locale'],
    draw: [
      ...body(poly([[3, 3.5, 2.5], [21, 3.5, 2.5], [21, 16.5, 2.5], [11, 16.5, 1], [6.5, 20.5, 0.75], [6.5, 16.5, 1], [3, 16.5, 2.5]], { closed: true })),
      ...letterA(8.5, 6.5, 15.5, 13.5),
    ],
  },
  'letter-spacing': { tags: ['tracking', 'font'], draw: [...letterA(3, 4, 10, 15), ...letterA(14, 4, 21, 15), ...hDouble(19.5, 3.5, 20.5)] },
  pilcrow: { tags: ['paragraph', 'formatting'], draw: pilcrow },
  'pilcrow-left': { tags: ['paragraph', 'direction', 'rtl'], draw: [...place(pilcrow, 0.75, 12.5, 9), ...hArrow(20, 20, 4.5)] },
  'pilcrow-right': { tags: ['paragraph', 'direction', 'ltr'], draw: [...place(pilcrow, 0.75, 11.5, 9), ...hArrow(20, 4, 19.5)] },
  pipe: { tags: ['vertical bar', 'separator'], draw: [line(12, 3, 12, 21)] },
  quote: { tags: ['blockquote', 'citation'], draw: [...quoteOpen(3.5), ...quoteOpen(14)] },
  'quote-end': { tags: ['closing', 'citation'], draw: [...quoteClose(3.5), ...quoteClose(14)] },
  'quote-single': { tags: ['apostrophe'], draw: quoteOpen(8.75) },
  'quote-single-end': { tags: ['apostrophe'], draw: quoteClose(8.75) },
  replace: {
    tags: ['find', 'swap'],
    draw: [
      ...body(rect(3, 3, 8, 8, 2), rect(13, 13, 8, 8, 2)),
      path('M14 7h2.5a2.5 2.5 0 0 1 2.5 2.5V10'),
      head(19, 10.5, 'down', 2.5),
      path('M10 17H7.5A2.5 2.5 0 0 1 5 14.5V14'),
      head(5, 13.5, 'up', 2.5),
    ],
  },
  semicolon: { tags: ['punctuation'], draw: [dot(12, 7), ...comma(12, 13.5)] },
  slash: { tags: ['divider', 'solidus'], draw: [line(17, 3.5, 7, 20.5)] },
  'spell-check': {
    tags: ['spelling', 'proofread'],
    draw: [...letterA(3, 3.5, 10, 13), ...letterLowB(13.5, 3.5, 10.25, 2.75), poly([[11.5, 18], [14.5, 21], [20.5, 15.5]])],
  },
  'square-type': { tags: ['text', 'font'], draw: inSquare(T) },
  strikethrough: {
    tags: ['strike', 'delete'],
    draw: [
      path('M16.5 6.5C16 5 14.5 4 12 4S7.5 5.5 7.5 7.5c0 1.4.8 2.4 2.5 3'),
      path('M15.8 14.5c.5.6.7 1.2.7 2 0 2-2 3.5-4.5 3.5s-4.2-1-4.8-2.5'),
      line(4, 12.25, 20, 12.25),
    ],
  },
  subscript: { tags: ['index', 'below'], draw: [line(4, 5, 12.5, 15), line(12.5, 5, 4, 15), ...digit(2, 15.5, 13, 0.7)] },
  superscript: { tags: ['exponent', 'power'], draw: [line(4, 9, 12.5, 19), line(12.5, 9, 4, 19), ...digit(2, 15.5, 4, 0.7)] },
  'text-align-2-end': { tags: ['right'], draw: [line(3, 9, 21, 9), line(11, 15, 21, 15)] },
  'text-align-2-start': { tags: ['left'], draw: [line(3, 9, 21, 9), line(3, 15, 13, 15)] },
  'text-align-bottom': { tags: ['vertical'], draw: alignBox(12) },
  'text-align-center': { tags: ['middle'], draw: alignRows([[3, 21], [7, 17], [5, 19]]) },
  'text-align-end': { tags: ['right'], draw: alignRows([[3, 21], [10, 21], [6, 21]]) },
  'text-align-justify': { tags: ['block'], draw: alignRows([[3, 21], [3, 21], [3, 21]]) },
  'text-align-justify-character': {
    tags: ['distribute'],
    draw: [line(3, 6, 9, 6), line(12.5, 6, 21, 6), line(3, 12, 13, 12), line(16.5, 12, 21, 12), line(3, 18, 7, 18), line(10.5, 18, 21, 18)],
  },
  'text-align-middle': { tags: ['vertical'], draw: alignBox(9.75) },
  'text-align-start': { tags: ['left'], draw: alignRows([[3, 21], [3, 14], [3, 18]]) },
  'text-align-top': { tags: ['vertical'], draw: alignBox(7.5) },
  'text-append': { tags: ['add', 'paragraph'], draw: [line(3, 6, 21, 6), line(3, 12, 21, 12), line(3, 18, 11, 18), line(17, 15.5, 17, 20.5), line(14.5, 18, 19.5, 18)] },
  'text-cursor': { tags: ['caret', 'i-beam'], draw: ibeam(12, 3.5, 20.5, 3) },
  'text-cursor-input': {
    tags: ['field', 'caret'],
    draw: [...ibeam(5.5, 4, 20, 2.5), poly([[10.5, 6], [22, 6, 2.5], [22, 18, 2.5], [10.5, 18]]), dot(14, 12), dot(17.5, 12)],
  },
  'text-insert': { tags: ['caret', 'proofread'], draw: [line(3, 5, 21, 5), line(3, 11, 21, 11), poly([[7.5, 20], [12, 15.5], [16.5, 20]])] },
  'text-line-summary': {
    tags: ['tldr', 'abstract'],
    draw: [line(3, 6, 11.5, 6), line(3, 12, 11.5, 12), line(3, 18, 11.5, 18), path('M14 5a1.5 1.5 0 0 1 1.5 1.5v4L17 12l-1.5 1.5v4A1.5 1.5 0 0 1 14 19'), line(19, 12, 21, 12)],
  },
  'text-quote': { tags: ['blockquote', 'citation'], draw: [line(4, 4, 4, 20), line(8.5, 6, 21, 6), line(8.5, 12, 19, 12), line(8.5, 18, 16, 18)] },
  'text-select': {
    tags: ['highlight', 'selection'],
    draw: [
      poly([[3, 7], [3, 3, 1], [7, 3]]), poly([[17, 3], [21, 3, 1], [21, 7]]),
      poly([[21, 17], [21, 21, 1], [17, 21]]), poly([[7, 21], [3, 21, 1], [3, 17]]),
      line(10.5, 3, 13.5, 3), line(10.5, 21, 13.5, 21), line(3, 10.5, 3, 13.5), line(21, 10.5, 21, 13.5),
      line(7.5, 9.5, 16.5, 9.5), line(7.5, 14.5, 13.5, 14.5),
    ],
  },
  'text-split': {
    tags: ['break', 'divide'],
    draw: [line(3, 4.5, 21, 4.5), line(3, 9, 14, 9), line(3, 14.5, 5, 14.5), line(8, 14.5, 10.5, 14.5), line(13.5, 14.5, 16, 14.5), line(19, 14.5, 21, 14.5), line(3, 19.5, 21, 19.5)],
  },
  'text-word-spacing': { tags: ['spacing', 'gap'], draw: [line(3, 5.5, 7.5, 5.5), line(16.5, 5.5, 21, 5.5), line(3, 18.5, 7.5, 18.5), line(16.5, 18.5, 21, 18.5), ...hDouble(12, 8, 16, 2.5)] },
  'text-wrap': { tags: ['wrap', 'line break'], draw: [line(3, 6, 21, 6), path('M3 12h13.5a3 3 0 0 1 0 6H12.5'), head(12, 18, 'left', 2.5), line(3, 18, 7.5, 18)] },
  tilde: { tags: ['approximate', 'wave'], draw: [path('M4 14.5C5.5 11 8.5 10.2 12 12s6.5 1 8-2.5')] },
  type: {
    tags: ['text', 'font'],
    draw: [poly([[4.5, 7], [4.5, 4], [19.5, 4], [19.5, 7]]), line(12, 4, 12, 20), line(9, 20, 15, 20)],
  },
  'type-height': { tags: ['font size', 'vertical'], draw: [...place(T, 0.75, 8, 12), ...vDouble(19, 4, 20)] },
  'type-off': {
    tags: ['text', 'font', 'disabled'],
    draw: [poly([[8, 4], [19.5, 4], [19.5, 7]]), line(12, 4, 12, 8.25), line(12, 15.75, 12, 20), line(9, 20, 15, 20), line(3, 3, 21, 21)],
  },
  'type-on-path': { tags: ['curve', 'text'], draw: [poly([[8.5, 5.5], [8.5, 3.5], [15.5, 3.5], [15.5, 5.5]]), line(12, 3.5, 12, 10), path('M3 19Q12 9 21 19')] },
  'type-outline': {
    tags: ['text', 'font', 'stroke'],
    draw: body(poly([[4, 3.5], [20, 3.5], [20, 8], [14.5, 8], [14.5, 20.5], [9.5, 20.5], [9.5, 8], [4, 8]], { closed: true, r: 1 })),
  },
  'type-size': { tags: ['font size', 'scale'], draw: [...place(T, 0.7, 8, 12.4), ...place(T, 0.45, 17.5, 14.4)] },
  'type-variable': { tags: ['variable font', 'axis'], draw: [...place(T, 0.7, 12, 9.5), line(3, 20, 12.5, 20), line(17.5, 20, 21, 20), ...body(circle(15, 20, 2.25))] },
  'type-vertical': { tags: ['vertical text'], draw: [...place(T, 0.42, 8, 6.5), ...place(T, 0.42, 8, 17), ...vArrow(18, 4, 20)] },
  'type-width': { tags: ['font', 'horizontal'], draw: [...place(T, 0.7, 12, 9.5), ...hDouble(20, 3.5, 20.5)] },
  underline: { tags: ['format'], draw: [path('M7 4v6a5 5 0 0 0 10 0V4'), line(5, 20, 19, 20)] },
  'whole-word': { tags: ['match', 'search'], draw: [...letterLowA(7.5, 10, 3), ...letterLowB(14, 4, 10, 3), poly([[3, 16], [3, 19.5, 1], [21, 19.5, 1], [21, 16]])] },
  languages: {
    tags: ['translate', 'i18n'],
    draw: [
      line(3.5, 5.5, 12.5, 5.5),
      line(8, 3, 8, 5.5),
      poly([[10.5, 5.5], [9.75, 8.5], [8, 11.25], [4, 14]], { r: 3 }),
      poly([[5.5, 8.5], [7.75, 11.5], [11, 13.5]], { r: 3 }),
      poly([[12.5, 21], [16.75, 11], [21, 21]]),
      line(14, 17.5, 19.5, 17.5),
    ],
  },
});
