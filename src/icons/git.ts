import { body, circle, datan2, dcos, defineIcons, dhypot, dot, dsin, line, path, poly, type Prim } from '../core.ts';

type Pt = [number, number];
type Run = { pts: Pt[]; closed: boolean };
type Hole = { x: number; y: number; r: number; x2?: number; y2?: number };

const TOKEN = /([MLHVCQAZ])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/gi;
const f3 = (v: number) => String(Math.round(v * 1000) / 1000);

function arcOf(x0: number, y0: number, rx: number, ry: number, fa: number, fs: number, x2: number, y2: number) {
  const hx = (x0 - x2) / 2;
  const hy = (y0 - y2) / 2;
  const lam = (hx * hx) / (rx * rx) + (hy * hy) / (ry * ry);
  if (lam > 1) {
    rx *= Math.sqrt(lam);
    ry *= Math.sqrt(lam);
  }
  const num = rx * rx * ry * ry - rx * rx * hy * hy - ry * ry * hx * hx;
  const den = rx * rx * hy * hy + ry * ry * hx * hx;
  const co = Math.sqrt(Math.max(0, num / den)) * (fa === fs ? -1 : 1);
  const cxp = (co * rx * hy) / ry;
  const cyp = (-co * ry * hx) / rx;
  const t1 = datan2((hy - cyp) / ry, (hx - cxp) / rx);
  let dt = datan2((-hy - cyp) / ry, (-hx - cxp) / rx) - t1;
  if (!fs && dt > 0) dt -= 2 * Math.PI;
  if (fs && dt < 0) dt += 2 * Math.PI;
  return { cx: cxp + (x0 + x2) / 2, cy: cyp + (y0 + y2) / 2, rx, ry, t1, dt };
}

function sample(d: string): Run[] {
  const t = [...d.matchAll(TOKEN)].map((m): string | number => m[1] ?? Number(m[2]));
  const out: Run[] = [];
  let cur: Pt[] = [];
  let cmd = '';
  let i = 0;
  let x = 0;
  let y = 0;
  const n = () => t[i++] as number;
  const seg = (f: (s: number) => Pt, len: number) => {
    const k = Math.max(1, Math.ceil(len / 0.2));
    for (let j = 1; j <= k; j++) cur.push(f(j / k));
    [x, y] = cur[cur.length - 1];
  };
  const lineTo = (x1: number, y1: number) => {
    const x0 = x;
    const y0 = y;
    seg((s) => [x0 + (x1 - x0) * s, y0 + (y1 - y0) * s], dhypot(x1 - x0, y1 - y0));
  };
  while (i < t.length) {
    if (typeof t[i] === 'string') cmd = (t[i++] as string).toUpperCase();
    if (cmd === 'M') {
      if (cur.length > 1) out.push({ pts: cur, closed: false });
      x = n();
      y = n();
      cur = [[x, y]];
      cmd = 'L';
    } else if (cmd === 'L') lineTo(n(), n());
    else if (cmd === 'H') lineTo(n(), y);
    else if (cmd === 'V') lineTo(x, n());
    else if (cmd === 'C') {
      const [x0, y0, a, b, c, e, g, h] = [x, y, n(), n(), n(), n(), n(), n()];
      seg((s) => {
        const u = 1 - s;
        return [u * u * u * x0 + 3 * u * u * s * a + 3 * u * s * s * c + s * s * s * g, u * u * u * y0 + 3 * u * u * s * b + 3 * u * s * s * e + s * s * s * h];
      }, dhypot(a - x0, b - y0) + dhypot(c - a, e - b) + dhypot(g - c, h - e));
    } else if (cmd === 'Q') {
      const [x0, y0, a, b, g, h] = [x, y, n(), n(), n(), n()];
      seg((s) => {
        const u = 1 - s;
        return [u * u * x0 + 2 * u * s * a + s * s * g, u * u * y0 + 2 * u * s * b + s * s * h];
      }, dhypot(a - x0, b - y0) + dhypot(g - a, h - b));
    } else if (cmd === 'A') {
      const rx = n();
      const ry = n();
      n();
      const fa = n();
      const fs = n();
      const a = arcOf(x, y, rx, ry, fa, fs, n(), n());
      seg((s) => [a.cx + a.rx * dcos(a.t1 + a.dt * s), a.cy + a.ry * dsin(a.t1 + a.dt * s)], Math.abs(a.dt) * Math.max(a.rx, a.ry));
    } else if (cmd === 'Z') {
      const [sx, sy] = cur[0];
      lineTo(sx, sy);
      cur.pop();
      out.push({ pts: cur, closed: true });
      cur = [];
      x = sx;
      y = sy;
      cmd = '';
    } else i++;
  }
  if (cur.length > 1) out.push({ pts: cur, closed: false });
  return out;
}

function rrect(x: number, y: number, w: number, h: number, r: number): string {
  if (r <= 0) return `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
  const a = `A${r} ${r} 0 0 1`;
  return `M${x + r} ${y}H${x + w - r}${a} ${x + w} ${y + r}V${y + h - r}${a} ${x + w - r} ${y + h}H${x + r}${a} ${x} ${y + h - r}V${y + r}${a} ${x + r} ${y}Z`;
}

function shapes(p: Prim): [string, string] {
  switch (p.kind) {
    case 'rect':
      return [rrect(p.x, p.y, p.w, p.h, p.r), rrect(p.x, p.y, p.w, p.h, 0)];
    case 'circle': {
      const c = `M${p.cx - p.r} ${p.cy}A${p.r} ${p.r} 0 1 0 ${p.cx + p.r} ${p.cy}A${p.r} ${p.r} 0 1 0 ${p.cx - p.r} ${p.cy}Z`;
      return [c, c];
    }
    case 'line': {
      const l = `M${p.x1} ${p.y1}L${p.x2} ${p.y2}`;
      return [l, l];
    }
    case 'path':
      return [p.d, p.sharp];
  }
}

function inHole([px, py]: Pt, h: Hole): boolean {
  if (h.x2 === undefined || h.y2 === undefined) return dhypot(px - h.x, py - h.y) < h.r;
  const dx = h.x2 - h.x;
  const dy = h.y2 - h.y;
  const s = Math.max(0, Math.min(1, ((px - h.x) * dx + (py - h.y) * dy) / (dx * dx + dy * dy)));
  return dhypot(px - h.x - dx * s, py - h.y - dy * s) < h.r;
}

function simplify(pts: Pt[], eps = 0.03): Pt[] {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const len = dhypot(b[0] - a[0], b[1] - a[1]) || 1;
  let far = 0;
  let at = 0;
  for (let k = 1; k < pts.length - 1; k++) {
    const p = pts[k];
    const dist = Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / len;
    if (dist > far) {
      far = dist;
      at = k;
    }
  }
  if (far <= eps) return [a, b];
  return [...simplify(pts.slice(0, at + 1), eps).slice(0, -1), ...simplify(pts.slice(at), eps)];
}

const toD = (pts: Pt[], closed: boolean) =>
  pts.map((p, k) => `${k ? 'L' : 'M'}${f3(p[0])} ${f3(p[1])}`).join('') + (closed ? 'Z' : '');

function cutD(d: string, gone: (p: Pt) => boolean): string | null {
  let touched = false;
  let out = '';
  for (const run of sample(d)) {
    const keep = run.pts.map((p) => !gone(p));
    if (keep.every(Boolean)) {
      out += toD(run.closed ? run.pts : simplify(run.pts), run.closed);
      continue;
    }
    touched = true;
    const pieces: Pt[][] = [];
    let cur: Pt[] = [];
    run.pts.forEach((p, k) => {
      if (keep[k]) cur.push(p);
      else {
        if (cur.length) pieces.push(cur);
        cur = [];
      }
    });
    if (cur.length) pieces.push(cur);
    if (run.closed && keep[0] && keep[keep.length - 1] && pieces.length > 1) pieces[0] = [...(pieces.pop() as Pt[]), ...pieces[0]];
    for (const pc of pieces) if (pc.length > 2) out += toD(simplify(pc), false);
  }
  return touched ? out : null;
}

function cutBy(prims: Prim[], gone: (p: Pt) => boolean): Prim[] {
  const out: Prim[] = [];
  for (const p of prims) {
    if (p.kind === 'circle' && p.r < 1) {
      if (!gone([p.cx, p.cy])) out.push(p);
      continue;
    }
    const [d, s] = shapes(p);
    const cd = cutD(d, gone);
    if (cd === null) {
      out.push(p);
      continue;
    }
    if (cd) out.push(path(cd, { sharp: cutD(s, gone) || cd }));
  }
  return out;
}

const cut = (prims: Prim[], holes: Hole[]): Prim[] => cutBy(prims, (p) => holes.some((h) => inHole(p, h)));

function clear(details: Prim[], bodies: Prim[]): Prim[] {
  const ring = bodies.flatMap((b) => sample(shapes(b)[0]).flatMap((r) => r.pts));
  return cutBy(details, (p) => ring.some((q) => dhypot(p[0] - q[0], p[1] - q[1]) < 1.75));
}

const badge = (prims: Prim[], mark: Prim[]): Prim[] => [...cut(prims, [{ x: 18, y: 18, r: 5.75 }]), ...mark];

const node = (x: number, y: number, r = 2.5): Prim[] => body(circle(x, y, r));
const headLeft = (x: number, y: number): Prim => poly([[x + 2.5, y - 2.5], [x, y], [x + 2.5, y + 2.5]]);
const headRight = (x: number, y: number): Prim => poly([[x - 2.5, y - 2.5], [x, y], [x - 2.5, y + 2.5]]);
const plusAt = (x: number, y: number): Prim[] => [line(x - 2.75, y, x + 2.75, y), line(x, y - 2.75, x, y + 2.75)];
const xAt = (x: number, y: number): Prim[] => [line(x - 2, y - 2, x + 2, y + 2), line(x + 2, y - 2, x - 2, y + 2)];

const g = (prims: Prim[], ...inner: Prim[]): Prim[] => {
  const b = prims.filter((p) => p.role === 'body');
  return [...b, ...clear(prims.filter((p) => p.role !== 'body'), b), ...inner];
};

const PLUS = plusAt(18, 18);
const MINUS = [line(15.25, 18, 20.75, 18)];
const CHECK = [poly([[15.5, 18], [17.25, 19.75], [20.5, 16.25]])];

const branch = (): Prim[] => g([
  line(6, 2.5, 6, 16),
  ...node(6, 18.5),
  ...node(18, 5.5),
  path('M18 8V9A4 4 0 0 1 14 13H9A3 3 0 0 0 6 16'),
]);
const merge = (): Prim[] => g([...node(6, 5.5), ...node(18, 18.5), line(6, 8, 6, 21.5), path('M6 9A9.5 9.5 0 0 0 15.5 18.5')]);
const prLeft = (): Prim[] => [...node(6, 5.5), line(6, 8, 6, 16), ...node(6, 18.5)];
const PR_PATH = 'M18 16V8A2.5 2.5 0 0 0 15.5 5.5H11.5';

export const git = defineIcons('git', {
  diff: { tags: ['changes', 'patch'], draw: [line(12, 3, 12, 13), line(7, 8, 17, 8), line(7, 19.5, 17, 19.5)] },
  'git-arrow-right': {
    tags: ['push', 'commit'],
    draw: g([...node(5.5, 12, 3), line(8.5, 12, 20.5, 12), headRight(20.5, 12)]),
  },
  'git-branch': { tags: ['version control'], draw: branch() },
  'git-branch-check': { tags: ['version control'], draw: badge(branch(), CHECK) },
  'git-branch-minus': { tags: ['version control', 'delete'], draw: badge(branch(), MINUS) },
  'git-branch-plus': { tags: ['version control', 'new'], draw: badge(branch(), PLUS) },
  'git-check': {
    tags: ['commit', 'passed'],
    draw: g([...body(circle(12, 12, 5)), line(2.5, 12, 7, 12), line(17, 12, 21.5, 12)], poly([[9.75, 12], [11.25, 13.5], [14.25, 10.5]])),
  },
  'git-commit-horizontal': { tags: ['version control'], draw: g([...node(12, 12, 3.5), line(2.5, 12, 8.5, 12), line(15.5, 12, 21.5, 12)]) },
  'git-commit-vertical': { tags: ['version control'], draw: g([...node(12, 12, 3.5), line(12, 2.5, 12, 8.5), line(12, 15.5, 12, 21.5)]) },
  'git-compare': {
    tags: ['diff', 'version control'],
    draw: g([
      ...node(5.5, 5.5),
      ...node(18.5, 18.5),
      path('M11 5.5H16A2.5 2.5 0 0 1 18.5 8V16'),
      headLeft(11, 5.5),
      path('M13 18.5H8A2.5 2.5 0 0 1 5.5 16V8'),
      headRight(13, 18.5),
    ]),
  },
  'git-compare-arrows': {
    tags: ['diff', 'swap'],
    draw: g([
      ...node(18.5, 6),
      line(3, 6, 13, 6),
      headRight(13, 6),
      ...node(5.5, 18),
      line(21, 18, 11, 18),
      headLeft(11, 18),
    ]),
  },
  'git-connection': {
    tags: ['network', 'link'],
    draw: g([
      ...node(12, 12),
      circle(12, 4, 2),
      circle(5, 18.5, 2),
      circle(19, 18.5, 2),
      line(12, 9.5, 12, 6),
      line(10.17, 13.7, 6.47, 17.14),
      line(13.83, 13.7, 17.53, 17.14),
    ]),
  },
  'git-fork': {
    tags: ['version control', 'copy'],
    draw: g([
      ...node(6, 5.5),
      ...node(18, 5.5),
      ...node(12, 18.5),
      path('M6 8V9.5A2.5 2.5 0 0 0 8.5 12H15.5A2.5 2.5 0 0 0 18 9.5V8'),
      line(12, 12, 12, 16),
    ]),
  },
  'git-graph': {
    tags: ['history', 'log'],
    draw: g([
      ...node(6, 4.5, 2),
      ...node(6, 12, 2),
      ...node(6, 19.5, 2),
      ...node(18, 12, 2),
      line(6, 6.5, 6, 10),
      line(6, 14, 6, 17.5),
      path('M8 4.5H13A5 5 0 0 1 18 9.5V10'),
      path('M18 14V14.5A5 5 0 0 1 13 19.5H8'),
    ]),
  },
  'git-join': {
    tags: ['merge', 'combine'],
    draw: g([path('M3 5.5H5A7 7 0 0 1 12 12.5'), path('M3 18.5H5A7 7 0 0 0 12 11.5'), line(12, 12, 15.5, 12), ...node(18.5, 12)]),
  },
  'git-merge': { tags: ['version control'], draw: merge() },
  'git-merge-conflict': { tags: ['version control', 'error'], draw: g([...merge(), ...xAt(18, 6)]) },
  'git-merge-queue': { tags: ['version control', 'pending'], draw: g([...merge(), ...node(18, 5.5), line(18, 8, 18, 16)]) },
  'git-pull-request': { tags: ['pr', 'review'], draw: g([...prLeft(), ...node(18, 18.5), path(PR_PATH)]) },
  'git-pull-request-arrow': { tags: ['pr', 'review'], draw: g([...prLeft(), ...node(18, 18.5), path(PR_PATH), headLeft(11.5, 5.5)]) },
  'git-pull-request-closed': { tags: ['pr', 'rejected'], draw: g([...prLeft(), ...node(18, 18.5), line(18, 11.5, 18, 16), ...xAt(18, 6)]) },
  'git-pull-request-create': { tags: ['pr', 'new'], draw: g([...prLeft(), ...node(18, 18.5), line(18, 11.5, 18, 16), ...plusAt(18, 5.75)]) },
  'git-pull-request-create-arrow': {
    tags: ['pr', 'new'],
    draw: g([...prLeft(), path('M18 13V8A2.5 2.5 0 0 0 15.5 5.5H11.5'), headLeft(11.5, 5.5), ...plusAt(18, 18.5)]),
  },
  'git-pull-request-draft': { tags: ['pr', 'wip'], draw: g([...prLeft(), ...node(18, 18.5), dot(18, 6), dot(18, 11)]) },
  'git-pull-request-plus': {
    tags: ['pr', 'add'],
    draw: g([...node(6, 5.5), line(6, 8, 6, 13), ...plusAt(6, 18.5), ...node(18, 18.5), path(PR_PATH), headLeft(11.5, 5.5)]),
  },
  'git-refresh': {
    tags: ['sync', 'fetch'],
    draw: g([
      ...node(12, 12, 2.5),
      path('M3.5 12A8.5 8.5 0 0 1 19.5 8'),
      poly([[19.5, 3.5], [19.5, 8], [15, 8]]),
      path('M20.5 12A8.5 8.5 0 0 1 4.5 16'),
      poly([[4.5, 20.5], [4.5, 16], [9, 16]]),
    ]),
  },
  'git-return': {
    tags: ['revert', 'undo'],
    draw: g([...node(18.5, 6), path('M18.5 8.5V13.75A3.5 3.5 0 0 1 15 17.25H5'), headLeft(5, 17.25)]),
  },
  'git-x': {
    tags: ['commit', 'failed'],
    draw: g([...body(circle(12, 12, 5)), line(2.5, 12, 7, 12), line(17, 12, 21.5, 12)], line(10.25, 10.25, 13.75, 13.75), line(13.75, 10.25, 10.25, 13.75)),
  },
});
