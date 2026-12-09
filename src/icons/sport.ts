import { body, circle, dcos, defineIcons, dhypot, dsin, edge, line, path, plate, poly, radial, rect, type Point, type Prim } from '../core.ts';

const f = (n: number) => Math.round(n * 1000) / 1000;

const BALL = circle(12, 12, 9.5, 'body');

type C = [number, number, number];

function meet(a: C, b: C, from: [number, number]): [number, number] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = dhypot(dx, dy);
  const l = (a[2] * a[2] - b[2] * b[2] + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a[2] * a[2] - l * l));
  const mx = a[0] + (dx * l) / d;
  const my = a[1] + (dy * l) / d;
  const p1: [number, number] = [mx + (dy * h) / d, my - (dx * h) / d];
  const p2: [number, number] = [mx - (dy * h) / d, my + (dx * h) / d];
  const far = (p: [number, number]) => dhypot(p[0] - from[0], p[1] - from[1]);
  return far(p1) > far(p2) ? p1 : p2;
}

function onCircle(c: C, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [c[0] + c[2] * dcos(a), c[1] + c[2] * dsin(a)];
}

function clubPath(): string {
  const top: C = [12, 7.5, 4];
  const left: C = [7.5, 13.25, 4];
  const right: C = [16.5, 13.25, 4];
  const mid: [number, number] = [12, 12];
  const p1 = meet(top, left, mid);
  const p2 = meet(top, right, mid);
  const p3 = onCircle(right, 145);
  const p4 = onCircle(left, 35);
  const r = 4;
  return (
    `M${f(p1[0])} ${f(p1[1])}A${r} ${r} 0 1 1 ${f(p2[0])} ${f(p2[1])}` +
    `A${r} ${r} 0 1 1 ${f(p3[0])} ${f(p3[1])}L14.5 21H9.5L${f(p4[0])} ${f(p4[1])}` +
    `A${r} ${r} 0 1 1 ${f(p1[0])} ${f(p1[1])}Z`
  );
}

function sword(flip = false, w = 1.06): Prim[] {
  const X = (x: number) => (flip ? 24 - x : x);
  return [
    ...body(poly([[X(9 - w), 15 - w], [X(19 - w), 5 - w], [X(20.5), 3.5], [X(19 + w), 5 + w], [X(9 + w), 15 + w]], { closed: true, r: 0.5 })),
    line(X(6), 13, X(11), 18),
    line(X(7.5), 16.5, X(4), 20),
  ];
}

const PODIUM_LEFT: [number, number][] = [[2.5, 21], [2.5, 14], [8.5, 14], [8.5, 21]];
const PODIUM_MID: [number, number][] = [[8.5, 21], [8.5, 11], [15.5, 11], [15.5, 21]];
const PODIUM_RIGHT: [number, number][] = [[15.5, 21], [15.5, 16.5], [21.5, 16.5], [21.5, 21]];

function podium(place: 0 | 1 | 2 | 3): Prim[] {
  if (place === 0) {
    return [
      ...body(poly([[2.5, 21], [2.5, 14, 1], [8.5, 14], [8.5, 11, 1], [15.5, 11, 1], [15.5, 16.5], [21.5, 16.5, 1], [21.5, 21]], { closed: true })),
      line(8.5, 14, 8.5, 21),
      line(15.5, 16.5, 15.5, 21),
    ];
  }
  const blocks = [PODIUM_MID, PODIUM_LEFT, PODIUM_RIGHT];
  const out: Prim[] = [];
  blocks.forEach((b, i) => {
    const pts: Point[] = b.map(([x, y], k) => (k === 1 || k === 2 ? [x, y, 1] : [x, y]));
    const role = place === i + 1 ? 'body' : 'detail';
    out.push(poly(pts, { closed: true, role }));
  });
  if (place === 1) out.push(poly([[10.5, 4.5], [12.5, 3], [12.5, 8.5]]));
  if (place === 2) out.push(path('M3.75 7.5A1.75 1.75 0 0 1 7.25 7.5C7.25 9.25 3.75 10 3.75 11.5H7.25'));
  if (place === 3) out.push(path('M17 7.75H20.5L18.4 10.25A1.9 1.9 0 1 1 16.9 13.25'));
  return out;
}

export const sport = defineIcons('sport', {
  'american-football': {
    tags: ['rugby', 'nfl'],
    draw: [
      ...body(path('M4 20A15 15 0 0 1 20 4A15 15 0 0 1 4 20Z')),
      line(9.5, 14.5, 14.5, 9.5),
      line(9.9, 12.4, 11.6, 14.1),
      line(12.4, 9.9, 14.1, 11.6),
    ],
  },
  award: {
    tags: ['medal', 'prize', 'badge'],
    draw: [...body(circle(12, 9, 6)), poly([[8.5, 13.9], [7, 21.5], [12, 19, 0.5], [17, 21.5], [15.5, 13.9]])],
  },
  baseball: {
    draw: [BALL, path('M6 4.6C8.6 8 8.6 16 6 19.4'), path('M18 4.6C15.4 8 15.4 16 18 19.4')],
  },
  basketball: {
    draw: [
      BALL,
      line(2.5, 12, 21.5, 12),
      line(12, 2.5, 12, 21.5),
      path('M5.3 5.3C8.3 8.6 8.3 15.4 5.3 18.7'),
      path('M18.7 5.3C15.7 8.6 15.7 15.4 18.7 18.7'),
    ],
  },
  'bowling-ball': {
    draw: [BALL, circle(8, 10, 1), circle(12, 7, 1), circle(13, 11.5, 1)],
  },
  'chess-rook': {
    tags: ['castle', 'strategy', 'game'],
    draw: [
      ...body(
        poly(
          [
            [5.5, 3.5, 0.75], [8, 3.5, 0.5], [8, 6, 0.5], [10.75, 6, 0.5], [10.75, 3.5, 0.5], [13.25, 3.5, 0.5],
            [13.25, 6, 0.5], [16, 6, 0.5], [16, 3.5, 0.5], [18.5, 3.5, 0.75], [18.5, 8.5, 1], [16, 10.5, 0.5],
            [16.5, 17, 0.5], [19, 18.5, 1], [19, 21, 0.75], [5, 21, 0.75], [5, 18.5, 1], [7.5, 17, 0.5],
            [8, 10.5, 0.5], [5.5, 8.5, 1],
          ],
          { closed: true },
        ),
      ),
    ],
  },
  club: { tags: ['cards', 'suit', 'poker'], draw: body(path(clubPath())) },
  'cricket-bat': {
    draw: [
      ...body(poly([[3, 17.5], [12.5, 8], [16, 11.5], [6.5, 21]], { closed: true, r: 1.25 })),
      line(14.25, 9.75, 20, 4),
      circle(18, 18.5, 2),
    ],
  },
  crown: {
    tags: ['premium', 'upgrade', 'plan'],
    draw: [
      ...body(poly([[3.5, 7.5], [8, 12], [12, 4.5], [16, 12], [20.5, 7.5], [19, 18], [5, 18]], { closed: true, r: 1 })),
      line(6, 21, 18, 21),
    ],
  },
  dumbbell: {
    tags: ['gym', 'fitness', 'workout'],
    draw: [
      ...body(rect(5.5, 5.5, 3.5, 13, 1.25), rect(15, 5.5, 3.5, 13, 1.25)),
      line(9, 12, 15, 12),
      line(3, 9, 3, 15),
      line(21, 9, 21, 15),
      line(3, 12, 5.5, 12),
      line(18.5, 12, 21, 12),
    ],
  },
  'flag-chequered': {
    tags: ['finish', 'race'],
    draw: [
      ...body(
        poly([[5, 4], [10, 4], [10, 9], [5, 9]], { closed: true }),
        poly([[15, 4], [20, 4, 1], [20, 9], [15, 9]], { closed: true }),
        poly([[10, 9], [15, 9], [15, 14], [10, 14]], { closed: true }),
      ),
      poly([[5, 4], [20, 4, 1], [20, 14, 1], [5, 14]], { closed: true }),
      line(5, 3, 5, 21.5),
    ],
  },
  'golf-hole': {
    tags: ['golf', 'flag'],
    draw: [
      ...body(poly([[12, 3], [19, 6], [12, 9]], { closed: true, r: 0.75 })),
      line(12, 3, 12, 18.5),
      path('M5 18.5A7 2.75 0 0 0 19 18.5A7 2.75 0 0 0 5 18.5Z'),
    ],
  },
  gun: {
    tags: ['pistol', 'weapon'],
    draw: [
      ...body(
        poly(
          [[2.5, 5.5, 1], [21, 5.5, 1], [21, 10.5, 1], [11, 10.5], [9.5, 19, 1], [4, 19, 1], [6, 10.5], [2.5, 10.5, 1]],
          { closed: true },
        ),
      ),
      poly([[11, 10.5], [11, 13.5, 1], [14.5, 13.5, 1], [14.5, 10.5]]),
    ],
  },
  'hockey-puck': {
    draw: [...body(path('M3 9.5A9 3.5 0 0 1 21 9.5V14.5A9 3.5 0 0 1 3 14.5Z')), path('M3 9.5A9 3.5 0 0 0 21 9.5')],
  },
  'hockey-sticks': {
    tags: ['hockey', 'ice'],
    draw: [poly([[5, 3], [16, 19.5, 1.5], [20.5, 19.5]]), poly([[19, 3], [8, 19.5, 1.5], [3.5, 19.5]])],
  },
  'ice-skate': {
    tags: ['skating', 'winter'],
    draw: [
      ...body(poly([[5.5, 3, 1.5], [11, 3, 1.5], [11, 8.5, 1], [17.5, 11, 2], [19.5, 13.5, 1], [19.5, 16, 1], [5.5, 16, 1]], { closed: true })),
      path('M3.5 18.5C3.5 19.5 4 20.5 5 20.5H20.5'),
      line(8, 16, 8, 20.5),
      line(16.5, 16, 16.5, 20.5),
    ],
  },
  'ping-pong': {
    tags: ['table tennis', 'paddle'],
    draw: [
      ...body(
        circle(10, 10, 7),
        poly([[13.25, 16.25], [17, 20, 1.25], [20, 17, 1.25], [16.25, 13.25]], { closed: true }),
      ),
      circle(19.5, 5, 1.75),
    ],
  },
  podium: { tags: ['ranking', 'winner', 'leaderboard'], draw: podium(0) },
  'podium-1': { tags: ['first', 'winner', 'gold'], draw: podium(1) },
  'podium-2': { tags: ['second', 'silver'], draw: podium(2) },
  'podium-3': { tags: ['third', 'bronze'], draw: podium(3) },
  ski: {
    tags: ['skiing', 'skier', 'winter'],
    draw: [
      ...body(circle(15.5, 4.5, 2)),
      poly([[14, 8], [10.5, 12, 0.5], [14, 15, 0.5], [12.5, 17.75]]),
      poly([[13.5, 9], [17.5, 11.5]]),
      line(10.5, 12, 7, 11),
      poly([[3, 15], [19, 20, 1.5], [21, 18.5]]),
    ],
  },
  snorkel: {
    tags: ['diving', 'mask', 'swim'],
    draw: [
      ...body(rect(3, 7.5, 13, 8.5, 3)),
      line(9.5, 7.5, 9.5, 16),
      path('M19.5 3V15A4.5 4.5 0 0 1 15 19.5H11'),
    ],
  },
  'soccer-ball': {
    tags: ['football'],
    draw: [
      BALL,
      poly(radial(12, 12, [3.5], 5), { closed: true, r: 0.5 }),
      ...radial(12, 12, [3.5], 5).map((p, i) => {
        const q = radial(12, 12, [9.5], 5)[i];
        return line(p[0], p[1], q[0], q[1]);
      }),
    ],
  },
  spade: {
    tags: ['cards', 'suit', 'poker'],
    draw: body(path('M12 2.5C12 2.5 3.5 8 3.5 13A4.25 4.25 0 0 0 11 15.75L9.5 21H14.5L13 15.75A4.25 4.25 0 0 0 20.5 13C20.5 8 12 2.5 12 2.5Z')),
  },
  'sports-court': {
    tags: ['field', 'pitch'],
    draw: [
      ...body(rect(2.5, 5, 19, 14, 2)),
      line(12, 5, 12, 19),
      circle(12, 12, 2.5),
      poly([[2.5, 9], [5.5, 9, 0.5], [5.5, 15, 0.5], [2.5, 15]]),
      poly([[21.5, 9], [18.5, 9, 0.5], [18.5, 15, 0.5], [21.5, 15]]),
    ],
  },
  sprint: {
    tags: ['run', 'running', 'fast'],
    draw: [
      ...body(circle(16, 4.5, 2)),
      line(13.75, 8.5, 11.5, 14),
      poly([[8.5, 10.5], [10.5, 8, 0.5], [13.75, 8.5]]),
      poly([[13.75, 8.5], [16.5, 11.75, 0.5], [19, 11.25]]),
      poly([[11.5, 14], [14.5, 16.75, 0.5], [13.5, 21]]),
      poly([[11.5, 14], [8.5, 16.5, 0.5], [5, 15.5]]),
    ],
  },
  sword: { tags: ['weapon', 'battle'], draw: sword() },
  swords: {
    tags: ['battle', 'combat', 'fight'],
    // The right-hand sword lies in front; the other blade breaks where it passes behind.
    draw: [
      ...body(poly([[6.934, 15.934], [18.52, 4.348], [20.5, 3.5], [19.652, 5.48], [8.066, 17.066]], { closed: true, r: 0.5 })),
      line(5.6, 14.6, 9.4, 18.4),
      line(7.5, 16.5, 4, 20),
      ...plate(poly([[17.066, 15.934], [5.48, 4.348], [3.5, 3.5], [4.348, 5.48], [15.934, 17.066]], { closed: true, r: 0.5 })),
      ...edge(
        poly([[14.334, 13.202], [17.066, 15.934], [15.934, 17.066], [13.202, 14.334]]),
        poly([[10.798, 9.666], [5.48, 4.348], [3.5, 3.5, 0.5], [4.348, 5.48], [9.666, 10.798]]),
      ),
      line(18.4, 14.6, 14.6, 18.4),
      line(16.5, 16.5, 20, 20),
    ],
  },
  target: { tags: ['goal', 'aim'], draw: [...body(circle(12, 12, 9.5)), circle(12, 12, 6), circle(12, 12, 2.5)] },
  'target-arrow': {
    tags: ['goal', 'aim', 'bullseye'],
    draw: [
      ...body(circle(11, 13, 8.5)),
      circle(11, 13, 4.5),
      line(11, 13, 19, 5),
      poly([[19, 2.5], [19, 5], [21.5, 5]]),
    ],
  },
  'tennis-ball': {
    draw: [BALL, path('M2.6 10.5A7.9 7.9 0 0 0 10.5 2.6'), path('M13.5 21.4A7.9 7.9 0 0 1 21.4 13.5')],
  },
  trophy: {
    tags: ['winner', 'prize', 'cup'],
    draw: [
      ...body(path('M7 3.5H17V9A5 5 0 0 1 7 9Z')),
      path('M7 5.5H4.75A1.75 1.75 0 0 0 3 7.25C3 9.5 4.75 11 7.6 11.25'),
      path('M17 5.5H19.25A1.75 1.75 0 0 1 21 7.25C21 9.5 19.25 11 16.4 11.25'),
      line(12, 14, 12, 18.5),
      poly([[8.5, 21], [9.5, 18.5, 0.75], [14.5, 18.5, 0.75], [15.5, 21]], { closed: true }),
    ],
  },
  'waves-ladder': {
    tags: ['pool', 'swimming'],
    draw: [
      path('M7 16.5V5.5A2 2 0 0 1 11 5.5'),
      path('M15 16.5V5.5A2 2 0 0 1 19 5.5'),
      line(7, 9.5, 15, 9.5),
      line(7, 13.25, 15, 13.25),
      path('M2.5 20C4 19 5.5 19 7 20S10 21 11.5 20 14.5 19 16 20 19 21 21.5 20'),
    ],
  },
  whistle: {
    tags: ['referee', 'coach'],
    draw: [...body(path('M8.5 8.5H21V12.5H13.79A5.5 5.5 0 1 1 8.5 8.5Z')), circle(8.5, 14, 1.75)],
  },
});
