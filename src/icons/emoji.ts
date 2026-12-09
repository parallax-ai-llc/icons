import { body, circle, dcos, defineIcons, dot, dsin, line, path, poly, radial, type Prim } from '../core.ts';

const f = (n: number) => Math.round(n * 1000) / 1000;

const FACE = circle(12, 12, 9.5, 'body');
const EYES: Prim[] = [dot(9, 9.5), dot(15, 9.5)];
const SMILE = path('M8 14.5C9 16 10.4 16.75 12 16.75S15 16 16 14.5');
const GRIN = path('M7.5 13.5H16.5A4.5 4.5 0 0 1 7.5 13.5Z');
const HAPPY_EYES: Prim[] = [path('M7.5 10A1.5 1.5 0 0 1 10.5 10'), path('M13.5 10A1.5 1.5 0 0 1 16.5 10')];

/** A heart small enough to close into a solid shape at 24px, with a notch that stays open. */
function heartEye(x: number, y: number): Prim {
  const X = (d: number) => f(x + d);
  const Y = (d: number) => f(y + d);
  return path(
    `M${X(0)} ${Y(1.5)}L${X(-1.55)} ${Y(-0.2)}A0.9 0.9 0 1 1 ${X(0)} ${Y(-0.6)}A0.9 0.9 0 1 1 ${X(1.55)} ${Y(-0.2)}Z`,
  );
}

function face(...features: Prim[]): Prim[] {
  return [FACE, ...features];
}

function rot(x: number, y: number, deg: number): string {
  const a = (deg * Math.PI) / 180;
  const dx = x - 12;
  const dy = y - 12;
  return `${f(12 + dx * dcos(a) - dy * dsin(a))} ${f(12 + dx * dsin(a) + dy * dcos(a))}`;
}

function tilted(deg: number): Prim[] {
  return [
    FACE,
    path(`M${rot(7.5, 10, deg)}A1.5 1.5 0 0 1 ${rot(10.5, 10, deg)}`),
    path(`M${rot(13.5, 10, deg)}A1.5 1.5 0 0 1 ${rot(16.5, 10, deg)}`),
    path(`M${rot(7.5, 13.5, deg)}L${rot(16.5, 13.5, deg)}A4.5 4.5 0 0 1 ${rot(7.5, 13.5, deg)}Z`),
  ];
}

function tear(x: number, y: number): Prim {
  const X = (d: number) => f(x + d);
  const Y = (d: number) => f(y + d);
  return path(`M${X(0)} ${Y(0)}C${X(0)} ${Y(0)} ${X(-1.25)} ${Y(1.5)} ${X(-1.25)} ${Y(2.25)}A1.25 1.25 0 0 0 ${X(1.25)} ${Y(2.25)}C${X(1.25)} ${Y(1.5)} ${X(0)} ${Y(0)} ${X(0)} ${Y(0)}Z`);
}

export const emoji = defineIcons('emoji', {
  alien: {
    tags: ['ufo', 'extraterrestrial'],
    draw: [
      ...body(path('M12 2.5C6.5 2.5 4 6.5 4 10.5C4 15.5 8.5 21.5 12 21.5S20 15.5 20 10.5C20 6.5 17.5 2.5 12 2.5Z')),
      path('M6.5 10.5C8.5 10.5 10.5 12 10.5 14C8.5 14 6.5 12.5 6.5 10.5Z'),
      path('M17.5 10.5C15.5 10.5 13.5 12 13.5 14C15.5 14 17.5 12.5 17.5 10.5Z'),
      line(11, 17.5, 13, 17.5),
    ],
  },
  'face-angry': {
    tags: ['mad', 'upset'],
    draw: face(
      dot(9, 10.75),
      dot(15, 10.75),
      line(7, 7, 10.5, 8.25),
      line(17, 7, 13.5, 8.25),
      path('M8 17C9 15.5 10.4 14.75 12 14.75S15 15.5 16 17'),
    ),
  },
  'face-expressionless': {
    tags: ['blank', 'meh'],
    draw: face(line(7.5, 9.5, 10.5, 9.5), line(13.5, 9.5, 16.5, 9.5), line(8.5, 15.5, 15.5, 15.5)),
  },
  'face-frown': {
    tags: ['sad', 'unhappy'],
    draw: face(...EYES, path('M8 16.75C9 15.25 10.4 14.5 12 14.5S15 15.25 16 16.75')),
  },
  'face-frustrated': {
    tags: ['annoyed', 'stressed'],
    draw: face(
      line(7.5, 9, 10.5, 10),
      line(16.5, 9, 13.5, 10),
      poly([[7.5, 16.25], [9.75, 14.5], [12, 16.25], [14.25, 14.5], [16.5, 16.25]]),
    ),
  },
  'face-heart-eyes': {
    tags: ['love', 'crush'],
    draw: face(heartEye(8.75, 9.75), heartEye(15.25, 9.75), SMILE),
  },
  'face-kiss': {
    tags: ['love', 'smooch'],
    draw: face(...EYES, path('M11 13.25C13.25 13.25 13.25 15.25 11.5 15.5C13.25 15.75 13.25 17.75 11 17.75')),
  },
  'face-laugh': { tags: ['happy', 'joy', 'lol'], draw: face(...HAPPY_EYES, GRIN) },
  'face-neutral': { tags: ['meh', 'okay'], draw: face(...EYES, line(8.5, 15.5, 15.5, 15.5)) },
  'face-rofl': { tags: ['laugh', 'lol', 'funny'], draw: tilted(-25) },
  'face-smile': {
    tags: ['happy', 'emotion'],
    draw: face(line(9, 8.5, 9, 10.5), line(15, 8.5, 15, 10.5), path('M7.5 14C8.75 16 10.25 17 12 17S15.25 16 16.5 14')),
  },
  'face-smile-plus': {
    tags: ['reaction', 'add', 'emoji'],
    draw: [
      ...body(path('M21.17 14.5A9.5 9.5 0 1 0 14.5 21.17A5 5 0 0 1 21.17 14.5Z')),
      SMILE,
      ...EYES,
      line(19, 16.25, 19, 21.75),
      line(16.25, 19, 21.75, 19),
    ],
  },
  'face-squint': {
    tags: ['laugh', 'xd'],
    draw: face(poly([[7.5, 8], [10.25, 9.75], [7.5, 11.5]]), poly([[16.5, 8], [13.75, 9.75], [16.5, 11.5]]), GRIN),
  },
  'face-star-eyes': {
    tags: ['excited', 'amazed', 'wow'],
    draw: face(
      poly(radial(8.75, 9.75, [2.5, 0.95], 5), { closed: true }),
      poly(radial(15.25, 9.75, [2.5, 0.95], 5), { closed: true }),
      GRIN,
    ),
  },
  'face-sunglasses': {
    tags: ['cool', 'shades'],
    draw: face(
      line(3, 9, 21, 9),
      path('M5.5 9V10.5A2.75 2.75 0 0 0 11 10.5V9'),
      path('M13 9V10.5A2.75 2.75 0 0 0 18.5 10.5V9'),
      path('M9 16C10.5 17 13.5 17 15.5 15.25'),
    ),
  },
  'face-tears-joy': {
    tags: ['laugh', 'lol', 'crying'],
    draw: face(
      path('M7.5 9.25A1.5 1.5 0 0 1 10.5 9.25'),
      path('M13.5 9.25A1.5 1.5 0 0 1 16.5 9.25'),
      path('M9 13.5H15A3 3 0 0 1 9 13.5Z'),
      tear(5.5, 11.75),
      tear(18.5, 11.75),
    ),
  },
  'face-tongue': {
    tags: ['silly', 'playful'],
    draw: face(...EYES, line(8, 14, 16, 14), path('M10 14V15.5A2 2 0 0 0 14 15.5V14')),
  },
  ghost: {
    tags: ['halloween', 'spooky'],
    draw: [
      ...body(path('M5 21.5V10A7 7 0 0 1 19 10V21.5L16.67 19.5L14.33 21.5L12 19.5L9.67 21.5L7.33 19.5Z')),
      dot(9.5, 10),
      dot(14.5, 10),
    ],
  },
  'party-popper': {
    tags: ['celebrate', 'confetti', 'party'],
    draw: [
      ...body(poly([[3, 21], [7, 8.5], [15.5, 17]], { closed: true, r: 1 })),
      path('M13 9.5C14 8 15.5 8.5 16.5 7'),
      line(12.5, 3, 12, 5.5),
      line(19, 11.5, 21.5, 11),
      dot(17.5, 3.5),
      dot(20.5, 7),
      dot(20.5, 16),
    ],
  },
  'thumbs-down': {
    tags: ['dislike', 'bad'],
    draw: [
      ...body(
        path('M6.5 13.5L10 20.5A2.25 2.25 0 0 0 13.75 18.5L13 14.5H18.5A2.5 2.5 0 0 0 21 11.75L19.75 5A2.5 2.5 0 0 0 17.25 3H6.5Z'),
        poly([[2.5, 3, 1], [6.5, 3], [6.5, 14], [2.5, 14, 1]], { closed: true }),
      ),
    ],
  },
  'thumbs-up': {
    tags: ['like', 'good', 'approve'],
    draw: [
      ...body(
        path('M6.5 10.5L10 3.5A2.25 2.25 0 0 1 13.75 5.5L13 9.5H18.5A2.5 2.5 0 0 1 21 12.25L19.75 19A2.5 2.5 0 0 1 17.25 21H6.5Z'),
        poly([[2.5, 10, 1], [6.5, 10], [6.5, 21], [2.5, 21, 1]], { closed: true }),
      ),
    ],
  },
  smile: {
    draw: [...body(circle(12, 12, 9.5)), path('M8 14.5C9 16 10.4 16.75 12 16.75S15 16 16 14.5'), dot(9, 9.5), dot(15, 9.5)],
  },
});
