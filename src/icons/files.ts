import { body, circle, dcos, defineIcons, detail, dot, dsin, edge, inCircle, line, path, place, plate, poly, rect, type Point, type Prim } from '../core.ts';

const sheet: Point[] = [[14, 2.5, 0], [19.5, 8, 0], [19.5, 21.5, 2.5], [4.5, 21.5, 2.5], [4.5, 2.5, 2.5]];
const fold = (): Prim => poly([[14, 2.5], [14, 8, 1.5], [19.5, 8]]);
const page = (): Prim[] => [...body(poly(sheet, { closed: true })), fold()];
const sheetPlate = (): Prim[] => plate(poly(sheet, { closed: true }));
const pageCut = (): Prim[] => [...sheetPlate(), ...edge(poly([[19.5, 11.5], [19.5, 8], [14, 2.5], [4.5, 2.5, 2.5], [4.5, 21.5, 2.5], [12.5, 21.5]])), fold()];

const folderShape: Point[] = [[3, 4, 2], [9.5, 4, 1], [11.5, 6.5, 1], [21, 6.5, 2.5], [21, 20, 2.5], [3, 20, 2.5]];
const folderBody = (): Prim[] => body(poly(folderShape, { closed: true }));

const clipOutline = (): Prim => poly([[15.5, 4.5], [19.5, 4.5, 3], [19.5, 21.5, 3], [4.5, 21.5, 3], [4.5, 4.5, 3], [8.5, 4.5]]);
const clip = (): Prim[] => body(rect(8.5, 2.5, 7, 4, 1.25));
const boardPlate = (): Prim[] => plate(rect(4.5, 4.5, 15, 17, 3));
const clipboard = (): Prim[] => [...boardPlate(), ...edge(clipOutline()), ...clip()];

const copyBack = (): Prim => poly([[15, 6], [15, 3, 3], [3, 3, 3], [3, 15, 3], [6, 15]]);
const copyShape = (): Prim[] => [...body(rect(9, 9, 12, 12, 3)), copyBack()];

const bookBody = (): Prim[] => [
  ...body(
    path('M4.5 19.25V5A2.5 2.5 0 0 1 7 2.5H18A1.5 1.5 0 0 1 19.5 4V20A1.5 1.5 0 0 1 18 21.5H6.75A2.25 2.25 0 0 1 4.5 19.25Z', {
      sharp: 'M4.5 19.25V2.5H19.5V21.5H6.75A2.25 2.25 0 0 1 4.5 19.25Z',
    }),
  ),
  path('M19.5 17H6.75A2.25 2.25 0 0 0 4.5 19.25'),
];

const openBook: Point[] = [
  [2.5, 4.5, 1], [8, 4.5, 2], [12, 7, 0], [16, 4.5, 2], [21.5, 4.5, 1],
  [21.5, 18.5, 1], [15.5, 18.5, 2], [12, 20.5, 0], [8.5, 18.5, 2], [2.5, 18.5, 1],
];

const saveShape: Point[] = [[3, 3, 3], [16.5, 3, 1], [21, 7.5, 1], [21, 21, 3], [3, 21, 3]];
const saveBase = (): Prim[] => [...body(poly(saveShape, { closed: true })), poly([[7.5, 3], [7.5, 7, 1], [13.5, 7]])];

const binShape: Point[] = [[3.5, 4.5, 1], [20.5, 4.5, 1], [18.5, 21, 2.5], [5.5, 21, 2.5]];
const bin = (): Prim[] => [...body(poly(binShape, { closed: true })), line(4, 8.5, 20, 8.5)];

const penShape: Point[] = [[17, 3.5, 1.5], [20.5, 7, 1.5], [8, 19.5, 0.5], [3.5, 20.5, 0.5], [4.5, 16, 0.5]];
const pen = (): Prim[] => body(poly(penShape, { closed: true }));

const plusM = (x: number, y: number, h = 3): Prim[] => [line(x, y - h, x, y + h), line(x - h, y, x + h, y)];
const minusM = (x: number, y: number, h = 3): Prim[] => [line(x - h, y, x + h, y)];
const xM = (x: number, y: number, h = 2.5): Prim[] => [line(x - h, y - h, x + h, y + h), line(x + h, y - h, x - h, y + h)];
const checkM = (x: number, y: number): Prim[] => [poly([[x - 3, y + 0.25], [x - 1, y + 2.25], [x + 3, y - 2.25]])];
const alertM = (x: number, y: number): Prim[] => [line(x, y - 3.5, x, y + 0.5), dot(x, y + 3.5)];
const codeM = (x: number, y: number): Prim[] => [
  poly([[x - 2, y - 3], [x - 4, y], [x - 2, y + 3]]),
  poly([[x + 2, y - 3], [x + 4, y], [x + 2, y + 3]]),
];
const termM = (x: number, y: number): Prim[] => [poly([[x - 3.5, y - 2.5], [x - 1, y], [x - 3.5, y + 2.5]]), line(x + 0.5, y + 2.75, x + 3.5, y + 2.75)];
const typeM = (x: number, y: number): Prim[] => [line(x - 3, y - 3, x + 3, y - 3), line(x, y - 3, x, y + 3.5)];
const lockM = (x: number, y: number): Prim[] => [
  rect(x - 3.25, y - 1, 6.5, 5, 1.25),
  path(`M${x - 1.75} ${y - 1}V${y - 2.5}A1.75 1.75 0 0 1 ${x + 1.75} ${y - 2.5}V${y - 1}`),
];
const searchM = (x: number, y: number): Prim[] => [circle(x - 0.75, y - 0.75, 2.75), line(x + 1.25, y + 1.25, x + 3.5, y + 3.5)];
const cogM = (x: number, y: number): Prim[] => {
  const pts: Point[] = [];
  for (let i = 0; i < 6; i++) {
    const a = i * 60 - 90;
    for (const [r, d] of [[3.5, -24], [5, -12], [5, 12], [3.5, 24]]) {
      const t = ((a + d) * Math.PI) / 180;
      pts.push([x + r * dcos(t), y + r * dsin(t)]);
    }
  }
  return [poly(pts, { closed: true, r: 0.35 }), dot(x, y)];
};
const boltM = (x: number, y: number, k = 1): Prim[] => [
  poly(
    [[x + 1.25 * k, y - 5.25 * k], [x - 3.5 * k, y + 1 * k], [x, y + 1 * k], [x - 1.25 * k, y + 5.25 * k], [x + 3.5 * k, y - 1 * k], [x, y - 1 * k]],
    { closed: true, r: 0.5 },
  ),
];
const zipM = (x: number, y: number, rows = 2): Prim[] => [
  ...Array.from({ length: rows }, (_, i) => (i % 2 ? line(x, y + i * 2.5, x + 2, y + i * 2.5) : line(x - 2, y + i * 2.5, x, y + i * 2.5))),
  rect(x - 2.5, y + rows * 2.5, 5, 4.25, 1.25),
];
const arrowM = (x: number, y: number, dir: 'up' | 'down' | 'left' | 'right', h = 3.5, w = 2.75): Prim[] => {
  const v = dir === 'up' || dir === 'down';
  const s = dir === 'down' || dir === 'right' ? 1 : -1;
  if (v) return [line(x, y - h * s, x, y + h * s), poly([[x - w, y + (h - w) * s], [x, y + h * s], [x + w, y + (h - w) * s]])];
  return [line(x - h * s, y, x + h * s, y), poly([[x + (h - w) * s, y - w], [x + h * s, y], [x + (h - w) * s, y + w]])];
};

const GAP = 4.25;
const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function cutOff(pts: Point[], closed = false): Prim[] {
  const P = closed ? [...pts, pts[0]] : pts;
  const f = (p: Point) => p[0] - p[1];
  const pieces: Point[][] = [];
  let cur: Point[] = [];
  let startKept = false;
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i];
    const b = P[i + 1];
    const ts = [0, 1];
    for (const g of [GAP, -GAP]) if ((f(a) - g) * (f(b) - g) < 0) ts.push((g - f(a)) / (f(b) - f(a)));
    ts.sort((m, n) => m - n);
    for (let k = 0; k < ts.length - 1; k++) {
      const t0 = ts[k];
      const t1 = ts[k + 1];
      if (Math.abs(f(lerp(a, b, (t0 + t1) / 2))) < GAP) {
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

const archiveBox: Point[] = [[4, 8.5], [4, 20.5, 2.5], [20, 20.5, 2.5], [20, 8.5]];
const archiveCase = (): Prim[] => [...plate(poly(archiveBox, { closed: true })), ...edge(poly(archiveBox))];

export const files = defineIcons('files', {
  archive: {
    draw: [...body(rect(2.5, 3.5, 19, 5, 2)), ...archiveCase(), line(10, 12.5, 14, 12.5)],
  },
  'archive-x': {
    tags: ['unarchive', 'remove'],
    draw: [...body(rect(2.5, 3.5, 19, 5, 2)), ...archiveCase(), ...xM(12, 14.5, 2.25)],
  },
  bin: { tags: ['trash', 'waste', 'delete'], draw: bin() },
  'bin-2': {
    tags: ['trash', 'waste', 'delete'],
    draw: [
      ...body(poly([[5.5, 9], [6.5, 21, 2.5], [17.5, 21, 2.5], [18.5, 9]], { closed: true })),
      path('M3.5 9A8.5 4.5 0 0 1 20.5 9Z', { sharp: 'M3.5 9L12 4.5L20.5 9Z' }),
      line(12, 4.5, 12, 2.5),
      line(10, 12.5, 10, 17.5),
      line(14, 12.5, 14, 17.5),
    ],
  },
  'bin-x': { tags: ['trash', 'delete'], draw: [...bin(), ...xM(12, 14.75, 2.25)] },
  book: { tags: ['read', 'library'], draw: bookBody() },
  'book-check': { draw: [...bookBody(), ...checkM(12, 9.75)] },
  'book-lock': { tags: ['private'], draw: [...bookBody(), ...lockM(12, 10)] },
  'book-minus': { draw: [...bookBody(), ...minusM(12, 9.75)] },
  'book-open': {
    tags: ['read', 'docs'],
    draw: [...body(poly(openBook, { closed: true })), line(12, 7, 12, 20.5)],
  },
  'book-open-2': {
    tags: ['read', 'docs'],
    draw: [
      ...body(poly([[5, 4, 1], [9, 4, 2], [12, 6, 0], [15, 4, 2], [19, 4, 1], [19, 16.5, 1], [15, 16.5, 2], [12, 18, 0], [9, 16.5, 2], [5, 16.5, 1]], { closed: true })),
      line(12, 6, 12, 18),
      poly([[2.5, 8], [2.5, 20.5, 1.5], [21.5, 20.5, 1.5], [21.5, 8]]),
    ],
  },
  'book-open-text': {
    tags: ['read', 'docs'],
    draw: [
      ...body(poly(openBook, { closed: true })),
      line(12, 7, 12, 20.5),
      line(5.5, 10, 9, 10),
      line(5.5, 14, 9, 14),
      line(15, 10, 18.5, 10),
      line(15, 14, 18.5, 14),
    ],
  },
  'book-plus': { draw: [...bookBody(), ...plusM(12, 9.75)] },
  'book-x': { draw: [...bookBody(), ...xM(12, 9.75)] },
  'circle-pen': { tags: ['edit', 'write'], draw: inCircle(pen()) },
  clipboard: { draw: clipboard() },
  'clipboard-alert': { tags: ['warning'], draw: [...clipboard(), ...alertM(12, 14)] },
  'clipboard-check': { tags: ['done', 'task'], draw: [...clipboard(), ...checkM(12, 14)] },
  'clipboard-code': { draw: [...clipboard(), ...codeM(12, 14)] },
  'clipboard-copy': {
    draw: [
      ...boardPlate(),
      ...edge(
        poly([[15.5, 4.5], [19.5, 4.5, 3], [19.5, 9.5]]),
        poly([[19.5, 18.5], [19.5, 21.5, 3], [4.5, 21.5, 3], [4.5, 4.5, 3], [8.5, 4.5]]),
      ),
      ...clip(),
      line(9.5, 14, 21.5, 14),
      poly([[18.5, 11], [21.5, 14], [18.5, 17]]),
    ],
  },
  'clipboard-heart': {
    tags: ['favorite'],
    draw: [...clipboard(), path('M12 17.75L8.6 14.35A2.1 2.1 0 0 1 11.6 11.35L12 11.75L12.4 11.35A2.1 2.1 0 0 1 15.4 14.35Z')],
  },
  'clipboard-list': {
    draw: [
      ...boardPlate(),
      ...edge(poly([[15.5, 4.5], [19.5, 4.5, 3], [19.5, 21.5, 3], [4.5, 21.5, 3], [4.5, 4.5, 3], [8.5, 4.5]])),
      ...body(rect(8.5, 2.5, 7, 4, 1.25)),
      line(9, 11.5, 15, 11.5),
      line(9, 16, 15, 16),
    ],
  },
  'clipboard-minus': { draw: [...clipboard(), ...minusM(12, 14)] },
  'clipboard-off': {
    draw: [
      ...boardPlate(),
      ...plate(rect(8.5, 2.5, 7, 4, 1.25)),
      ...edge(...cutOff([[15.5, 4.5], [19.5, 4.5, 3], [19.5, 21.5, 3], [4.5, 21.5, 3], [4.5, 4.5, 3], [8.5, 4.5]])),
      ...edge(...cutOff([[8.5, 2.5, 1.25], [15.5, 2.5, 1.25], [15.5, 6.5, 1.25], [8.5, 6.5, 1.25]], true)),
      slash(),
    ],
  },
  'clipboard-paste': {
    draw: [
      ...boardPlate(),
      ...edge(
        poly([[15.5, 4.5], [19.5, 4.5, 3], [19.5, 9.5]]),
        poly([[19.5, 18.5], [19.5, 21.5, 3], [4.5, 21.5, 3], [4.5, 4.5, 3], [8.5, 4.5]]),
      ),
      ...clip(),
      line(21.5, 14, 9.5, 14),
      poly([[12.5, 11], [9.5, 14], [12.5, 17]]),
    ],
  },
  'clipboard-plus': { draw: [...clipboard(), ...plusM(12, 14)] },
  'clipboard-terminal': { tags: ['command'], draw: [...clipboard(), ...termM(12, 14)] },
  'clipboard-type': { tags: ['text'], draw: [...clipboard(), ...typeM(12, 14)] },
  'clipboard-x': { draw: [...clipboard(), ...xM(12, 14)] },
  copy: {
    tags: ['duplicate'],
    draw: [
      ...body(rect(9, 9, 12, 12, 3)),
      poly([[15, 6], [15, 3, 3], [3, 3, 3], [3, 15, 3], [6, 15]]),
    ],
  },
  'copy-arrow-right': { tags: ['duplicate', 'move'], draw: [...copyShape(), ...arrowM(15, 15, 'right', 3, 2.5)] },
  'copy-check': { draw: [...copyShape(), poly([[12.5, 15.25], [14.25, 17], [17.5, 13.25]])] },
  'copy-minus': { draw: [...copyShape(), ...minusM(15, 15, 2.5)] },
  'copy-off': {
    draw: [
      ...cutOff([[15, 6], [15, 3, 3], [3, 3, 3], [3, 15, 3], [6, 15]]),
      ...plate(rect(9, 9, 12, 12, 3)),
      ...edge(...cutOff([[9, 9, 3], [21, 9, 3], [21, 21, 3], [9, 21, 3]], true)),
      slash(),
    ],
  },
  'copy-plus': { draw: [...copyShape(), ...plusM(15, 15, 2.5)] },
  'copy-x': { draw: [...copyShape(), ...xM(15, 15, 2)] },
  file: { tags: ['document'], draw: page() },
  'file-alert': { tags: ['warning'], draw: [...page(), ...alertM(12, 14)] },
  'file-arrow-down': { tags: ['download'], draw: [...pageCut(), ...arrowM(17.5, 17.5, 'down', 3.25, 2.5)] },
  'file-arrow-left': { tags: ['import'], draw: [...pageCut(), ...arrowM(17.5, 17.5, 'left', 3.25, 2.5)] },
  'file-arrow-right': { tags: ['export'], draw: [...pageCut(), ...arrowM(17.5, 17.5, 'right', 3.25, 2.5)] },
  'file-arrow-up': { tags: ['upload'], draw: [...pageCut(), ...arrowM(17.5, 17.5, 'up', 3.25, 2.5)] },
  'file-audio': {
    tags: ['music', 'sound'],
    draw: [...page(), circle(10, 16.5, 2), line(12, 16.5, 12, 10.5), path('M12 10.5C13.75 10.5 15 11.75 15 13.25')],
  },
  'file-chart-column': {
    tags: ['report', 'stats'],
    draw: [...page(), line(8.5, 18, 8.5, 15.5), line(12, 18, 12, 11.5), line(15.5, 18, 15.5, 13.5)],
  },
  'file-check': { draw: [...page(), ...checkM(12, 14.25)] },
  'file-code': { draw: [...page(), ...codeM(12, 14.25)] },
  'file-cog': { tags: ['settings'], draw: [...page(), ...cogM(12, 14.5)] },
  'file-diff': { tags: ['compare'], draw: [...page(), line(12, 9.5, 12, 14.5), line(9.5, 12, 14.5, 12), line(9.5, 17.5, 14.5, 17.5)] },
  'file-image': { tags: ['photo', 'picture'], draw: [...page(), circle(9.5, 11.5, 1.5), poly([[8, 18.5], [12.5, 14, 1], [16, 17.5]])] },
  'file-lock': { tags: ['private'], draw: [...page(), ...lockM(12, 14.5)] },
  'file-minus': { draw: [...page(), ...minusM(12, 14)] },
  'file-off': {
    draw: [...sheetPlate(), ...edge(...cutOff(sheet, true)), ...cutOff([[14, 2.5], [14, 8, 1.5], [19.5, 8]]), slash()],
  },
  'file-plus': { draw: [...page(), line(12, 11, 12, 17), line(9, 14, 15, 14)] },
  'file-search': { tags: ['find'], draw: [...page(), ...searchM(12, 14.5)] },
  'file-signature': {
    tags: ['sign', 'contract'],
    draw: [...page(), path('M7.5 17C9 13.5 10.75 11.5 11.5 12.5S10.75 16.75 12.25 16.25S14.5 13.75 16.5 15.5')],
  },
  'file-spreadsheet': { draw: [...page(), rect(8, 11.5, 8, 7, 1), line(8, 15, 16, 15), line(12, 11.5, 12, 18.5)] },
  'file-terminal': { tags: ['command'], draw: [...page(), ...termM(12, 14.25)] },
  'file-text': { tags: ['document'], draw: [...page(), line(8.5, 12.5, 15.5, 12.5), line(8.5, 16.5, 13, 16.5)] },
  'file-type': { tags: ['text', 'font'], draw: [...page(), ...typeM(12, 14.5)] },
  'file-type-corner': {
    tags: ['text', 'font'],
    draw: [
      ...sheetPlate(),
      ...edge(poly([[11.5, 21.5], [19.5, 21.5, 2.5], [19.5, 8], [14, 2.5], [4.5, 2.5, 2.5], [4.5, 10.5]])),
      fold(),
      line(2.5, 14, 10.5, 14),
      line(6.5, 14, 6.5, 21),
    ],
  },
  'file-video': { tags: ['movie'], draw: [...page(), poly([[10, 11.25], [15, 14.5], [10, 17.75]], { closed: true, r: 0.75 })] },
  'file-x': { draw: [...page(), ...xM(12, 14.5)] },
  'file-zap': { tags: ['fast', 'flash'], draw: [...page(), ...boltM(12, 14.5, 1.1)] },
  'file-zip': {
    tags: ['archive', 'compress'],
    draw: [...page(), ...zipM(10, 5.5, 4)],
  },
  files: {
    tags: ['documents'],
    draw: [
      ...body(poly([[15, 5.5, 0], [20, 10.5, 0], [20, 21.5, 2.5], [8, 21.5, 2.5], [8, 5.5, 2.5]], { closed: true })),
      poly([[15, 5.5], [15, 10.5, 1.5], [20, 10.5]]),
      poly([[4, 18], [4, 2.5, 2.5], [13, 2.5]]),
    ],
  },
  folder: { draw: folderBody() },
  'folder-arrow-down': { draw: [...folderBody(), ...arrowM(12, 13.5, 'down')] },
  'folder-arrow-left': { draw: [...folderBody(), ...arrowM(12, 13.5, 'left')] },
  'folder-arrow-right': { draw: [...folderBody(), ...arrowM(12, 13.5, 'right')] },
  'folder-arrow-up': { draw: [...folderBody(), ...arrowM(12, 13.5, 'up')] },
  'folder-check': { draw: [...folderBody(), ...checkM(12, 13.5)] },
  'folder-cog': { tags: ['settings'], draw: [...folderBody(), ...cogM(12, 13.5)] },
  'folder-lines': { draw: [...folderBody(), line(7.5, 11.5, 16.5, 11.5), line(7.5, 15.5, 13, 15.5)] },
  'folder-minus': { draw: [...folderBody(), ...minusM(12, 13.5)] },
  'folder-open': {
    draw: [
      poly([[3, 20], [3, 4, 2], [9.5, 4, 1], [11.5, 6.5, 1], [17.5, 6.5, 2], [17.5, 10]]),
      ...body(poly([[6, 10, 1], [22, 10, 1], [19, 20, 1.5], [3, 20, 1.5]], { closed: true })),
    ],
  },
  'folder-pen': { tags: ['edit', 'rename'], draw: [...folderBody(), ...detail(place(pen(), 0.5, 12, 13.25))] },
  'folder-plus': { draw: [...folderBody(), line(12, 10.5, 12, 16.5), line(9, 13.5, 15, 13.5)] },
  'folder-search': { tags: ['find'], draw: [...folderBody(), ...searchM(12, 13.5)] },
  'folder-tree': {
    tags: ['hierarchy', 'structure'],
    draw: [
      ...body(...place([poly(folderShape, { closed: true })], 0.45, 16, 6.75)),
      ...body(...place([poly(folderShape, { closed: true })], 0.45, 16, 17.25)),
      poly([[4.5, 3], [4.5, 17.25, 1.5], [11.75, 17.25]]),
      line(4.5, 6.75, 11.75, 6.75),
    ],
  },
  'folder-x': { draw: [...folderBody(), ...xM(12, 13.5)] },
  'folder-zap': { tags: ['fast', 'flash'], draw: [...folderBody(), ...boltM(12, 13.25)] },
  'folder-zip': { tags: ['archive', 'compress'], draw: [...folderBody(), ...zipM(12, 10)] },
  folders: {
    draw: [
      ...body(poly([[6, 7.5, 2], [11.5, 7.5, 1], [13.5, 10, 1], [21.5, 10, 2.5], [21.5, 21, 2.5], [6, 21, 2.5]], { closed: true })),
      poly([[2.5, 17.5], [2.5, 3, 2], [7.5, 3, 1], [9.25, 5, 1], [17.5, 5, 2], [17.5, 7]]),
    ],
  },
  'library-big': {
    tags: ['books', 'shelf'],
    draw: [
      ...body(rect(2.5, 3.5, 4.5, 17, 1.5), rect(9.5, 3.5, 4, 17, 1.5), poly([[16, 6], [19, 5.25], [21.5, 19.75], [18.5, 20.5]], { closed: true, r: 1 })),
      line(2.5, 16, 7, 16),
      line(9.5, 8, 13.5, 8),
    ],
  },
  newspaper: {
    tags: ['news', 'article'],
    draw: [
      ...body(
        path('M7 18.5V5.5A2 2 0 0 1 9 3.5H19A2 2 0 0 1 21 5.5V18.5A2 2 0 0 1 19 20.5H5A2 2 0 0 0 7 18.5Z', {
          sharp: 'M7 20.5V3.5H21V20.5Z',
        }),
      ),
      path('M5 20.5A2 2 0 0 1 3 18.5V11A1.5 1.5 0 0 1 4.5 9.5H7', { sharp: 'M7 20.5H3V9.5H7' }),
      rect(10.5, 7, 7, 3.5, 1),
      line(10.5, 14, 17.5, 14),
      line(10.5, 17, 17.5, 17),
    ],
  },
  paperclip: {
    tags: ['attach'],
    draw: [path('M20 11.5L12.3 19.2A5 5 0 0 1 5.2 12.1L13 4.3A3.3 3.3 0 0 1 17.7 9L10.2 16.5A1.6 1.6 0 0 1 7.9 14.2L14.8 7.3')],
  },
  paste: {
    tags: ['clipboard'],
    draw: [
      poly([[14, 4.5], [18, 4.5, 2.5], [18, 9.5]]),
      poly([[7.5, 4.5], [3.5, 4.5, 2.5], [3.5, 20.5, 2.5], [10, 20.5]]),
      rect(7.5, 2.5, 6.5, 4, 1.25),
      ...body(rect(11.5, 11.5, 9.5, 10, 2)),
      line(14, 15, 18.5, 15),
      line(14, 18, 17, 18),
    ],
  },
  pen: { tags: ['edit', 'write'], draw: pen() },
  'pen-line': { tags: ['edit', 'write', 'sign'], draw: [...place(pen(), 0.82, 10.5, 10.5), line(12, 20.5, 20.5, 20.5)] },
  'pen-off': { tags: ['readonly'], draw: [...plate(poly(penShape, { closed: true })), ...edge(...cutOff(penShape, true)), slash()] },
  save: {
    draw: [
      ...body(poly([[3, 3, 3], [16.5, 3, 1], [21, 7.5, 1], [21, 21, 3], [3, 21, 3]], { closed: true })),
      poly([[7.5, 21], [7.5, 14.5, 1], [16.5, 14.5, 1], [16.5, 21]]),
      poly([[7.5, 3], [7.5, 7, 1], [13.5, 7]]),
    ],
  },
  'save-check': { draw: [...saveBase(), ...checkM(12, 14)] },
  'save-minus': { draw: [...saveBase(), ...minusM(12, 14)] },
  'save-off': {
    draw: [
      ...plate(poly(saveShape, { closed: true })),
      ...edge(...cutOff(saveShape, true)),
      ...cutOff([[7.5, 21], [7.5, 14.5, 1], [16.5, 14.5, 1], [16.5, 21]]),
      slash(),
    ],
  },
  'save-plus': { draw: [...saveBase(), ...plusM(12, 14)] },
  'save-x': { draw: [...saveBase(), ...xM(12, 14)] },
  scroll: {
    tags: ['paper', 'document'],
    draw: [
      ...body(
        path('M4.5 3.5H15.5A2 2 0 0 1 17.5 5.5V16.5H10.5V18.5A2 2 0 0 1 6.5 18.5V5.5A2 2 0 0 0 4.5 3.5Z', {
          sharp: 'M4.5 3.5H17.5V16.5H10.5V18.5A2 2 0 0 1 6.5 18.5V5.5A2 2 0 0 0 4.5 3.5Z',
        }),
      ),
      path('M8.5 20.5H19A2 2 0 0 0 21 18.5V16.5H10.5', { sharp: 'M8.5 20.5H21V16.5H10.5' }),
      path('M4.5 3.5A2 2 0 0 0 2.5 5.5V7.5H6.5'),
      line(9.5, 8, 14.5, 8),
      line(9.5, 12, 14.5, 12),
    ],
  },
  'square-pen': {
    tags: ['edit', 'compose'],
    draw: [
      poly([[11.5, 3.5], [3.5, 3.5, 3], [3.5, 20.5, 3], [20.5, 20.5, 3], [20.5, 12.5]]),
      ...body(poly([[17.5, 3, 1.2], [21, 6.5, 1.2], [12.5, 15, 0.5], [8.5, 15.5, 0.5], [9, 11.5, 0.5]], { closed: true })),
    ],
  },
  'file-up': { draw: [...page(), line(12, 18, 12, 11.5), poly([[9, 14.5], [12, 11.5], [15, 14.5]])] },
  'archive-restore': {
    tags: ['unarchive', 'recover'],
    draw: [...body(rect(2.5, 3.5, 19, 5, 2)), ...archiveCase(), ...arrowM(12, 14.75, 'up', 3, 2.5)],
  },
  'book-marked': {
    tags: ['bookmark', 'saved'],
    draw: [...bookBody(), poly([[9.5, 2.5], [9.5, 10.5], [11.75, 8.75], [14, 10.5], [14, 2.5]])],
  },
  'book-open-check': {
    tags: ['read', 'done'],
    draw: [
      ...body(poly(openBook, { closed: true })),
      line(12, 7, 12, 20.5),
      line(5.5, 10, 9, 10),
      line(5.5, 14, 9, 14),
      poly([[14.5, 11.75], [16, 13.25], [18.75, 10]]),
    ],
  },
  'file-archive': {
    tags: ['zip', 'compress'],
    draw: [...page(), rect(7.5, 11, 9, 3, 1), poly([[8.5, 14], [8.5, 18.5, 1], [15.5, 18.5, 1], [15.5, 14]]), line(11, 16.25, 13, 16.25)],
  },
  'file-input': {
    tags: ['import'],
    draw: [
      ...sheetPlate(),
      ...edge(poly([[4.5, 11], [4.5, 2.5, 2.5], [14, 2.5], [19.5, 8], [19.5, 21.5, 2.5], [4.5, 21.5, 2.5], [4.5, 19]])),
      fold(),
      line(2, 15, 12, 15),
      poly([[9, 12], [12, 15], [9, 18]]),
    ],
  },
  'file-json': {
    tags: ['code', 'data'],
    draw: [
      ...page(),
      path('M10 10.5C8.75 10.5 8.75 11.25 8.75 12.25V13.5C8.75 14.25 8.25 14.5 7.5 14.5C8.25 14.5 8.75 14.75 8.75 15.5V16.75C8.75 17.75 8.75 18.5 10 18.5'),
      path('M14 10.5C15.25 10.5 15.25 11.25 15.25 12.25V13.5C15.25 14.25 15.75 14.5 16.5 14.5C15.75 14.5 15.25 14.75 15.25 15.5V16.75C15.25 17.75 15.25 18.5 14 18.5'),
    ],
  },
  'file-music': {
    tags: ['song', 'audio'],
    draw: [...page(), circle(8.75, 17.25, 1.5), circle(14.25, 16.25, 1.5), poly([[10.25, 17.25], [10.25, 11.75, 0.5], [15.75, 10.75, 0.5], [15.75, 16.25]])],
  },
  'file-output': {
    tags: ['export'],
    draw: [
      ...sheetPlate(),
      ...edge(poly([[19.5, 19], [19.5, 21.5, 2.5], [4.5, 21.5, 2.5], [4.5, 2.5, 2.5], [14, 2.5], [19.5, 8], [19.5, 11]])),
      fold(),
      line(11, 15, 21.5, 15),
      poly([[18.5, 12], [21.5, 15], [18.5, 18]]),
    ],
  },
  'file-pen': { tags: ['edit'], draw: [...page(), ...detail(place(pen(), 0.55, 12, 14.75))] },
  'file-play': {
    tags: ['video', 'media'],
    draw: [...pageCut(), poly([[15, 13.5], [21.5, 17.5], [15, 21.5]], { closed: true, r: 1 })],
  },
  'file-stack': {
    tags: ['documents', 'pile'],
    draw: [
      ...body(poly([[16.5, 8, 0], [20, 11.5, 0], [20, 21.5, 2], [10, 21.5, 2], [10, 8, 2]], { closed: true })),
      poly([[16.5, 8], [16.5, 11.5, 1], [20, 11.5]]),
      poly([[7, 18.5], [7, 5, 2], [15, 5]]),
      poly([[4, 15.5], [4, 2, 2], [12, 2]]),
    ],
  },
  'file-warning': {
    tags: ['alert', 'caution'],
    draw: [...page(), poly([[12, 9.5], [17.25, 19], [6.75, 19]], { closed: true, r: 1 }), line(12, 13, 12, 14.75), dot(12, 16.9)],
  },
  'folder-git-2': {
    tags: ['repository', 'branch'],
    draw: [...folderBody(), circle(9, 16, 1.5), circle(15, 11.5, 1.5), path('M9 14.5V13.5A2 2 0 0 1 11 11.5H13.5')],
  },
  'folder-input': {
    tags: ['import'],
    draw: [
      ...plate(poly(folderShape, { closed: true })),
      ...edge(poly([[3, 10.5], [3, 4, 2], [9.5, 4, 1], [11.5, 6.5, 1], [21, 6.5, 2.5], [21, 20, 2.5], [3, 20, 2.5], [3, 16.5]])),
      line(2, 13.5, 12.5, 13.5),
      poly([[9.5, 10.5], [12.5, 13.5], [9.5, 16.5]]),
    ],
  },
  'folder-kanban': {
    tags: ['board', 'project'],
    draw: [...folderBody(), line(8, 10.5, 8, 16), line(12, 10.5, 12, 13.5), line(16, 10.5, 16, 15)],
  },
  'save-all': {
    tags: ['floppy', 'disk'],
    draw: [
      ...place(
        [
          ...body(poly(saveShape, { closed: true })),
          poly([[7.5, 21], [7.5, 14.5, 1], [16.5, 14.5, 1], [16.5, 21]]),
          poly([[7.5, 3], [7.5, 7, 1], [13.5, 7]]),
        ],
        0.8,
        13.75,
        13.75,
      ),
      poly([[3, 17.5], [3, 3, 2.5], [17.5, 3]]),
    ],
  },
  'scroll-text': {
    tags: ['paper', 'document'],
    draw: [
      ...body(
        path('M4.5 3.5H15.5A2 2 0 0 1 17.5 5.5V16.5H10.5V18.5A2 2 0 0 1 6.5 18.5V5.5A2 2 0 0 0 4.5 3.5Z', {
          sharp: 'M4.5 3.5H17.5V16.5H10.5V18.5A2 2 0 0 1 6.5 18.5V5.5A2 2 0 0 0 4.5 3.5Z',
        }),
      ),
      path('M8.5 20.5H19A2 2 0 0 0 21 18.5V16.5H10.5', { sharp: 'M8.5 20.5H21V16.5H10.5' }),
      path('M4.5 3.5A2 2 0 0 0 2.5 5.5V7.5H6.5'),
      line(9.5, 7, 14.5, 7),
      line(9.5, 10, 14.5, 10),
      line(9.5, 13, 12.5, 13),
    ],
  },
  'pen-tool': {
    tags: ['vector', 'bezier', 'draw'],
    draw: [
      ...body(
        poly([[3.5, 3.5, 0.5], [15, 6.5, 1.5], [17.5, 12, 0.5], [12, 17.5, 0.5], [6.5, 15, 1.5]], { closed: true }),
        poly([[17.5, 12, 0.5], [21, 15.5, 1], [15.5, 21, 1], [12, 17.5, 0.5]], { closed: true }),
      ),
      line(3.5, 3.5, 9.25, 9.25),
      circle(10.75, 10.75, 1.5),
    ],
  },
});
