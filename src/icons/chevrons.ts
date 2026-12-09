import { body, defineIcons, dot, line, poly, type Point } from '../core.ts';

type Dir = 'up' | 'down' | 'left' | 'right';

const turn = (pts: Point[], dir: Dir): Point[] =>
  pts.map(([x, y]) => {
    if (dir === 'down') return [x, y];
    if (dir === 'up') return [x, 24 - y];
    if (dir === 'left') return [24 - y, x];
    return [y, x];
  });

const chev = (pts: Point[], dir: Dir) => poly(turn(pts, dir));
const bar = (y: number, dir: Dir) => {
  const [[x1, y1], [x2, y2]] = turn([[6, y], [18, y]], dir);
  return line(x1, y1, x2, y2);
};

const caret = (dir: Dir) => body(poly(turn([[5, 8.5], [19, 8.5], [12, 16.5]], dir), { closed: true, r: 1.25 }));
const toLine = (dir: Dir) => [chev([[6, 7], [12, 13], [18, 7]], dir), bar(18, dir)];
const double = (dir: Dir) => [chev([[7, 6], [12, 11], [17, 6]], dir), chev([[7, 13], [12, 18], [17, 13]], dir)];
// Priority marks are flatter than the plain chevrons, so a single one never reads as chevron-down.
const small = (y: number, dir: Dir) => chev([[6, y], [12, y + 4], [18, y]], dir);
const stack = (n: 1 | 2 | 3, dir: Dir) => {
  const ys = n === 1 ? [10] : n === 2 ? [7.5, 12.5] : [5, 10, 15];
  return ys.map((y) => small(y, dir));
};

export const chevrons = defineIcons('chevrons', {
  'chevron-down': { draw: [poly([[6, 9], [12, 15], [18, 9]])] },
  'chevron-up': { draw: [poly([[6, 15], [12, 9], [18, 15]])] },
  'chevron-left': { draw: [poly([[15, 6], [9, 12], [15, 18]])] },
  'chevron-right': { draw: [poly([[9, 6], [15, 12], [9, 18]])] },
  'caret-down': { tags: ['triangle', 'dropdown'], draw: caret('down') },
  'caret-up': { tags: ['triangle'], draw: caret('up') },
  'caret-left': { tags: ['triangle'], draw: caret('left') },
  'caret-right': { tags: ['triangle', 'expand'], draw: caret('right') },
  'chevron-down-to-line': { tags: ['bottom', 'end'], draw: toLine('down') },
  'chevron-up-to-line': { tags: ['top', 'start'], draw: toLine('up') },
  'chevron-left-to-line': { tags: ['first', 'start'], draw: toLine('left') },
  'chevron-right-to-line': { tags: ['last', 'end'], draw: toLine('right') },
  'chevrons-down': { tags: ['expand', 'more'], draw: double('down') },
  'chevrons-up': { tags: ['collapse', 'less'], draw: double('up') },
  'chevrons-left': { tags: ['rewind', 'back'], draw: double('left') },
  'chevrons-right': { tags: ['forward', 'skip'], draw: double('right') },
  'chevrons-down-1': { tags: ['priority', 'low'], draw: stack(1, 'down') },
  'chevrons-down-2': { tags: ['priority', 'low'], draw: stack(2, 'down') },
  'chevrons-down-3': { tags: ['priority', 'lowest'], draw: stack(3, 'down') },
  'chevrons-up-1': { tags: ['priority', 'high'], draw: stack(1, 'up') },
  'chevrons-up-2': { tags: ['priority', 'high'], draw: stack(2, 'up') },
  'chevrons-up-3': { tags: ['priority', 'highest'], draw: stack(3, 'up') },
  'chevrons-up-down': { tags: ['expand', 'select', 'sort'], draw: [poly([[7, 9], [12, 4], [17, 9]]), poly([[7, 15], [12, 20], [17, 15]])] },
  'chevrons-down-up': { tags: ['collapse', 'fold'], draw: [poly([[7, 4], [12, 9], [17, 4]]), poly([[7, 20], [12, 15], [17, 20]])] },
  'chevrons-left-right': { tags: ['expand', 'horizontal'], draw: [poly([[9, 7], [4, 12], [9, 17]]), poly([[15, 7], [20, 12], [15, 17]])] },
  'chevrons-left-right-ellipsis': {
    tags: ['code', 'more'],
    draw: [poly([[6.5, 7.5], [2.5, 12], [6.5, 16.5]]), poly([[17.5, 7.5], [21.5, 12], [17.5, 16.5]]), dot(8, 12), dot(12, 12), dot(16, 12)],
  },
  'chevrons-four-directions': {
    tags: ['move', 'pan'],
    draw: [
      poly([[8.5, 6], [12, 2.5], [15.5, 6]]),
      poly([[8.5, 18], [12, 21.5], [15.5, 18]]),
      poly([[6, 8.5], [2.5, 12], [6, 15.5]]),
      poly([[18, 8.5], [21.5, 12], [18, 15.5]]),
    ],
  },
  'chevrons-compact-four-directions': {
    tags: ['move', 'pan'],
    draw: [
      poly([[10, 8], [12, 6], [14, 8]]),
      poly([[10, 16], [12, 18], [14, 16]]),
      poly([[8, 10], [6, 12], [8, 14]]),
      poly([[16, 10], [18, 12], [16, 14]]),
    ],
  },
});
