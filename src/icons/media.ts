import { body, circle, defineIcons, line, path, poly, rect, type Point } from '../core.ts';

const speaker: Point[] = [[3, 9.5, 1], [7, 9.5, 0], [12, 5, 1], [12, 19, 1], [7, 14.5, 0], [3, 14.5, 1]];

export const media = defineIcons('media', {
  play: { draw: body(poly([[7, 4.5], [19.5, 12], [7, 19.5]], { closed: true, r: 2 })) },
  pause: { draw: body(rect(6, 4.5, 4, 15, 1.5), rect(14, 4.5, 4, 15, 1.5)) },
  square: { tags: ['stop'], draw: body(rect(4.5, 4.5, 15, 15, 3)) },
  video: {
    draw: [...body(rect(2.5, 6, 13, 12, 3)), poly([[15.5, 10.5], [21.5, 7], [21.5, 17], [15.5, 13.5]], { closed: true, r: 1 })],
  },
  film: {
    draw: [
      ...body(rect(3, 3, 18, 18, 3)),
      line(7.5, 3, 7.5, 21), line(16.5, 3, 16.5, 21), line(3, 12, 21, 12),
      line(3, 7.5, 7.5, 7.5), line(3, 16.5, 7.5, 16.5), line(16.5, 7.5, 21, 7.5), line(16.5, 16.5, 21, 16.5),
    ],
  },
  clapperboard: {
    draw: [
      ...body(rect(3, 10, 18, 11, 2.5)),
      poly([[3.4, 10], [2.9, 7.6, 1.2], [18.2, 3.7, 1.2], [19.4, 6.7]], { closed: true }),
      line(7.6, 6.45, 9.75, 9.1),
      line(12.6, 5.15, 14.75, 7.8),
    ],
  },
  camera: {
    tags: ['photo'],
    draw: [
      ...body(poly([[2.5, 7, 2.5], [7, 7, 0.5], [9, 4, 1], [15, 4, 1], [17, 7, 0.5], [21.5, 7, 2.5], [21.5, 20, 2.5], [2.5, 20, 2.5]], { closed: true })),
      circle(12, 13, 3.5),
    ],
  },
  music: {
    draw: [...body(circle(6.5, 17.5, 2.5), circle(17.5, 15.5, 2.5)), poly([[9, 17.5], [9, 5.5, 0.5], [20, 3.5, 0.5], [20, 15.5]]), line(9, 9.5, 20, 7.5)],
  },
  mic: {
    tags: ['voice', 'record'],
    draw: [...body(rect(8.5, 2.5, 7, 12, 3.5)), path('M5 11A7 7 0 0 0 19 11'), line(12, 18, 12, 21.5)],
  },
  volume: {
    tags: ['sound'],
    draw: [...body(poly(speaker, { closed: true })), path('M15.5 9A4 4 0 0 1 15.5 15'), path('M18.5 6A8 8 0 0 1 18.5 18')],
  },
  'volume-x': { tags: ['mute'], draw: [...body(poly(speaker, { closed: true })), line(16, 9.5, 21, 14.5), line(21, 9.5, 16, 14.5)] },
  eye: {
    tags: ['view', 'show'],
    draw: [...body(path('M2.5 12C4.6 7.6 8 5.5 12 5.5S19.4 7.6 21.5 12C19.4 16.4 16 18.5 12 18.5S4.6 16.4 2.5 12Z')), circle(12, 12, 3)],
  },
  'eye-off': {
    tags: ['hide'],
    draw: [
      ...body(path('M2.5 12C4.6 7.6 8 5.5 12 5.5S19.4 7.6 21.5 12C19.4 16.4 16 18.5 12 18.5S4.6 16.4 2.5 12Z')),
      circle(12, 12, 3),
      line(3.5, 3.5, 20.5, 20.5),
    ],
  },
});
