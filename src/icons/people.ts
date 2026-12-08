import { body, circle, defineIcons, dot, line, path, poly, rect } from '../core.ts';

export const people = defineIcons('people', {
  user: {
    tags: ['account', 'profile'],
    draw: [...body(circle(12, 7.5, 4)), path('M4.5 20.5V19.5A5 5 0 0 1 9.5 14.5H14.5A5 5 0 0 1 19.5 19.5V20.5')],
  },
  'user-plus': {
    draw: [
      ...body(circle(9.5, 7.5, 4)),
      path('M2.5 20.5V19.5A5 5 0 0 1 7.5 14.5H11.5A5 5 0 0 1 16.5 19.5V20.5'),
      line(19, 8, 19, 14),
      line(16, 11, 22, 11),
    ],
  },
  users: {
    tags: ['team', 'members'],
    draw: [
      ...body(circle(9, 8, 3.75)),
      path('M2.5 20V19A5 5 0 0 1 7.5 14H10.5A5 5 0 0 1 15.5 19V20'),
      path('M16 4.5A3.6 3.6 0 0 1 16 11.5'),
      path('M18 14.1A4.5 4.5 0 0 1 21.5 18.5V20'),
    ],
  },
  smile: {
    draw: [...body(circle(12, 12, 9.5)), path('M8 14.5C9 16 10.4 16.75 12 16.75S15 16 16 14.5'), dot(9, 9.5), dot(15, 9.5)],
  },
  bot: {
    tags: ['ai', 'assistant', 'agent'],
    draw: [
      ...body(rect(4, 8, 16, 12.5, 3.5)),
      line(12, 8, 12, 5),
      dot(12, 3.75),
      line(9, 12.75, 9, 14.75),
      line(15, 12.75, 15, 14.75),
      line(2, 12.5, 2, 15.5),
      line(22, 12.5, 22, 15.5),
    ],
  },
  'message-circle': { tags: ['chat', 'comment'], draw: body(path('M3.5 20.5L4.75 16.4A8.5 8.5 0 1 1 7.6 19.3Z')) },
  'message-square': {
    tags: ['chat', 'comment'],
    draw: body(poly([[3, 4, 3], [21, 4, 3], [21, 17, 3], [8, 17, 0.5], [3, 21, 0.5]], { closed: true })),
  },
  mail: { tags: ['email'], draw: [...body(rect(2.5, 4.5, 19, 15, 3)), poly([[3.5, 7.5], [12, 13, 1], [20.5, 7.5]])] },
  'at-sign': { draw: [...body(circle(12, 12, 3.5)), path('M15.5 8.5V13.25A2.6 2.6 0 0 0 21 12.5V12A9 9 0 1 0 17.4 19.2')] },
});
