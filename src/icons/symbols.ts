import { body, circle, defineIcons, dot, line, path, poly } from '../core.ts';

const ring = () => body(circle(12, 12, 9.5));
const humps = (tail: string) => [
  path('M3.5 7A1.75 1.75 0 0 1 6.75 8V18'),
  path('M6.75 9A2.75 2.75 0 0 1 12.25 9V18'),
  path(`M12.25 9A2.75 2.75 0 0 1 17.75 9${tail}`),
];

export const symbols = defineIcons('symbols', {
  peace: { tags: ['peace sign', 'calm'], draw: [...ring(), line(12, 2.5, 12, 21.5), line(12, 12, 5.3, 18.7), line(12, 12, 18.7, 18.7)] },
  'yin-yang': {
    tags: ['balance', 'harmony'],
    draw: [
      ...body(path('M12 2.5A9.5 9.5 0 0 1 12 21.5A4.75 4.75 0 0 1 12 12A4.75 4.75 0 0 0 12 2.5Z')),
      path('M12 2.5A9.5 9.5 0 0 0 12 21.5'),
      circle(12, 7.25, 1),
      circle(12, 16.75, 1),
    ],
  },
  'zodiac-aries': {
    tags: ['horoscope', 'astrology'],
    draw: [path('M12 20.5V8.5A4 4 0 0 0 4 8.5A4 4 0 0 0 5.2 11.3'), path('M12 8.5A4 4 0 0 1 20 8.5A4 4 0 0 1 18.8 11.3')],
  },
  'zodiac-taurus': {
    tags: ['horoscope', 'astrology'],
    draw: [circle(12, 15, 5.5), path('M4 3.5A8.25 8.25 0 0 0 20 3.5')],
  },
  'zodiac-gemini': {
    tags: ['horoscope', 'astrology'],
    draw: [path('M4.5 4.5Q12 7.5 19.5 4.5'), path('M4.5 19.5Q12 16.5 19.5 19.5'), line(8.5, 6.1, 8.5, 17.9), line(15.5, 6.1, 15.5, 17.9)],
  },
  'zodiac-cancer': {
    tags: ['horoscope', 'astrology'],
    draw: [circle(7, 10, 2.75), path('M7 7.25C11.5 4.25 17 4.75 20.5 8.5'), circle(17, 14, 2.75), path('M17 16.75C12.5 19.75 7 19.25 3.5 15.5')],
  },
  'zodiac-leo': {
    tags: ['horoscope', 'astrology'],
    draw: [circle(7.5, 15, 3), path('M10.5 15V9A4.5 4.5 0 0 1 19.5 9C19.5 12.5 16 14.5 16 17.5A2.5 2.5 0 0 0 20.5 19')],
  },
  'zodiac-virgo': {
    tags: ['horoscope', 'astrology'],
    draw: [...humps('V14.5A3 3 0 0 0 20.75 17.5'), path('M20.75 11.5C20.75 16 18.5 19.5 14.5 21')],
  },
  'zodiac-libra': {
    tags: ['horoscope', 'astrology'],
    draw: [path('M4 15.5H8.5A4.5 4.5 0 1 1 15.5 15.5H20'), line(4, 19.5, 20, 19.5)],
  },
  'zodiac-scorpio': {
    tags: ['horoscope', 'astrology'],
    draw: [...humps('V16.5A2 2 0 0 0 19.75 18.5H21'), poly([[19.25, 16.25], [21.5, 18.5], [19.25, 20.75]])],
  },
  'zodiac-sagittarius': {
    tags: ['horoscope', 'astrology'],
    draw: [line(4, 20, 19.5, 4.5), poly([[12.5, 4], [20, 4], [20, 11.5]]), line(6.5, 10.5, 13.5, 17.5)],
  },
  'zodiac-capricorn': {
    tags: ['horoscope', 'astrology'],
    draw: [path('M3.5 5.5C5.5 5.5 7 7 7 9.5V17.5M7 10.5C7 7.5 8.5 5.5 10.75 5.5S14.5 7.5 14.5 10.5V16A3 3 0 1 0 17.5 13C19.5 13 20.5 14.5 20.5 16.5C20.5 19.5 18 21 15 20.5')],
  },
  'zodiac-aquarius': {
    tags: ['horoscope', 'astrology'],
    draw: [
      poly([[3.5, 10], [6.33, 7], [9.17, 10], [12, 7], [14.83, 10], [17.67, 7], [20.5, 10]], { r: 0.5 }),
      poly([[3.5, 17], [6.33, 14], [9.17, 17], [12, 14], [14.83, 17], [17.67, 14], [20.5, 17]], { r: 0.5 }),
    ],
  },
  'zodiac-pisces': {
    tags: ['horoscope', 'astrology'],
    draw: [path('M5 3.5A11 11 0 0 1 5 20.5'), path('M19 3.5A11 11 0 0 0 19 20.5'), line(4, 12, 20, 12)],
  },
  'alert-triangle': {
    tags: ['warning'],
    draw: [...body(poly([[12, 3], [21.5, 20], [2.5, 20]], { closed: true, r: 2.5 })), line(12, 9.5, 12, 13.5), dot(12, 16.75)],
  },
  'alert-circle': { tags: ['error'], draw: [...ring(), line(12, 7.5, 12, 12.5), dot(12, 16)] },
  'help-circle': {
    tags: ['question'],
    draw: [...ring(), path('M9.4 9.4A2.75 2.75 0 0 1 14.75 10.2C14.75 12 12 12.4 12 14.2'), dot(12, 17)],
  },
  'check-circle': { tags: ['success'], draw: [...ring(), poly([[8, 12.25], [10.75, 15], [16, 9.25]])] },
  'x-circle': { draw: [...ring(), line(9, 9, 15, 15), line(15, 9, 9, 15)] },
});
