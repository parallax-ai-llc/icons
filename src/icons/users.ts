import { body, circle, dcos, defineIcons, detail, dhypot, dot, dsin, line, path, place, poly, radial, rect, shift } from '../core.ts';
import type { Point, Prim } from '../core.ts';

type Inside = (x: number, y: number) => boolean;

const n3 = (v: number) => Math.round(v * 1000) / 1000;

function arcPts(cx: number, cy: number, r: number, a0: number, a1: number, step = 6): Point[] {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step));
  const out: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    out.push([n3(cx + r * dcos(a)), n3(cy + r * dsin(a))]);
  }
  return out;
}

function runs(pts: Point[], inside: Inside): Point[][] {
  const isIn = (p: Point) => inside(p[0], p[1]);
  const parts: Point[][] = [];
  let cur: Point[] | null = isIn(pts[0]) ? null : [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const steps = Math.max(1, Math.ceil(dhypot(b[0] - a[0], b[1] - a[1]) / 0.05));
    const at = (t: number): Point => [n3(a[0] + (b[0] - a[0]) * t), n3(a[1] + (b[1] - a[1]) * t)];
    let prevIn = isIn(a);
    for (let s = 1; s <= steps; s++) {
      const inn = isIn(at(s / steps));
      if (inn !== prevIn) {
        let lo = (s - 1) / steps;
        let hi = s / steps;
        for (let k = 0; k < 20; k++) {
          const m = (lo + hi) / 2;
          if (isIn(at(m)) === prevIn) lo = m;
          else hi = m;
        }
        const q = at((lo + hi) / 2);
        if (inn) {
          cur!.push(q);
          parts.push(cur!);
          cur = null;
        } else cur = [q];
        prevIn = inn;
      }
    }
    if (!prevIn && cur) cur.push(b);
  }
  if (cur) parts.push(cur);
  return parts.filter((p) => p.length > 1);
}

const B = 18;
const CUT = 5.75;
const inBadge: Inside = (x, y) => dhypot(x - B, y - B) < CUT;

const cutOpen = (pts: Point[]) => runs(pts, inBadge).map((p) => poly(p));
const badgeAt = (prims: Prim[]) => shift(prims, 6, 6);

const G = {
  ban: [circle(12, 12, 3.75), line(9.35, 9.35, 14.65, 14.65)],
  cog: [poly(radial(12, 12, [4, 4, 2.9, 2.9], 6, -7.5), { closed: true, r: 0.4 }), dot(12, 12)],
  heart: place(detail([path('M12 20.5C12 20.5 3 15.25 3 9A4.75 4.75 0 0 1 12 6.6A4.75 4.75 0 0 1 21 9C21 15.25 12 20.5 12 20.5Z')]), 0.4, 12, 12.5),
  key: [circle(10, 14, 2), line(11.4, 12.6, 15.5, 8.5), line(13.75, 10.25, 15.25, 11.75)],
  lock: [rect(8.75, 11.25, 6.5, 4.5, 1.25), path('M10.25 11.25V10A1.75 1.75 0 0 1 13.75 10V11.25')],
  unlock: [rect(8.75, 11.25, 6.5, 4.5, 1.25), path('M10.25 11.25V10A1.75 1.75 0 0 1 13.6 9.3')],
  bubble: [poly([[8.5, 8.75, 1.5], [15.5, 8.75, 1.5], [15.5, 14, 1.5], [11, 14, 0.5], [8.5, 16, 0.5]], { closed: true })],
  music: [circle(10, 14.25, 1.75), poly([[11.75, 14.25], [11.75, 8.5], [15, 9.5]])],
  pen: [poly([[13.5, 8.5, 0.6], [15.5, 10.5, 0.6], [10.25, 15.75, 0.3], [8, 16], [8.25, 13.75, 0.3]], { closed: true })],
  search: [circle(11.25, 11.25, 2.75), line(13.25, 13.25, 15.5, 15.5)],
  shield: [poly([[12, 8.25, 0.5], [15.5, 9.5, 0.75], [15.5, 11.75, 2], [12, 15.75, 0.5], [8.5, 11.75, 2], [8.5, 9.5, 0.75]], { closed: true })],
  star: place(detail([poly(radial(12, 12.6, [10.25, 5.1], 5), { closed: true, r: 1 })]), 0.4),
  zap: place(detail([poly([[13, 2.5], [4, 13.5], [12, 13.5], [11, 21.5], [20, 10.5], [12, 10.5]], { closed: true, r: 1 })]), 0.4),
  cursor: [poly([[8.75, 8.75], [15.5, 11.25], [12.25, 12.25], [11.25, 15.5]], { closed: true, r: 0.5 })],
};

const HEAD = circle(9.5, 7.5, 4, 'body');
const SHOULDERS = 'M2.5 20.5V19.5A5 5 0 0 1 7.5 14.5H11.5A5 5 0 0 1 16.5 19.5V20.5';
const SHOULDER_PTS: Point[] = [[2.5, 20.5], ...arcPts(7.5, 19.5, 5, 180, 270), ...arcPts(11.5, 19.5, 5, 270, 360), [16.5, 20.5]];

const person = (): Prim[] => [HEAD, path(SHOULDERS)];
const personSide = (glyph: Prim[]): Prim[] => [...person(), ...glyph];
const personBadge = (glyph: Prim[]): Prim[] => [HEAD, ...cutOpen(SHOULDER_PTS), ...badgeAt(glyph)];

function corners(x0: number, y0: number, x1: number, y1: number, l: number, r = 2.5): Prim[] {
  return [
    poly([[x0, y0 + l], [x0, y0, r], [x0 + l, y0]]),
    poly([[x1 - l, y0], [x1, y0, r], [x1, y0 + l]]),
    poly([[x1, y1 - l], [x1, y1, r], [x1 - l, y1]]),
    poly([[x0 + l, y1], [x0, y1, r], [x0, y1 - l]]),
  ];
}

const USERS_FRONT: Point[] = [[2.5, 20], ...arcPts(7.5, 19, 5, 180, 270), ...arcPts(10.5, 19, 5, 270, 360), [15.5, 20]];

export const users = defineIcons('users', {
  accessibility: {
    tags: ['a11y', 'universal access'],
    draw: [
      ...body(circle(12, 12, 9.5)),
      dot(12, 6.5),
      poly([[7, 9.5], [12, 10.25], [17, 9.5]]),
      line(12, 10.25, 12, 13.5),
      poly([[9, 18], [12, 13.5], [15, 18]]),
    ],
  },
  contacts: {
    tags: ['address book', 'people'],
    draw: [
      ...body(rect(5.5, 2.5, 15, 19, 2.5)),
      line(3, 7.5, 5.5, 7.5),
      line(3, 12, 5.5, 12),
      line(3, 16.5, 5.5, 16.5),
      circle(13, 9.25, 2.5),
      path('M8.75 17A4.25 3.25 0 0 1 17.25 17'),
    ],
  },
  'fingerprint-pattern': {
    tags: ['biometric', 'touch id', 'identity'],
    draw: [
      poly(arcPts(12, 12, 9.5, 205, 335)),
      poly([...arcPts(12, 12.5, 6.5, 165, 360), [18.5, 15.5]]),
      poly([[5.5, 16], [5.5, 18.5]]),
      poly([[9, 20], ...arcPts(12, 12.5, 3.25, 180, 360), [15.25, 19.5]]),
      line(12, 12.5, 12, 21),
    ],
  },
  'hat-glasses': {
    tags: ['incognito', 'private', 'spy'],
    draw: [
      ...body(poly([[5.5, 10.5], [7, 4, 1.5], [17, 4, 1.5], [18.5, 10.5]], { closed: true, r: 0.5 })),
      line(2.5, 10.5, 5.5, 10.5),
      line(18.5, 10.5, 21.5, 10.5),
      circle(7.5, 16.5, 3),
      circle(16.5, 16.5, 3),
      path('M10.5 16A2 1.5 0 0 1 13.5 16'),
    ],
  },
  'id-badge': {
    tags: ['identity', 'employee', 'pass'],
    draw: [
      ...body(rect(4.5, 5, 15, 16.5, 2.5)),
      poly([[9.5, 5], [9.5, 2.5, 1], [14.5, 2.5, 1], [14.5, 5]]),
      circle(12, 10.5, 2.25),
      path('M8 18.5A4 3 0 0 1 16 18.5'),
    ],
  },
  'id-card': {
    tags: ['identity', 'license', 'profile'],
    draw: [
      ...body(rect(2.5, 4.5, 19, 15, 3)),
      circle(8, 9.5, 2.25),
      path('M4.75 16.25A3.25 2.5 0 0 1 11.25 16.25'),
      line(14, 9.5, 18.5, 9.5),
      line(14, 13.5, 17, 13.5),
    ],
  },
  'scan-face': {
    tags: ['face id', 'recognition', 'biometric'],
    draw: [...corners(2.5, 2.5, 21.5, 21.5, 4.5), dot(9, 10), dot(15, 10), path('M8.75 14.5A4 4 0 0 0 15.25 14.5')],
  },
  'scan-user': {
    tags: ['recognition', 'identity'],
    draw: [...corners(2.5, 2.5, 21.5, 21.5, 4.5), ...body(circle(12, 9.5, 2.75)), path('M7.5 17.5A4.5 3.5 0 0 1 16.5 17.5')],
  },
  'square-user': {
    tags: ['profile', 'avatar', 'account'],
    draw: [
      ...body(rect(3, 3, 18, 18, 3)),
      circle(12, 10, 3),
      path('M7 21V20.5A3.5 3.5 0 0 1 10.5 17H13.5A3.5 3.5 0 0 1 17 20.5V21'),
    ],
  },
  user: {
    tags: ['account', 'profile'],
    draw: [...body(circle(12, 7.5, 4)), path('M4.5 20.5V19.5A5 5 0 0 1 9.5 14.5H14.5A5 5 0 0 1 19.5 19.5V20.5')],
  },
  'user-alert': { tags: ['account', 'warning'], draw: personSide([line(19.5, 6.5, 19.5, 11.5), dot(19.5, 15)]) },
  'user-arrow-left': {
    tags: ['account', 'return'],
    draw: personSide([line(22, 11, 15.5, 11), poly([[18.5, 8], [15.5, 11], [18.5, 14]])]),
  },
  'user-arrow-right': {
    tags: ['account', 'transfer'],
    draw: personSide([line(15.5, 11, 22, 11), poly([[19, 8], [22, 11], [19, 14]])]),
  },
  'user-ban': { tags: ['block', 'account'], draw: personBadge(G.ban) },
  'user-check': { tags: ['verified', 'account'], draw: personSide([poly([[15.5, 11], [17.75, 13.25], [22, 8.75]])]) },
  'user-child': {
    tags: ['parent', 'family', 'kid'],
    draw: [
      ...body(circle(7.5, 7.5, 3.75)),
      path('M2.5 20.5V19A4.5 4.5 0 0 1 7 14.5H8A4.5 4.5 0 0 1 12.5 19V20.5'),
      circle(18, 12.5, 2.5),
      path('M14.75 20.5V20A2.75 2.75 0 0 1 17.5 17.25H18.5A2.75 2.75 0 0 1 21.25 20V20.5'),
    ],
  },
  'user-cog': { tags: ['account', 'settings'], draw: personBadge(G.cog) },
  'user-cursor': { tags: ['account', 'select', 'pointer'], draw: personBadge(G.cursor) },
  'user-heart': { tags: ['account', 'favorite', 'follow'], draw: personBadge(G.heart) },
  'user-key': { tags: ['account', 'access', 'credentials'], draw: personBadge(G.key) },
  'user-list': {
    tags: ['accounts', 'members'],
    draw: personSide([line(16.5, 7, 21.5, 7), line(16.5, 11, 21.5, 11), line(18.5, 15, 21.5, 15)]),
  },
  'user-lock': { tags: ['account', 'private'], draw: personBadge(G.lock) },
  'user-message': { tags: ['account', 'chat', 'contact'], draw: personBadge(G.bubble) },
  'user-minus': { tags: ['account', 'remove'], draw: personSide([line(16, 11, 22, 11)]) },
  'user-music': { tags: ['artist', 'musician'], draw: personBadge(G.music) },
  'user-pen': { tags: ['account', 'edit profile'], draw: personBadge(G.pen) },
  'user-plus': {
    draw: [
      ...body(circle(9.5, 7.5, 4)),
      path('M2.5 20.5V19.5A5 5 0 0 1 7.5 14.5H11.5A5 5 0 0 1 16.5 19.5V20.5'),
      line(19, 8, 19, 14),
      line(16, 11, 22, 11),
    ],
  },
  'user-search': { tags: ['account', 'find'], draw: personBadge(G.search) },
  'user-shield': { tags: ['account', 'security', 'admin'], draw: personBadge(G.shield) },
  'user-star': { tags: ['account', 'favorite', 'vip'], draw: personBadge(G.star) },
  'user-unlock': { tags: ['account', 'access'], draw: personBadge(G.unlock) },
  'user-voice': {
    tags: ['speaker', 'speech'],
    draw: personSide([path('M16.5 5.5A4 4 0 0 1 16.5 11.5'), path('M19.5 3A8 8 0 0 1 19.5 14')]),
  },
  'user-x': { tags: ['account', 'remove'], draw: personSide([line(16.5, 8.5, 21.5, 13.5), line(21.5, 8.5, 16.5, 13.5)]) },
  'user-zap': { tags: ['account', 'fast'], draw: personBadge(G.zap) },
  users: {
    tags: ['team', 'members'],
    draw: [
      ...body(circle(9, 8, 3.75)),
      path('M2.5 20V19A5 5 0 0 1 7.5 14H10.5A5 5 0 0 1 15.5 19V20'),
      path('M16 4.5A3.6 3.6 0 0 1 16 11.5'),
      path('M18 14.1A4.5 4.5 0 0 1 21.5 18.5V20'),
    ],
  },
  'users-3': {
    tags: ['team', 'group'],
    draw: [
      ...body(circle(12, 7.5, 3.25)),
      path('M6.5 20.5V19.5A4.5 4.5 0 0 1 11 15H13A4.5 4.5 0 0 1 17.5 19.5V20.5'),
      path('M6 5.25A2.75 2.75 0 0 0 6 10.75'),
      path('M18 5.25A2.75 2.75 0 0 1 18 10.75'),
      path('M2.5 18.5A3.5 3.5 0 0 1 4.5 14'),
      path('M21.5 18.5A3.5 3.5 0 0 0 19.5 14'),
    ],
  },
  'users-plus': {
    tags: ['team', 'invite', 'add'],
    draw: [
      ...body(circle(9, 8, 3.75)),
      ...cutOpen(USERS_FRONT),
      path('M16 4.5A3.6 3.6 0 0 1 16 11.5'),
      ...badgeAt([line(12, 8.5, 12, 15.5), line(8.5, 12, 15.5, 12)]),
    ],
  },
  wheelchair: {
    tags: ['accessible', 'disability'],
    draw: [
      ...body(circle(9.5, 4, 1.75)),
      poly([[9, 7.5], [9.5, 12.5, 0.75], [15, 12.5, 0.75], [17.5, 19.5], [20, 18.5]]),
      line(9.25, 10, 13.5, 10),
      poly(arcPts(9.5, 16.5, 4.5, -20, 220)),
    ],
  },
});
