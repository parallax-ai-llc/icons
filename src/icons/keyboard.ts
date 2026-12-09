import { body, defineIcons, line, path, poly } from '../core.ts';

export const keyboard = defineIcons('keyboard', {
  alt: { tags: ['key', 'modifier'], draw: [poly([[3.5, 18], [8.5, 18], [15.5, 6], [20.5, 6]]), line(14.5, 18, 20.5, 18)] },
  command: {
    tags: ['cmd', 'mac', 'shortcut'],
    draw: [path('M9 18V6A3 3 0 1 0 6 9H18A3 3 0 1 0 15 6V18A3 3 0 1 0 18 15H6A3 3 0 1 0 9 18Z')],
  },
  'delete-forward': {
    tags: ['key', 'del'],
    draw: [
      ...body(poly([[3, 5, 2.5], [15, 5, 1], [21.5, 12, 1], [15, 19, 1], [3, 19, 2.5]], { closed: true })),
      line(8, 9.5, 12.5, 14),
      line(12.5, 9.5, 8, 14),
    ],
  },
  escape: {
    tags: ['esc', 'key'],
    draw: [path('M11.6 5.1A8 8 0 1 1 5.1 11.6'), line(11, 11, 4, 4), poly([[4, 8.5], [4, 4], [8.5, 4]])],
  },
  option: { tags: ['key', 'modifier', 'mac'], draw: [poly([[3.5, 6], [8.5, 6], [15.5, 18], [20.5, 18]]), line(14.5, 6, 20.5, 6)] },
  space: { tags: ['key', 'spacebar'], draw: [poly([[4, 10], [4, 15, 1.5], [20, 15, 1.5], [20, 10]])] },
});
