import { body, circle, dacos, datan2, dcos, defineIcons, dhypot, dot, dsin, edge, line, path, plate, poly, radial, rect, type Prim } from '../core.ts';

const BX = 17.5;
const BY = 17.5;
const GAP = 6.75;

const f = (n: number) => Math.round(n * 1000) / 1000;
const at = (cx: number, cy: number, r: number, a: number): [number, number] => [
  cx + r * dcos((a * Math.PI) / 180),
  cy + r * dsin((a * Math.PI) / 180),
];

function arc(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const [x0, y0] = at(cx, cy, r, a0);
  const [x1, y1] = at(cx, cy, r, a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const sweep = a1 > a0 ? 1 : 0;
  return `M${f(x0)} ${f(y0)}A${r} ${r} 0 ${large} ${sweep} ${f(x1)} ${f(y1)}`;
}

function cutAngles(cx: number, cy: number, r: number): [number, number] {
  const dx = BX - cx;
  const dy = BY - cy;
  const d = dhypot(dx, dy);
  const phi = (datan2(dy, dx) * 180) / Math.PI;
  const a = (dacos((r * r + d * d - GAP * GAP) / (2 * r * d)) * 180) / Math.PI;
  return [phi - a, phi + a];
}

const ringCut = (cx: number, cy: number, r: number): Prim => {
  const [a, b] = cutAngles(cx, cy, r);
  return path(arc(cx, cy, r, b, a + 360));
};

/** The arc of the badge gap from one cut end to the other, bowing towards (tx, ty). */
function biteArc(x0: number, y0: number, x1: number, y1: number, tx: number, ty: number): string {
  const deg = (x: number, y: number) => (datan2(y - BY, x - BX) * 180) / Math.PI;
  const norm = (v: number) => ((v % 360) + 360) % 360;
  const t0 = deg(x0, y0);
  const up = norm(deg(x1, y1) - t0);
  const sweep = norm(deg(tx, ty) - t0) < up ? 1 : 0;
  const span = sweep ? up : 360 - up;
  return `A${GAP} ${GAP} 0 ${span > 180 ? 1 : 0} ${sweep} ${f(x1)} ${f(y1)}`;
}

/** A disc with the badge gap bitten out: the plate of a cut ring, so a badge never sits on it. */
const bittenDisc = (cx: number, cy: number, r: number): Prim => {
  const [a, b] = cutAngles(cx, cy, r);
  const [xa, ya] = at(cx, cy, r, a);
  const [xb, yb] = at(cx, cy, r, b);
  return path(`${arc(cx, cy, r, b, a + 360)}${biteArc(xa, ya, xb, yb, cx, cy)}Z`);
};

/** The calendar sheet with the badge gap bitten out of its lower right corner. */
const calX = BX - Math.sqrt(GAP * GAP - (21 - BY) ** 2);
const calBite = biteArc(f(calX), 21, 21, f(calX), 3, 4.5);
const calPlate = (): Prim =>
  path(`M21 ${f(calX)}V7.5A3 3 0 0 0 18 4.5H6A3 3 0 0 0 3 7.5V18A3 3 0 0 0 6 21H${f(calX)}${calBite}Z`, {
    sharp: `M21 ${f(calX)}V4.5H3V21H${f(calX)}${calBite}Z`,
  });

const badges: Record<string, Prim[]> = {
  plus: [line(BX, 14, BX, 21), line(14, BY, 21, BY)],
  minus: [line(14, BY, 21, BY)],
  x: [line(15, 15, 20, 20), line(20, 15, 15, 20)],
  check: [poly([[14, 17.75], [16.5, 20.25], [21, 15]])],
  up: [line(BX, 21, BX, 14), poly([[14.5, 17], [BX, 14], [20.5, 17]])],
  down: [line(BX, 14, BX, 21), poly([[14.5, 18], [BX, 21], [20.5, 18]])],
  left: [line(21, BY, 14, BY), poly([[17, 14.5], [14, BY], [17, 20.5]])],
  right: [line(14, BY, 21, BY), poly([[18, 14.5], [21, BY], [18, 20.5]])],
  alert: [line(BX, 14, BX, 18), dot(BX, 21)],
  question: [path('M15.25 15A2.25 2.25 0 1 1 18.4 17.1C17.75 17.4 17.5 17.75 17.5 18.25'), dot(BX, 21)],
  zap: [poly([[19.25, 13.5], [14.75, 18], [20.25, 17], [15.75, 21.5]], { r: 0.5 })],
  cog: [poly(radial(BX, BY, [4, 4, 2.9, 2.9], 6, -7.5), { closed: true, r: 0.4 }), dot(BX, BY)],
  lock: [path('M15.25 16V14.75A2.25 2.25 0 0 1 19.75 14.75V16'), rect(14, 16, 7, 5, 1.25)],
  pen: [poly([[13.75, 21.25], [14.25, 18.25], [19.25, 13.25], [21.75, 15.75], [16.75, 20.75]], { closed: true, r: 0.5 })],
  search: [circle(16.75, 16.75, 2.75), line(18.9, 18.9, 21, 21)],
  star: [poly(radial(BX, 17.9, [4.4, 2], 5), { closed: true, r: 0.4 })],
  user: [circle(BX, 14.25, 1.75), path('M14 21.5V21A2.5 2.5 0 0 1 16.5 18.5H18.5A2.5 2.5 0 0 1 21 21V21.5')],
  pause: [line(16, 14.5, 16, 20.5), line(19.5, 14.5, 19.5, 20.5)],
};

const rings = (): Prim[] => [line(8, 2.5, 8, 6.5), line(16, 2.5, 16, 6.5)];
const calCut = (b: Prim[]): Prim[] => [
  ...plate(calPlate()),
  ...edge(poly([[11.5, 21], [3, 21, 3], [3, 4.5, 3], [21, 4.5, 3], [21, 11.5]])),
  ...rings(),
  line(3, 10, 21, 10),
  ...b,
];

const clockFace = () => body(circle(12, 12, 9.5));
const hand = (n: number): Prim => {
  const a = (n * 30 * Math.PI) / 180;
  const x = 12 + 4 * dsin(a);
  const y = 12 - 4 * dcos(a);
  if (n === 12) return line(12, 7, 12, 12);
  if (n === 6) return line(12, 7, 12, 16);
  return poly([[12, 7], [12, 12], [f(x), f(y)]]);
};
const clockCut = (b: Prim[]): Prim[] => [
  ...plate(bittenDisc(12, 12, 9.5)),
  ...edge(ringCut(12, 12, 9.5)),
  poly([[12, 7], [12, 12], [8.5, 12]]),
  ...b,
];

const alarmBells = (): Prim[] => [path(arc(12, 13, 11, 205, 245)), path(arc(12, 13, 11, 295, 335))];
const leg = (a: number): Prim => {
  const [x0, y0] = at(12, 13, 8, a);
  const [x1, y1] = at(12, 13, 10.75, a);
  return line(f(x0), f(y0), f(x1), f(y1));
};
const alarmCut = (b: Prim[]): Prim[] => [
  ...plate(bittenDisc(12, 13, 8)),
  ...edge(ringCut(12, 13, 8)),
  ...alarmBells(),
  leg(130),
  poly([[12, 9], [12, 13], [8.5, 13]]),
  ...b,
];

const historyCut = (b: Prim[]): Prim[] => {
  const [a, c] = cutAngles(12, 12, 8.5);
  return [
    path(arc(12, 12, 8.5, 180, c)),
    path(`${arc(12, 12, 8.5, a, -135)}L3.5 8.5`),
    poly([[3.5, 3.5], [3.5, 8.5], [8.5, 8.5]]),
    poly([[12, 7.5], [12, 12], [9, 12]]),
    ...b,
  ];
};

const glass = () =>
  body(
    poly(
      [[6.5, 2.5], [17.5, 2.5], [17.5, 6, 2.5], [13, 12, 1.5], [17.5, 18, 2.5], [17.5, 21.5], [6.5, 21.5], [6.5, 18, 2.5], [11, 12, 1.5], [6.5, 6, 2.5]],
      { closed: true },
    ),
  );
const hourglass = (b: Prim[]): Prim[] => [...glass(), line(4.5, 2.5, 19.5, 2.5), line(4.5, 21.5, 19.5, 21.5), ...b];

const watch = (): Prim[] => [line(9.5, 2.5, 14.5, 2.5), line(12, 2.5, 12, 5.5)];

const fading = (): Prim[] => [
  path(arc(12, 12, 9.5, 165, 300)),
  ...[[312, 326], [348, 362], [24, 38], [60, 74], [96, 110], [132, 146]].map(([a, b]) => path(arc(12, 12, 9.5, a, b))),
];

export const time = defineIcons('time', {
  'alarm-clock': {
    tags: ['wake', 'alarm'],
    draw: [...body(circle(12, 13, 8)), ...alarmBells(), leg(130), leg(50), poly([[12, 9], [12, 13], [14.5, 14.5]])],
  },
  'alarm-clock-check': { draw: alarmCut(badges.check) },
  'alarm-clock-minus': { draw: alarmCut(badges.minus) },
  'alarm-clock-plus': { tags: ['add alarm'], draw: alarmCut(badges.plus) },
  'alarm-clock-x': { tags: ['cancel'], draw: alarmCut(badges.x) },
  calendar: { draw: [...body(rect(3, 4.5, 18, 16.5, 3)), line(8, 2.5, 8, 6.5), line(16, 2.5, 16, 6.5), line(3, 10, 21, 10)] },
  'calendar-alert': { tags: ['warning'], draw: calCut(badges.alert) },
  'calendar-arrow-down': { draw: calCut(badges.down) },
  'calendar-arrow-left': { draw: calCut(badges.left) },
  'calendar-arrow-right': { draw: calCut(badges.right) },
  'calendar-arrow-up': { draw: calCut(badges.up) },
  'calendar-check': { tags: ['done', 'scheduled'], draw: calCut(badges.check) },
  'calendar-clock': {
    draw: [
      poly([[11, 21], [3, 21, 3], [3, 4.5, 3], [21, 4.5, 3], [21, 10.5]]),
      line(8, 2.5, 8, 6.5), line(16, 2.5, 16, 6.5), line(3, 10, 11, 10),
      ...body(circle(17, 17, 4.75)),
      poly([[17, 14.75], [17, 17], [18.75, 18]]),
    ],
  },
  'calendar-cog': { tags: ['settings'], draw: calCut(badges.cog) },
  'calendar-days': {
    draw: [
      ...body(rect(3, 4.5, 18, 16.5, 3)),
      line(8, 2.5, 8, 6.5), line(16, 2.5, 16, 6.5), line(3, 10, 21, 10),
      dot(8, 14), dot(12, 14), dot(16, 14), dot(8, 17.5), dot(12, 17.5), dot(16, 17.5),
    ],
  },
  'calendar-lock': { tags: ['private'], draw: calCut(badges.lock) },
  'calendar-minus': { tags: ['remove'], draw: calCut(badges.minus) },
  'calendar-off': {
    draw: [
      ...plate(rect(3, 4.5, 18, 16.5, 3)),
      ...edge(poly([[8, 4.5], [21, 4.5, 3], [21, 17.5]]), poly([[3, 8], [3, 21, 3], [17.5, 21]])),
      line(8, 2.5, 8, 4.5),
      line(16, 2.5, 16, 6.5),
      line(3, 10, 6.5, 10),
      line(13.5, 10, 21, 10),
      line(2.5, 2.5, 21.5, 21.5),
    ],
  },
  'calendar-pen': { tags: ['edit'], draw: calCut(badges.pen) },
  'calendar-plus': { tags: ['add', 'new event'], draw: calCut(badges.plus) },
  'calendar-question': { tags: ['help', 'unknown'], draw: calCut(badges.question) },
  'calendar-search': { tags: ['find'], draw: calCut(badges.search) },
  'calendar-star': { tags: ['favorite', 'important'], draw: calCut(badges.star) },
  'calendar-user': { tags: ['attendee', 'meeting'], draw: calCut(badges.user) },
  'calendar-x': { tags: ['cancel'], draw: calCut(badges.x) },
  'calendar-zap': { tags: ['quick'], draw: calCut(badges.zap) },
  clock: { tags: ['time'], draw: [...body(circle(12, 12, 9.5)), poly([[12, 7], [12, 12], [15.5, 14]])] },
  'clock-1': { draw: [...clockFace(), hand(1)] },
  'clock-10': { draw: [...clockFace(), hand(10)] },
  'clock-11': { draw: [...clockFace(), hand(11)] },
  'clock-12': { tags: ['noon', 'midnight'], draw: [...clockFace(), hand(12)] },
  'clock-2': { draw: [...clockFace(), hand(2)] },
  'clock-3': { draw: [...clockFace(), hand(3)] },
  'clock-4': { draw: [...clockFace(), hand(4)] },
  'clock-5': { draw: [...clockFace(), hand(5)] },
  'clock-6': { draw: [...clockFace(), hand(6)] },
  'clock-7': { draw: [...clockFace(), hand(7)] },
  'clock-8': { draw: [...clockFace(), hand(8)] },
  'clock-9': { draw: [...clockFace(), hand(9)] },
  'clock-arrow-down': { draw: clockCut(badges.down) },
  'clock-arrow-left': { draw: clockCut(badges.left) },
  'clock-arrow-right': { draw: clockCut(badges.right) },
  'clock-arrow-up': { draw: clockCut(badges.up) },
  'clock-check': { tags: ['done'], draw: clockCut(badges.check) },
  'clock-fading': { tags: ['pending', 'expiring'], draw: [...fading(), poly([[12, 7], [12, 12], [15.5, 14]])] },
  'clock-minus': { draw: clockCut(badges.minus) },
  'clock-plus': { tags: ['add time'], draw: clockCut(badges.plus) },
  'clock-x': { draw: clockCut(badges.x) },
  'clock-zap': { tags: ['quick', 'instant'], draw: clockCut(badges.zap) },
  history: {
    draw: [
      path('M3.5 12A8.5 8.5 0 1 0 6 6L3.5 8.5'),
      poly([[3.5, 3.5], [3.5, 8.5], [8.5, 8.5]]),
      poly([[12, 7.5], [12, 12], [15, 14]]),
    ],
  },
  'history-check': { draw: historyCut(badges.check) },
  'history-cog': { tags: ['settings'], draw: historyCut(badges.cog) },
  'history-pause': { draw: historyCut(badges.pause) },
  'history-x': { tags: ['clear'], draw: historyCut(badges.x) },
  hourglass: { tags: ['wait', 'sand'], draw: hourglass([]) },
  'hourglass-end': { tags: ['wait', 'done'], draw: hourglass([line(10, 17.5, 14, 17.5)]) },
  'hourglass-half': { tags: ['wait'], draw: hourglass([line(11, 7.75, 13, 7.75), line(10, 17.5, 14, 17.5)]) },
  'hourglass-start': { tags: ['wait'], draw: hourglass([line(10, 6.5, 14, 6.5)]) },
  timer: { tags: ['stopwatch'], draw: [...watch(), ...body(circle(12, 13.5, 8)), line(12, 13.5, 15, 10.5)] },
  'timer-fast': {
    tags: ['speed', 'stopwatch'],
    draw: [
      line(13, 2.5, 17, 2.5), line(15, 2.5, 15, 6.5),
      ...body(circle(15, 13.5, 7)),
      line(15, 13.5, 17.5, 11),
      line(2.5, 10.5, 5.5, 10.5), line(2, 14, 5.5, 14), line(3.5, 17.5, 5.5, 17.5),
    ],
  },
  'timer-reset': {
    tags: ['restart', 'stopwatch'],
    draw: [
      ...watch(),
      path(`${arc(12, 13.5, 8, 180, -135)}L4 10.25`),
      poly([[4, 5.25], [4, 10.25], [9, 10.25]]),
      line(12, 13.5, 12, 10),
    ],
  },
  'calendar-heart': {
    tags: ['date', 'love', 'favorite'],
    draw: calCut([path('M17.5 21L14.1 17.6A2.1 2.1 0 0 1 17.1 14.6L17.5 15L17.9 14.6A2.1 2.1 0 0 1 20.9 17.6Z')]),
  },
  'calendar-range': {
    tags: ['dates', 'period', 'span'],
    draw: [
      ...body(rect(3, 4.5, 18, 16.5, 3)),
      ...rings(),
      line(3, 10, 21, 10),
      dot(7.5, 14), line(11, 14, 16.5, 14),
      line(7.5, 17.5, 13, 17.5), dot(16.5, 17.5),
    ],
  },
});
