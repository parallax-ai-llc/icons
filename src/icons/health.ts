import { body, circle, datan2, dcos, defineIcons, dot, dsin, edge, line, path, place, plate, poly, rect, type Point, type Prim } from '../core.ts';

const GAP = 2.75;
const slash = () => line(3.5, 3.5, 20.5, 20.5);
const dd = (p: Point) => (p[0] - p[1]) / Math.SQRT2;

function cutPts(pts: Point[], closed: boolean): Point[][] | null {
  const n = pts.length;
  const segs = closed ? n : n - 1;
  const keep = (p: Point) => Math.abs(dd(p)) >= GAP;
  const runs: Point[][] = [];
  let cur: Point[] = [];
  let crossed = false;
  if (keep(pts[0])) cur.push(pts[0]);
  for (let i = 0; i < segs; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const fa = dd(a);
    const fb = dd(b);
    const ts: number[] = [];
    for (const g of [GAP, -GAP]) if ((fa - g) * (fb - g) < 0) ts.push((g - fa) / (fb - fa));
    ts.sort((x, y) => x - y);
    for (const t of ts) {
      crossed = true;
      const p: Point = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
      if (cur.length) {
        cur.push(p);
        runs.push(cur);
        cur = [];
      } else cur = [p];
    }
    if (keep(b) && !(closed && i === segs - 1)) cur.push(b);
  }
  if (!crossed) return null;
  if (closed && keep(pts[0]) && runs.length) runs[0] = [...cur, ...runs[0]];
  else if (cur.length > 1) runs.push(cur);
  return runs.filter((r) => r.length > 1);
}

function off(shapes: { pts: Point[]; closed?: boolean; body?: boolean; plate?: Prim }[]): Prim[] {
  const out: Prim[] = [];
  for (const s of shapes) {
    const runs = cutPts(s.pts, !!s.closed);
    if (!runs) out.push(poly(s.pts, { closed: s.closed, role: s.body ? 'body' : 'detail' }));
    else {
      if (s.body) out.push(...plate(s.plate ?? poly(s.pts, { closed: s.closed })), ...edge(...runs.map((r) => poly(r))));
      else for (const r of runs) out.push(poly(r));
    }
  }
  return [...out, slash()];
}

const rp = (pts: Point[], deg: number, cx = 12, cy = 12): Point[] => {
  const a = (deg * Math.PI) / 180;
  const c = dcos(a);
  const s = dsin(a);
  return pts.map((p) => {
    const q: Point = [+(cx + p[0] * c - p[1] * s).toFixed(3), +(cy + p[0] * s + p[1] * c).toFixed(3)];
    if (p[2] !== undefined) q.push(p[2]);
    return q;
  });
};
const seg = (pts: Point[]) => line(pts[0][0], pts[0][1], pts[1][0], pts[1][1]);
const f = (n: number) => +n.toFixed(3);

type Arc = [number, number, number];

function arcCenter(x0: number, y0: number, x1: number, y1: number, r: number, large: number, sweep: number) {
  const hx = (x0 - x1) / 2;
  const hy = (y0 - y1) / 2;
  const k = Math.sqrt(Math.max(0, (r * r - hx * hx - hy * hy) / (hx * hx + hy * hy))) * (large !== sweep ? 1 : -1);
  const cx = k * hy + (x0 + x1) / 2;
  const cy = -k * hx + (y0 + y1) / 2;
  const a0 = datan2(y0 - cy, x0 - cx);
  let d = datan2(y1 - cy, x1 - cx) - a0;
  if (sweep && d < 0) d += 2 * Math.PI;
  if (!sweep && d > 0) d -= 2 * Math.PI;
  return { cx, cy, a0, d };
}

const arcD = (start: [number, number], arcs: Arc[], sweep: number, close: boolean) =>
  `M${start[0]} ${start[1]}` + arcs.map(([x, y, r]) => `A${r} ${r} 0 0 ${sweep} ${x} ${y}`).join('') + (close ? 'Z' : '');

function arcPts(start: [number, number], arcs: Arc[], sweep: number): Point[] {
  const out: Point[] = [[start[0], start[1]]];
  let [x0, y0] = start;
  for (const [x, y, r] of arcs) {
    const { cx, cy, a0, d } = arcCenter(x0, y0, x, y, r, 0, sweep);
    const n = Math.max(4, Math.ceil((Math.abs(d) * r) / 0.6));
    for (let i = 1; i <= n; i++) {
      const t = a0 + (d * i) / n;
      out.push([f(cx + r * dcos(t)), f(cy + r * dsin(t))]);
    }
    x0 = x;
    y0 = y;
  }
  return out;
}

const brainStart: [number, number] = [12, 5.5];
const brainArcs: Arc[] = [
  [6.5, 5, 3], [4, 9.5, 3], [3.5, 14, 3], [6.5, 19, 3.5], [12, 19.5, 3],
  [17.5, 19, 3], [20.5, 14, 3.5], [20, 9.5, 3], [17.5, 5, 3], [12, 5.5, 3],
];
const brainFolds: { s: [number, number]; a: Arc[]; sweep: number }[] = [
  { s: [6.5, 10], a: [[9, 12.5, 3]], sweep: 1 },
  { s: [17.5, 10], a: [[15, 12.5, 3]], sweep: 0 },
  { s: [7.5, 16], a: [[9.5, 14, 2.5]], sweep: 1 },
  { s: [16.5, 16], a: [[14.5, 14, 2.5]], sweep: 0 },
];

function bonePath(a: number, b: number, r: number, h: number, deg: number): string {
  const d = Math.sqrt(r * r - (b - h) * (b - h));
  const e = Math.sqrt(r * r - b * b);
  const P = (x: number, y: number) => rp([[x, y]], deg)[0];
  const s = (x: number, y: number) => {
    const p = P(x, y);
    return `${p[0]} ${p[1]}`;
  };
  return (
    `M${s(a - d, -h)}A${r} ${r} 0 1 1 ${s(a + e, 0)}A${r} ${r} 0 1 1 ${s(a - d, h)}L${s(-a + d, h)}` +
    `A${r} ${r} 0 1 1 ${s(-a - e, 0)}A${r} ${r} 0 1 1 ${s(-a + d, -h)}Z`
  );
}

function boneHalf(a: number, b: number, r: number, h: number, deg: number, side: 1 | -1, g: number): string {
  const d = Math.sqrt(r * r - (b - h) * (b - h));
  const e = Math.sqrt(r * r - b * b);
  const P = (x: number, y: number) => {
    const p = rp([[x + side * g, y]], deg)[0];
    return `${p[0]} ${p[1]}`;
  };
  // A single slanted break: both halves end on parallel cuts with an even gap.
  const t = 0.6;
  if (side === 1) {
    return `M${P(t, -h)}L${P(a - d, -h)}A${r} ${r} 0 1 1 ${P(a + e, 0)}A${r} ${r} 0 1 1 ${P(a - d, h)}L${P(-t, h)}Z`;
  }
  return `M${P(-t, h)}L${P(-a + d, h)}A${r} ${r} 0 1 1 ${P(-a - e, 0)}A${r} ${r} 0 1 1 ${P(-a + d, -h)}L${P(t, -h)}Z`;
}

const ear = (): Prim[] => [
  path('M6.5 9.5A5.5 5.5 0 0 1 17.5 9.5C17.5 12.5 15.5 14 14 15.5C12.5 17 12.5 18.5 12 19.5A3 3 0 0 1 6.5 18'),
  path('M9.5 9.5A2.5 2.5 0 0 1 14.5 9.5C14.5 11 13.5 11.5 12.5 12.5'),
];

const heartD = 'M12 20.5C12 20.5 3 15.25 3 9A4.75 4.75 0 0 1 12 6.6A4.75 4.75 0 0 1 21 9C21 15.25 12 20.5 12 20.5Z';

const cigBody: Point[] = [[2.5, 13, 1], [18.5, 13, 1], [18.5, 17.5, 1], [2.5, 17.5, 1]];
const cigSmoke = (): Prim[] => [
  path('M15.5 10.5C15.5 9 17.5 8.5 17.5 7C17.5 5.5 15.5 5 15.5 3.5'),
  path('M19.5 10.5C19.5 9 21.5 8.5 21.5 7C21.5 5.5 19.5 5 19.5 3.5'),
  line(21, 13, 21, 17.5),
];

const syr = (x: number, y: number): Point => rp([[x + 0.5, y]], -45)[0];

export const health = defineIcons('health', {
  bandage: {
    tags: ['plaster', 'band aid', 'wound'],
    draw: [
      ...body(poly(rp([[-9.5, -3.75, 3], [9.5, -3.75, 3], [9.5, 3.75, 3], [-9.5, 3.75, 3]], -45), { closed: true })),
      seg(rp([[-3.5, -3.75], [-3.5, 3.75]], -45)),
      seg(rp([[3.5, -3.75], [3.5, 3.75]], -45)),
      ...rp([[0, -1.6], [0, 1.6]], -45).map((p) => dot(p[0], p[1])),
    ],
  },
  'blood-pressure': {
    tags: ['sphygmomanometer', 'gauge', 'cuff'],
    draw: [
      ...body(circle(9.5, 9.5, 6.5)),
      line(9.5, 9.5, 12, 7),
      line(9.5, 5, 9.5, 6),
      line(5, 9.5, 6, 9.5),
      line(14, 9.5, 13, 9.5),
      line(14.1, 14.1, 16.56, 16.56),
      circle(18.5, 18.5, 2.75),
    ],
  },
  bone: {
    tags: ['skeleton', 'dog'],
    draw: body(path(bonePath(6.5, 2.5, 3, 1.5, -45))),
  },
  'bone-fractured': {
    tags: ['broken', 'fracture', 'injury'],
    draw: body(path(boneHalf(5.5, 2.5, 3, 1.5, -45, 1, 1.6)), path(boneHalf(5.5, 2.5, 3, 1.5, -45, -1, 1.6))),
  },
  brain: {
    tags: ['mind', 'think', 'intelligence'],
    draw: [
      ...body(path(arcD(brainStart, brainArcs, 0, true))),
      line(12, 5.5, 12, 19.5),
      ...brainFolds.map((b) => path(arcD(b.s, b.a, b.sweep, false))),
    ],
  },
  'brain-off': {
    tags: ['mind', 'disabled'],
    draw: off([
      { pts: arcPts(brainStart, brainArcs, 0).slice(0, -1), closed: true, body: true, plate: path(arcD(brainStart, brainArcs, 0, true)) },
      { pts: [[12, 5.5], [12, 19.5]] },
      ...brainFolds.map((b) => ({ pts: arcPts(b.s, b.a, b.sweep) })),
    ]),
  },
  'brain-side': {
    tags: ['mind', 'neurology', 'profile'],
    draw: [
      ...body(
        path(
          arcD([5, 15], [[3.5, 9.5, 3], [7, 5, 3.5], [12, 4, 3], [17, 5, 3], [20.5, 9.5, 3.5], [19.5, 14.5, 3], [15.5, 16.5, 2.5]], 1, false) +
            'L8 16.25A3 3 0 0 1 5 15Z',
        ),
      ),
      path('M13 16.4L14 20.5'),
      path('M7 11A4 4 0 0 1 13 9.5'),
      path('M13 13A3 3 0 0 1 17.5 11.5'),
    ],
  },
  'briefcase-medical': {
    tags: ['first aid', 'doctor', 'kit'],
    draw: [
      ...body(rect(2.5, 7, 19, 13.5, 2.5)),
      path('M8.5 7V5A2 2 0 0 1 10.5 3H13.5A2 2 0 0 1 15.5 5V7', { sharp: 'M8.5 7V3H15.5V7' }),
      line(12, 10.5, 12, 17),
      line(8.75, 13.75, 15.25, 13.75),
    ],
  },
  cigarette: {
    tags: ['smoking', 'tobacco'],
    draw: [...body(poly(cigBody, { closed: true })), line(14, 13, 14, 17.5), ...cigSmoke()],
  },
  'cigarette-off': {
    tags: ['no smoking', 'smoke free'],
    draw: [...off([{ pts: cigBody, closed: true, body: true }, { pts: [[14, 13], [14, 17.5]] }]), ...cigSmoke()],
  },
  cross: {
    tags: ['medical', 'first aid', 'hospital'],
    draw: body(
      poly(
        [[9, 3, 1.5], [15, 3, 1.5], [15, 9, 0.75], [21, 9, 1.5], [21, 15, 1.5], [15, 15, 0.75], [15, 21, 1.5], [9, 21, 1.5], [9, 15, 0.75], [3, 15, 1.5], [3, 9, 1.5], [9, 9, 0.75]],
        { closed: true },
      ),
    ),
  },
  ear: { tags: ['hearing', 'listen', 'audio'], draw: ear() },
  'ear-listen': {
    tags: ['hearing', 'sound'],
    draw: [...place(ear(), 0.85, 9.5, 12), path('M17 8.5A4.5 4.5 0 0 1 17 15.5'), path('M19.5 6A8 8 0 0 1 19.5 18')],
  },
  'ear-waveform': {
    tags: ['hearing', 'audio', 'sound'],
    draw: [...place(ear(), 0.85, 9, 12), line(16, 9, 16, 15), line(18.5, 7, 18.5, 17), line(21, 10, 21, 14)],
  },
  facemask: {
    tags: ['mask', 'virus', 'protection'],
    draw: [
      ...body(path('M4 8C7 7 9.5 6 12 6C14.5 6 17 7 20 8V14C20 17 16 19 12 19C8 19 4 17 4 14Z')),
      path('M4 9C2.5 9 2 10 2 11.5C2 13 2.5 14 4 14'),
      path('M20 9C21.5 9 22 10 22 11.5C22 13 21.5 14 20 14'),
      line(7, 10.5, 17, 10.5),
      line(7, 14, 17, 14),
    ],
  },
  'heart-pulse': {
    tags: ['heartbeat', 'cardio', 'health'],
    draw: [
      ...body(path(heartD)),
      poly([[2.5, 12.5], [7.5, 12.5, 0.5], [9.5, 9.5, 0.5], [12, 15.5, 0.5], [14, 11, 0.5], [15.5, 12.5, 0.5], [21.5, 12.5]]),
    ],
  },
  hospital: {
    tags: ['clinic', 'medical', 'building'],
    draw: [
      ...body(rect(4, 3, 16, 18.5, 2.5)),
      line(12, 6, 12, 11),
      line(9.5, 8.5, 14.5, 8.5),
      poly([[10.5, 21.5], [10.5, 17.5, 1], [13.5, 17.5, 1], [13.5, 21.5]]),
      line(7, 14, 7.75, 14),
      line(7, 17.5, 7.75, 17.5),
      line(16.25, 14, 17, 14),
      line(16.25, 17.5, 17, 17.5),
    ],
  },
  'iv-bag': {
    tags: ['drip', 'infusion', 'saline'],
    draw: [
      ...body(rect(6.5, 3.5, 11, 11.5, 3)),
      line(6.5, 7.5, 9, 7.5),
      line(6.5, 10.5, 9, 10.5),
      line(12, 15, 12, 16.5),
      rect(10.25, 16.5, 3.5, 3.5, 1),
      line(12, 20, 12, 21.5),
    ],
  },
  lungs: {
    tags: ['breathing', 'respiratory'],
    draw: [
      ...body(
        path('M9.75 9C9.75 7.5 8.5 6.5 7.5 7C5.5 8 4.5 10.5 3.75 13.5C3 16.5 3 19 4 20C5 21 7.5 20.5 9 19.5C9.5 19 9.75 18 9.75 16.5Z'),
        path('M14.25 9C14.25 7.5 15.5 6.5 16.5 7C18.5 8 19.5 10.5 20.25 13.5C21 16.5 21 19 20 20C19 21 16.5 20.5 15 19.5C14.5 19 14.25 18 14.25 16.5Z'),
      ),
      line(12, 3, 12, 10),
      poly([[8, 13.5], [12, 10, 1], [16, 13.5]]),
    ],
  },
  pill: {
    tags: ['capsule', 'medicine', 'drug'],
    draw: [
      ...body(poly(rp([[-10, -4, 4], [10, -4, 4], [10, 4, 4], [-10, 4, 4]], -45), { closed: true })),
      seg(rp([[0, -4], [0, 4]], -45)),
    ],
  },
  'pill-bottle': {
    tags: ['medicine', 'pharmacy', 'prescription'],
    draw: [
      rect(5, 2.5, 14, 4.5, 1.5),
      ...body(rect(6, 7, 12, 14.5, 2.5)),
      line(12, 11.5, 12, 16.5),
      line(9.5, 14, 14.5, 14),
    ],
  },
  skull: {
    tags: ['death', 'danger', 'poison'],
    draw: [
      ...body(
        path(
          'M12 2.5A8.5 8.5 0 0 0 3.5 11C3.5 13.5 4.5 15.5 6.5 16.5V19.5A2 2 0 0 0 8.5 21.5H15.5A2 2 0 0 0 17.5 19.5V16.5C19.5 15.5 20.5 13.5 20.5 11A8.5 8.5 0 0 0 12 2.5Z',
          {
            sharp: 'M12 2.5A8.5 8.5 0 0 0 3.5 11C3.5 13.5 4.5 15.5 6.5 16.5V21.5H17.5V16.5C19.5 15.5 20.5 13.5 20.5 11A8.5 8.5 0 0 0 12 2.5Z',
          },
        ),
      ),
      circle(8.5, 11.5, 2),
      circle(15.5, 11.5, 2),
      line(10, 18, 10, 21.5),
      line(14, 18, 14, 21.5),
    ],
  },
  stethoscope: {
    tags: ['doctor', 'medical', 'checkup'],
    draw: [
      path('M5 3V8A3.5 3.5 0 0 0 12 8V3', { sharp: 'M5 3V11.5H12V3' }),
      path('M8.5 11.5V15A4.5 4.5 0 0 0 17.5 15V13', { sharp: 'M8.5 11.5V19.5H17.5V13' }),
      ...body(circle(17.5, 10.5, 2.5)),
    ],
  },
  syringe: {
    tags: ['injection', 'vaccine', 'needle'],
    draw: [
      ...body(poly([syr(-5, -2.5), syr(4, -2.5), syr(4, 2.5), syr(-5, 2.5)].map((p) => [p[0], p[1], 1] as Point), { closed: true })),
      seg([syr(-5, 0), syr(-8.5, 0)]),
      seg([syr(4, 0), syr(7.5, 0)]),
      seg([syr(7.5, -2.5), syr(7.5, 2.5)]),
      seg([syr(4, -4), syr(4, 4)]),
      seg([syr(-2.5, -2.5), syr(-2.5, 0)]),
    ],
  },
  thermometer: {
    tags: ['temperature', 'fever'],
    draw: [
      ...body(path('M14 13.5V5.5A2 2 0 0 0 10 5.5V13.5A4 4 0 1 0 14 13.5Z', { sharp: 'M14 13.5V3.5H10V13.5A4 4 0 1 0 14 13.5Z' })),
      line(12, 9, 12, 16.5),
      line(16, 7, 17.5, 7),
      line(16, 10, 17.5, 10),
    ],
  },
});
