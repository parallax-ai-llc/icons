import { body, circle, defineIcons, dot, line, path, poly, radial } from '../core.ts';

const ring = () => body(circle(12, 12, 9.5));
const shield = () =>
  body(path('M12 2.5L19.5 5.25V11C19.5 15.75 16.5 19.5 12 21.5C7.5 19.5 4.5 15.75 4.5 11V5.25Z'));

export const status = defineIcons('status', {
  'alert-triangle': {
    tags: ['warning'],
    draw: [...body(poly([[12, 3], [21.5, 20], [2.5, 20]], { closed: true, r: 2.5 })), line(12, 9.5, 12, 13.5), dot(12, 16.75)],
  },
  'alert-circle': { tags: ['error'], draw: [...ring(), line(12, 7.5, 12, 12.5), dot(12, 16)] },
  info: { draw: [...ring(), line(12, 11, 12, 16.5), dot(12, 7.75)] },
  'help-circle': {
    tags: ['question'],
    draw: [...ring(), path('M9.4 9.4A2.75 2.75 0 0 1 14.75 10.2C14.75 12 12 12.4 12 14.2'), dot(12, 17)],
  },
  'check-circle': { tags: ['success'], draw: [...ring(), poly([[8, 12.25], [10.75, 15], [16, 9.25]])] },
  'x-circle': { draw: [...ring(), line(9, 9, 15, 15), line(15, 9, 9, 15)] },
  ban: { tags: ['block'], draw: [...ring(), line(5.3, 5.3, 18.7, 18.7)] },
  'shield-check': { tags: ['security'], draw: [...shield(), poly([[8.75, 12], [11, 14.25], [15.25, 9.5]])] },
  'shield-alert': { draw: [...shield(), line(12, 8, 12, 12), dot(12, 15.25)] },
  'shield-off': { draw: [...shield(), line(3.5, 3.5, 20.5, 20.5)] },
  'badge-check': {
    tags: ['verified'],
    draw: [...body(poly(radial(12, 12, [9.75, 8], 8), { closed: true, r: 1.25 })), poly([[8.25, 12.25], [10.75, 14.75], [15.75, 9.5]])],
  },
  activity: { tags: ['pulse'], draw: [poly([[2.5, 12], [6.5, 12], [9, 5], [15, 19], [17.5, 12], [21.5, 12]], { r: 0.75 })] },
  'audio-lines': {
    draw: [line(4, 10, 4, 14), line(8, 7, 8, 17), line(12, 3.5, 12, 20.5), line(16, 6, 16, 18), line(20, 10, 20, 14)],
  },
  gauge: { draw: [path('M4.6 18.5A9 9 0 1 1 19.4 18.5'), line(12, 14, 16, 9.5), dot(12, 14)] },
});
