import { body, circle, defineIcons, dot, line, path, poly, radial, rect } from '../core.ts';

export const ui = defineIcons('interface', {
  settings: {
    tags: ['gear', 'preferences'],
    draw: [...body(poly(radial(12, 12, [9.75, 9.75, 7.25, 7.25], 8, -9), { closed: true, r: 0.9 })), circle(12, 12, 3)],
  },
  'sliders-horizontal': {
    tags: ['adjust'],
    draw: [
      line(3.5, 6, 10.5, 6), line(15.5, 6, 20.5, 6), ...body(circle(13, 6, 2.5)),
      line(3.5, 12, 5.5, 12), line(10.5, 12, 20.5, 12), ...body(circle(8, 12, 2.5)),
      line(3.5, 18, 13.5, 18), line(18.5, 18, 20.5, 18), ...body(circle(16, 18, 2.5)),
    ],
  },
  'layout-grid': {
    draw: body(rect(3, 3, 7.5, 7.5, 2), rect(13.5, 3, 7.5, 7.5, 2), rect(3, 13.5, 7.5, 7.5, 2), rect(13.5, 13.5, 7.5, 7.5, 2)),
  },
  'layout-template': { draw: body(rect(3, 3, 18, 7.5, 2), rect(3, 13.5, 9, 7.5, 2), rect(15, 13.5, 6, 7.5, 2)) },
  'panel-left': { tags: ['sidebar'], draw: [...body(rect(3, 3, 18, 18, 3)), line(9, 3, 9, 21)] },
  layers: {
    draw: [
      ...body(poly([[12, 3], [21, 8], [12, 13], [3, 8]], { closed: true, r: 0.75 })),
      poly([[3, 12], [12, 17, 0.75], [21, 12]]),
      poly([[3, 16], [12, 21, 0.75], [21, 16]]),
    ],
  },
  blocks: {
    tags: ['apps', 'integrations'],
    draw: body(
      rect(3, 3, 8, 8, 2),
      rect(3, 13, 8, 8, 2),
      rect(13, 13, 8, 8, 2),
      poly([[17, 2.25], [21.75, 7], [17, 11.75], [12.25, 7]], { closed: true, r: 1.25 }),
    ),
  },
  list: {
    draw: [line(9, 6, 20.5, 6), line(9, 12, 20.5, 12), line(9, 18, 20.5, 18), dot(4.25, 6), dot(4.25, 12), dot(4.25, 18)],
  },
  'square-terminal': {
    tags: ['console'],
    draw: [...body(rect(3, 3, 18, 18, 3)), poly([[7.5, 9], [10.5, 12], [7.5, 15]]), line(12.5, 15, 16.5, 15)],
  },
  terminal: { draw: [poly([[4, 7], [9, 12], [4, 17]]), line(12, 17, 20, 17)] },
  code: { draw: [poly([[8, 7], [3, 12], [8, 17]]), poly([[16, 7], [21, 12], [16, 17]]), line(14, 4.5, 10, 19.5)] },
  workflow: {
    draw: [...body(rect(3, 3, 7, 7, 2), rect(14, 14, 7, 7, 2)), poly([[6.5, 10], [6.5, 17.5, 2.5], [14, 17.5]])],
  },
  type: {
    tags: ['text', 'font'],
    draw: [poly([[4.5, 7], [4.5, 4], [19.5, 4], [19.5, 7]]), line(12, 4, 12, 20), line(9, 20, 15, 20)],
  },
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
  'calendar-days': {
    draw: [
      ...body(rect(3, 4.5, 18, 16.5, 3)),
      line(8, 2.5, 8, 6.5), line(16, 2.5, 16, 6.5), line(3, 10, 21, 10),
      dot(8, 14), dot(12, 14), dot(16, 14), dot(8, 17.5), dot(12, 17.5), dot(16, 17.5),
    ],
  },
  calendar: { draw: [...body(rect(3, 4.5, 18, 16.5, 3)), line(8, 2.5, 8, 6.5), line(16, 2.5, 16, 6.5), line(3, 10, 21, 10)] },
  'calendar-clock': {
    draw: [
      poly([[11, 21], [3, 21, 3], [3, 4.5, 3], [21, 4.5, 3], [21, 10.5]]),
      line(8, 2.5, 8, 6.5), line(16, 2.5, 16, 6.5), line(3, 10, 11, 10),
      ...body(circle(17, 17, 4.75)),
      poly([[17, 14.75], [17, 17], [18.75, 18]]),
    ],
  },
  clock: { tags: ['time'], draw: [...body(circle(12, 12, 9.5)), poly([[12, 7], [12, 12], [15.5, 14]])] },
  history: {
    draw: [
      path('M3.5 12A8.5 8.5 0 1 0 6 6L3.5 8.5'),
      poly([[3.5, 3.5], [3.5, 8.5], [8.5, 8.5]]),
      poly([[12, 7.5], [12, 12], [15, 14]]),
    ],
  },
});
