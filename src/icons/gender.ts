import { body, circle, defineIcons, line, poly } from '../core.ts';

export const gender = defineIcons('gender', {
  mars: {
    tags: ['male', 'man'],
    draw: [...body(circle(9.5, 14.5, 6)), line(15, 9, 20.5, 3.5), poly([[14.5, 3.5], [20.5, 3.5], [20.5, 9.5]])],
  },
  venus: {
    tags: ['female', 'woman'],
    draw: [...body(circle(12, 8.5, 6)), line(12, 16.25, 12, 21.75), line(8.5, 19, 15.5, 19)],
  },
});
