import { body, circle, defineIcons, dot, line, path, poly, rect, type Point, type Prim } from '../core.ts';

const sheet: Point[] = [[14, 2.5, 0], [19.5, 8, 0], [19.5, 21.5, 2.5], [4.5, 21.5, 2.5], [4.5, 2.5, 2.5]];
const page = (): Prim[] => [...body(poly(sheet, { closed: true })), poly([[14, 2.5], [14, 8, 1.5], [19.5, 8]])];

const folderShape: Point[] = [[3, 4, 2], [9.5, 4, 1], [11.5, 6.5, 1], [21, 6.5, 2.5], [21, 20, 2.5], [3, 20, 2.5]];
const folderBody = (): Prim[] => body(poly(folderShape, { closed: true }));

export const files = defineIcons('files', {
  file: { tags: ['document'], draw: page() },
  'file-text': { tags: ['document'], draw: [...page(), line(8.5, 12.5, 15.5, 12.5), line(8.5, 16.5, 13, 16.5)] },
  'file-plus': { draw: [...page(), line(12, 11, 12, 17), line(9, 14, 15, 14)] },
  'file-up': { draw: [...page(), line(12, 18, 12, 11.5), poly([[9, 14.5], [12, 11.5], [15, 14.5]])] },
  'file-spreadsheet': { draw: [...page(), rect(8, 11.5, 8, 7, 1), line(8, 15, 16, 15), line(12, 11.5, 12, 18.5)] },
  folder: { draw: folderBody() },
  'folder-plus': { draw: [...folderBody(), line(12, 10.5, 12, 16.5), line(9, 13.5, 15, 13.5)] },
  'folder-open': {
    draw: [
      poly([[3, 20], [3, 4, 2], [9.5, 4, 1], [11.5, 6.5, 1], [17.5, 6.5, 2], [17.5, 10]]),
      ...body(poly([[6, 10, 1], [22, 10, 1], [19, 20, 1.5], [3, 20, 1.5]], { closed: true })),
    ],
  },
  image: {
    tags: ['photo', 'picture'],
    draw: [...body(rect(3, 3, 18, 18, 3)), circle(9, 9, 2), poly([[21, 15.5], [16, 10.5, 1.5], [5.5, 21]])],
  },
  'image-plus': {
    tags: ['generate image'],
    draw: [
      poly([[12.5, 3], [3, 3, 3], [3, 21, 3], [21, 21, 3], [21, 11.5]]),
      line(18.5, 2.5, 18.5, 8.5),
      line(15.5, 5.5, 21.5, 5.5),
      circle(8.5, 8.5, 1.75),
      poly([[21, 15.5], [16, 10.5, 1.5], [5.5, 21]]),
    ],
  },
  'hard-drive': {
    tags: ['storage'],
    draw: [
      ...body(rect(2.5, 12, 19, 8.5, 2.5)),
      poly([[3, 12.5], [5.6, 5.25, 1.5], [18.4, 5.25, 1.5], [21, 12.5]]),
      dot(6.5, 16.25),
      dot(9.5, 16.25),
    ],
  },
  paperclip: {
    tags: ['attach'],
    draw: [path('M20 11.5L12.3 19.2A5 5 0 0 1 5.2 12.1L13 4.3A3.3 3.3 0 0 1 17.7 9L10.2 16.5A1.6 1.6 0 0 1 7.9 14.2L14.8 7.3')],
  },
});
