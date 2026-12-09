/**
 * Parallax Icons core: drawing primitives, the corner-rounding polyline, and
 * a renderer that turns one drawing into every style, corner and container.
 *
 * Every icon is drawn once, as primitives on a 24x24 grid. A primitive is
 * either the `body` (the closed main shape that carries weight in the layer,
 * duotone and fill styles) or a `detail` (lines that stay a line). All styles
 * and both corner cuts are derived from that one drawing, so a family never
 * drifts apart.
 *
 * The code is framework free. `renderIcon` returns a small element tree that
 * `toSvg` serialises and the React binding maps to elements.
 */

/**
 * `body` is the closed main shape, `detail` a line that stays a line.
 * A shape whose outline is cut open (around a badge or an `-off` slash) is
 * drawn as `edge` lines, and its uncut closed shape is given as `plate`: the
 * plate carries the weight in the layer, duotone and fill styles and is never
 * stroked, the edges are drawn only where lines are drawn.
 */
import { dacos, dcos, dhypot, dsin, dtan } from './math.ts';
export { dacos, dasin, datan, datan2, dcos, dhypot, dsin, dtan } from './math.ts';

export type Role = 'body' | 'detail' | 'plate' | 'edge';
export type Variant = 'stroke' | 'layer' | 'duotone' | 'fill';
export type Corners = 'rounded' | 'sharp';
export type Container = 'none' | 'square' | 'circle';

/** A polyline vertex: x, y and an optional corner radius for that vertex. */
export type Point = [number, number] | [number, number, number];

export type Prim =
  | { kind: 'rect'; x: number; y: number; w: number; h: number; r: number; role: Role }
  | { kind: 'circle'; cx: number; cy: number; r: number; role: Role }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; role: Role }
  | { kind: 'path'; d: string; sharp: string; closed: boolean; role: Role };

export interface IconDef {
  name: string;
  category: string;
  tags: string[];
  prims: Prim[];
}

export interface RenderOptions {
  variant?: Variant;
  corners?: Corners;
  container?: Container;
  strokeWidth?: number;
  size?: number | string;
  /** Prefix for mask ids. Must be unique per rendered icon on a page. */
  idPrefix?: string;
}

export interface SvgNode {
  tag: string;
  attrs: Record<string, string | number>;
  children?: SvgNode[];
}

/* ------------------------------------------------------------------ */
/* Spec constants                                                      */
/* ------------------------------------------------------------------ */

export const GRID = 24;
export const DEFAULT_STROKE = 1.75;
/** The layer style's plate sits this far right and down: the parallax offset. */
export const LAYER_OFFSET = 1.5;
export const LAYER_OPACITY = 0.2;
export const DUOTONE_OPACITY = 0.3;
/** Glyph scale inside a square or circle container. */
export const CONTAINER_SCALE = 0.58;

/* ------------------------------------------------------------------ */
/* Primitive builders                                                  */
/* ------------------------------------------------------------------ */

export function rect(x: number, y: number, w: number, h: number, r = 0, role: Role = 'detail'): Prim {
  return { kind: 'rect', x, y, w, h, r, role };
}

export function circle(cx: number, cy: number, r: number, role: Role = 'detail'): Prim {
  return { kind: 'circle', cx, cy, r, role };
}

export function line(x1: number, y1: number, x2: number, y2: number): Prim {
  return { kind: 'line', x1, y1, x2, y2, role: 'detail' };
}

/** A round dot that reads at 16px. Drawn as a tiny stroked circle. */
export function dot(x: number, y: number): Prim {
  return { kind: 'circle', cx: x, cy: y, r: 0.6, role: 'detail' };
}

/** A hand-written path. Pass `sharp` when the sharp cut differs. */
export function path(d: string, opts: { role?: Role; sharp?: string } = {}): Prim {
  const closed = /z\s*$/i.test(d.trim());
  return { kind: 'path', d, sharp: opts.sharp ?? d, closed, role: opts.role ?? 'detail' };
}

/**
 * A polyline or polygon whose corners are rounded on the radius ladder.
 * The sharp cut is the same points with every radius at zero.
 */
export function poly(points: Point[], opts: { closed?: boolean; r?: number; role?: Role } = {}): Prim {
  const closed = opts.closed ?? false;
  const r = opts.r ?? 0;
  return {
    kind: 'path',
    d: polyPath(points, closed, r, false),
    sharp: polyPath(points, closed, r, true),
    closed,
    role: opts.role ?? 'detail',
  };
}

/** Marks primitives as the body of the drawing. */
export function body(...prims: Prim[]): Prim[] {
  return prims.map((p) => ({ ...p, role: 'body' as Role }));
}

/* ------------------------------------------------------------------ */
/* Composition                                                         */
/* ------------------------------------------------------------------ */

type Xf = { s: number; dx: number; dy: number };

const PATH_TOKEN = /([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/g;
const ARGS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

/** Scales and moves a path string. Coordinates change, the stroke does not. */
function xfPath(d: string, t: Xf): string {
  const tokens = [...d.matchAll(PATH_TOKEN)].map((m): string | number => m[1] ?? Number(m[2]));
  let out = '';
  let cmd = '';
  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i];
    if (typeof tok === 'string') {
      cmd = tok;
      i++;
      if (cmd === 'Z' || cmd === 'z') {
        out += cmd;
        continue;
      }
    }
    const up = cmd.toUpperCase();
    const rel = cmd !== up;
    const n = ARGS[up];
    const a = tokens.slice(i, i + n) as number[];
    i += n;
    const X = (v: number) => fmt(rel ? v * t.s : v * t.s + t.dx);
    const Y = (v: number) => fmt(rel ? v * t.s : v * t.s + t.dy);
    let args: string[];
    switch (up) {
      case 'H':
        args = [X(a[0])];
        break;
      case 'V':
        args = [Y(a[0])];
        break;
      case 'A':
        args = [fmt(a[0] * t.s), fmt(a[1] * t.s), fmt(a[2]), String(a[3]), String(a[4]), X(a[5]), Y(a[6])];
        break;
      default:
        args = a.map((v, k) => (k % 2 === 0 ? X(v) : Y(v)));
    }
    out += `${cmd}${args.join(' ')}`;
    // After M, extra pairs are implicit L (or l).
    if (up === 'M') cmd = rel ? 'l' : 'L';
  }
  return out;
}

function xf(p: Prim, t: Xf): Prim {
  switch (p.kind) {
    case 'rect':
      return { ...p, x: p.x * t.s + t.dx, y: p.y * t.s + t.dy, w: p.w * t.s, h: p.h * t.s, r: p.r * t.s };
    case 'circle':
      return { ...p, cx: p.cx * t.s + t.dx, cy: p.cy * t.s + t.dy, r: p.r === 0.6 ? 0.6 : p.r * t.s };
    case 'line':
      return { ...p, x1: p.x1 * t.s + t.dx, y1: p.y1 * t.s + t.dy, x2: p.x2 * t.s + t.dx, y2: p.y2 * t.s + t.dy };
    case 'path':
      return { ...p, d: xfPath(p.d, t), sharp: xfPath(p.sharp, t) };
  }
}

/**
 * Scales a drawing by `s` around the point (cx, cy) and then moves it so that
 * point lands on (x, y). Stroke width is untouched, so a shrunk glyph keeps the
 * set's line weight. Dots keep their size.
 */
export function place(prims: Prim[], s: number, x = 12, y = 12, cx = 12, cy = 12): Prim[] {
  return prims.map((p) => xf(p, { s, dx: x - cx * s, dy: y - cy * s }));
}

/** Shifts a drawing without scaling it. */
export function shift(prims: Prim[], dx: number, dy: number): Prim[] {
  return prims.map((p) => xf(p, { s: 1, dx, dy }));
}

/** Inner glyph scale for `inCircle` and `inSquare`. */
export const FRAME_SCALE = 0.6;

/** A glyph drawn inside a circle. The circle is the body, the glyph its detail. */
export function inCircle(prims: Prim[]): Prim[] {
  return [circle(12, 12, 9.5, 'body'), ...place(detail(prims), FRAME_SCALE)];
}

/** A glyph drawn inside a rounded square. */
export function inSquare(prims: Prim[]): Prim[] {
  return [rect(3, 3, 18, 18, 4.5, 'body'), ...place(detail(prims), FRAME_SCALE)];
}

/** The uncut closed shape behind a cut outline. See `Role`. */
export function plate(...prims: Prim[]): Prim[] {
  return prims.map((p) => ({ ...p, role: 'plate' as Role }));
}

/** The cut, open outline drawn in front of a `plate`. See `Role`. */
export function edge(...prims: Prim[]): Prim[] {
  return prims.map((p) => ({ ...p, role: 'edge' as Role }));
}

/** Marks primitives as detail lines. Plates have no line, so they are dropped. */
export function detail(prims: Prim[]): Prim[] {
  return prims.filter((p) => p.role !== 'plate').map((p) => ({ ...p, role: 'detail' as Role }));
}

/** Regular polygon or star points around a centre, first point straight up. */
export function radial(cx: number, cy: number, radii: number[], count: number, rotate = 0): Point[] {
  const pts: Point[] = [];
  const n = count * radii.length;
  for (let i = 0; i < n; i++) {
    const a = ((i / n) * 360 - 90 + rotate) * (Math.PI / 180);
    const rad = radii[i % radii.length];
    pts.push([cx + rad * dcos(a), cy + rad * dsin(a)]);
  }
  return pts;
}

export function defineIcons(
  category: string,
  defs: Record<string, { tags?: string[]; draw: Prim[] }>,
): Record<string, IconDef> {
  const out: Record<string, IconDef> = {};
  for (const [name, def] of Object.entries(defs)) {
    out[name] = { name, category, tags: def.tags ?? [], prims: def.draw };
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Corner rounding                                                     */
/* ------------------------------------------------------------------ */

function fmt(n: number): string {
  const v = Math.round(n * 1000) / 1000;
  return Object.is(v, -0) ? '0' : String(v);
}

function polyPath(points: Point[], closed: boolean, defaultR: number, sharp: boolean): string {
  const n = points.length;
  type Corner = { a: [number, number]; b: [number, number]; r: number; sweep: 0 | 1 } | null;
  const corners: Corner[] = points.map((pt, i) => {
    if (sharp) return null;
    if (!closed && (i === 0 || i === n - 1)) return null;
    const r = pt[2] ?? defaultR;
    if (r <= 0) return null;
    const prev = points[(i - 1 + n) % n];
    const next = points[(i + 1) % n];
    const v1x = prev[0] - pt[0];
    const v1y = prev[1] - pt[1];
    const v2x = next[0] - pt[0];
    const v2y = next[1] - pt[1];
    const l1 = dhypot(v1x, v1y);
    const l2 = dhypot(v2x, v2y);
    if (l1 === 0 || l2 === 0) return null;
    const cos = (v1x * v2x + v1y * v2y) / (l1 * l2);
    const theta = dacos(Math.max(-1, Math.min(1, cos)));
    if (theta > Math.PI - 1e-3) return null;
    const half = dtan(theta / 2);
    let t = r / half;
    const limit = Math.min(l1, l2) / 2;
    if (t > limit) t = limit;
    const rEff = t * half;
    const cross = (pt[0] - prev[0]) * (next[1] - pt[1]) - (pt[1] - prev[1]) * (next[0] - pt[0]);
    return {
      a: [pt[0] + (v1x / l1) * t, pt[1] + (v1y / l1) * t],
      b: [pt[0] + (v2x / l2) * t, pt[1] + (v2y / l2) * t],
      r: rEff,
      sweep: cross > 0 ? 1 : 0,
    };
  });

  const seg = (i: number): string => {
    const c = corners[i];
    const p = points[i];
    if (!c) return `L${fmt(p[0])} ${fmt(p[1])}`;
    return `L${fmt(c.a[0])} ${fmt(c.a[1])}A${fmt(c.r)} ${fmt(c.r)} 0 0 ${c.sweep} ${fmt(c.b[0])} ${fmt(c.b[1])}`;
  };

  if (!closed) {
    let d = `M${fmt(points[0][0])} ${fmt(points[0][1])}`;
    for (let i = 1; i < n; i++) d += seg(i);
    return d;
  }
  const c0 = corners[0];
  const start = c0 ? c0.b : [points[0][0], points[0][1]];
  let d = `M${fmt(start[0])} ${fmt(start[1])}`;
  for (let i = 1; i < n; i++) d += seg(i);
  if (c0) d += `L${fmt(c0.a[0])} ${fmt(c0.a[1])}A${fmt(c0.r)} ${fmt(c0.r)} 0 0 ${c0.sweep} ${fmt(c0.b[0])} ${fmt(c0.b[1])}`;
  return d + 'Z';
}

/* ------------------------------------------------------------------ */
/* Renderer                                                            */
/* ------------------------------------------------------------------ */

function isBody(p: Prim): boolean {
  if (p.role === 'plate') return true;
  if (p.role !== 'body') return false;
  if (p.kind === 'line') return false;
  if (p.kind === 'path') return p.closed;
  return true;
}

function primNode(p: Prim, corners: Corners): SvgNode {
  switch (p.kind) {
    case 'rect': {
      const attrs: Record<string, string | number> = { x: fmt(p.x), y: fmt(p.y), width: fmt(p.w), height: fmt(p.h) };
      if (corners === 'rounded' && p.r > 0) attrs.rx = fmt(p.r);
      return { tag: 'rect', attrs };
    }
    case 'circle':
      return { tag: 'circle', attrs: { cx: fmt(p.cx), cy: fmt(p.cy), r: fmt(p.r) } };
    case 'line':
      return { tag: 'line', attrs: { x1: fmt(p.x1), y1: fmt(p.y1), x2: fmt(p.x2), y2: fmt(p.y2) } };
    case 'path':
      return { tag: 'path', attrs: { d: corners === 'sharp' ? p.sharp : p.d } };
  }
}

const FULL = { x: -4, y: -4, width: 32, height: 32 };

function mask(id: string, children: SvgNode[]): SvgNode {
  return {
    tag: 'mask',
    attrs: { id, maskUnits: 'userSpaceOnUse', ...FULL },
    children: [{ tag: 'rect', attrs: { ...FULL, fill: 'white', stroke: 'none' } }, ...children],
  };
}

function group(attrs: Record<string, string | number>, children: SvgNode[]): SvgNode {
  return { tag: 'g', attrs, children };
}

function glyph(def: IconDef, variant: Variant, corners: Corners, id: string): SvgNode[] {
  const bodies = def.prims.filter(isBody);
  // Edges are the cut outline of a plate: drawn as lines, left out where the plate is solid.
  const details = def.prims.filter((p) => !isBody(p) && p.role !== 'edge');
  const all = def.prims.filter((p) => p.role !== 'plate').map((p) => primNode(p, corners));
  const bodyNodes = bodies.map((p) => primNode(p, corners));
  const detailNodes = details.map((p) => primNode(p, corners));
  if (bodies.length === 0 || variant === 'stroke') return all;

  if (variant === 'layer') {
    return [
      group(
        { transform: `translate(${LAYER_OFFSET} ${LAYER_OFFSET})`, fill: 'currentColor', opacity: LAYER_OPACITY },
        bodyNodes.map(clone),
      ),
      ...all,
    ];
  }
  if (variant === 'duotone') {
    return [group({ fill: 'currentColor', opacity: DUOTONE_OPACITY }, bodyNodes), ...detailNodes];
  }
  // fill: the body is solid, details inside it are cut out of it, details
  // outside it stay drawn.
  const knock = `${id}-k`;
  const outside = `${id}-o`;
  const out: SvgNode[] = [
    { tag: 'defs', attrs: {}, children: [
      mask(knock, [group({ stroke: 'black', fill: 'none' }, detailNodes.map(clone))]),
      mask(outside, [group({ stroke: 'black', fill: 'black' }, bodyNodes.map(clone))]),
    ] },
    group({ fill: 'currentColor', mask: `url(#${knock})` }, bodyNodes),
  ];
  if (detailNodes.length) out.push(group({ mask: `url(#${outside})` }, detailNodes));
  return out;
}

function clone(n: SvgNode): SvgNode {
  return { tag: n.tag, attrs: { ...n.attrs }, children: n.children?.map(clone) };
}

export function renderIcon(def: IconDef, opts: RenderOptions = {}): SvgNode {
  const variant = opts.variant ?? 'stroke';
  const corners = opts.corners ?? 'rounded';
  const container = opts.container ?? 'none';
  const sw = opts.strokeWidth ?? DEFAULT_STROKE;
  const size = opts.size ?? GRID;
  const id = opts.idPrefix ?? `pxi-${def.name}`;

  const root: SvgNode = {
    tag: 'svg',
    attrs: {
      xmlns: 'http://www.w3.org/2000/svg',
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': fmt(sw),
      'stroke-linecap': corners === 'sharp' ? 'square' : 'round',
      'stroke-linejoin': corners === 'sharp' ? 'miter' : 'round',
    },
    children: [],
  };

  if (container === 'none') {
    root.children = glyph(def, variant, corners, id);
    return root;
  }

  const shape: Prim =
    container === 'square' ? rect(2.5, 2.5, 19, 19, 5.5, 'body') : circle(12, 12, 9.75, 'body');
  const shapeNode = primNode(shape, corners);
  const s = CONTAINER_SCALE;
  const inner = group(
    {
      transform: `translate(12 12) scale(${s}) translate(-12 -12)`,
      'stroke-width': fmt(sw / s),
    },
    glyph(def, 'stroke', corners, `${id}-g`),
  );

  if (variant === 'stroke') {
    root.children = [shapeNode, inner];
  } else if (variant === 'layer') {
    root.children = [
      group(
        { transform: `translate(${LAYER_OFFSET} ${LAYER_OFFSET})`, fill: 'currentColor', opacity: LAYER_OPACITY },
        [clone(shapeNode)],
      ),
      shapeNode,
      inner,
    ];
  } else if (variant === 'duotone') {
    root.children = [group({ fill: 'currentColor', opacity: DUOTONE_OPACITY, stroke: 'none' }, [shapeNode]), inner];
  } else {
    const knock = `${id}-c`;
    const cut = clone(inner);
    cut.attrs.stroke = 'black';
    root.children = [
      { tag: 'defs', attrs: {}, children: [mask(knock, [cut])] },
      group({ fill: 'currentColor', mask: `url(#${knock})` }, [shapeNode]),
    ];
  }
  return root;
}

/* ------------------------------------------------------------------ */
/* Serialisation                                                       */
/* ------------------------------------------------------------------ */

function esc(v: string | number): string {
  return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

export function toSvg(node: SvgNode): string {
  const attrs = Object.entries(node.attrs)
    .map(([k, v]) => ` ${k}="${esc(v)}"`)
    .join('');
  if (!node.children || node.children.length === 0) return `<${node.tag}${attrs}/>`;
  return `<${node.tag}${attrs}>${node.children.map(toSvg).join('')}</${node.tag}>`;
}

/** kebab-name to PascalCase component name. */
export function componentName(name: string): string {
  return name.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase());
}
