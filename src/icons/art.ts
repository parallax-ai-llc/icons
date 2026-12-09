import { body, circle, dasin, dcos, defineIcons, dhypot, dot, dsin, edge, line, path, plate, poly, radial, rect, type Point, type Prim } from '../core.ts';

const f = (n: number) => Math.round(n * 1000) / 1000;

const ANCHOR = 3.5;

function anchor(x: number, y: number): Prim {
  return rect(x - ANCHOR / 2, y - ANCHOR / 2, ANCHOR, ANCHOR, 0.75, 'body');
}

function anchored(points: Point[]): Prim[] {
  const out: Prim[] = points.map(([x, y]) => anchor(x, y));
  const gap = ANCHOR / 2 + 1;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const d = dhypot(dx, dy);
    const ux = dx / d;
    const uy = dy / d;
    out.push(...edge(line(a[0] + ux * gap, a[1] + uy * gap, b[0] - ux * gap, b[1] - uy * gap)));
  });
  return [...plate(poly(points, { closed: true })), ...out];
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number): Prim {
  const p = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${f(cx + r * dcos(a))} ${f(cy + r * dsin(a))}`;
  };
  return path(`M${p(a0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p(a1)}`);
}

function vectorCircle(): Prim[] {
  const r = 8;
  const cut = (dasin(2.75 / r) * 180) / Math.PI;
  const out: Prim[] = [];
  for (const a of [-90, 0, 90, 180]) {
    const rad = (a * Math.PI) / 180;
    out.push(anchor(12 + r * dcos(rad), 12 + r * dsin(rad)));
    out.push(...edge(arc(12, 12, r, a + cut, a + 90 - cut)));
  }
  return [...plate(circle(12, 12, r)), ...out];
}

function easel(): Prim[] {
  return [...body(rect(3.5, 3, 17, 11.5, 1.5)), line(8, 14.5, 5.5, 21.5), line(16, 14.5, 18.5, 21.5), line(12, 14.5, 12, 19)];
}

function joinShape(d: string): Prim[] {
  return body(path(d));
}

const BROOM: Point[] = [[11.73, 8.73, 1], [15.27, 12.27, 1], [11.38, 19.7, 1], [4.3, 12.62, 1]];

export const art = defineIcons('art', {
  blur: {
    tags: ['soften', 'focus'],
    draw: [
      ...body(circle(12, 12, 9.5)),
      line(12, 2.5, 12, 21.5),
      line(14.75, 7.5, 19.5, 7.5),
      line(14.75, 12, 20.5, 12),
      line(14.75, 16.5, 19.5, 16.5),
    ],
  },
  brush: {
    tags: ['paint', 'wall', 'decorate'],
    draw: [
      ...body(poly([[5.5, 12.5], [18.5, 12.5], [18.5, 21.5, 1], [5.5, 21.5, 1]], { closed: true })),
      line(10, 17, 10, 21.5),
      line(14, 17, 14, 21.5),
      rect(7, 9, 10, 3.5, 1),
      rect(10, 2.5, 4, 6.5, 2),
    ],
  },
  'corner-chamfer': { tags: ['bevel', 'edge'], draw: [poly([[4, 20], [4, 10], [10, 4], [20, 4]])] },
  'corner-inverted': { tags: ['concave', 'edge'], draw: [path('M4 20V11A7 7 0 0 0 11 4H20')] },
  'corner-notch': { tags: ['cutout', 'edge'], draw: [poly([[4, 20], [4, 10], [10, 10], [10, 4], [20, 4]])] },
  'corner-sharp': { tags: ['edge', 'angle'], draw: [poly([[4, 20], [4, 4], [20, 4]])] },
  curves: {
    tags: ['levels', 'adjust', 'tone'],
    draw: [...body(rect(3, 3, 18, 18, 2.5)), path('M6.5 17.5C11 17.5 13 6.5 17.5 6.5')],
  },
  easel: { tags: ['canvas', 'painting'], draw: easel() },
  'easel-chart': {
    tags: ['presentation', 'board', 'graph'],
    draw: [...easel(), poly([[7, 11], [10, 7.5, 0.5], [13, 10, 0.5], [17, 6.5]])],
  },
  frame: {
    tags: ['artboard', 'crop'],
    draw: [line(8, 2.5, 8, 21.5), line(16, 2.5, 16, 21.5), line(2.5, 8, 21.5, 8), line(2.5, 16, 21.5, 16)],
  },
  'gradient-linear': {
    tags: ['fade', 'color'],
    draw: [
      ...body(rect(3, 3, 18, 18, 2.5)),
      line(8, 3, 8, 21),
      line(12.25, 6.5, 12.25, 9),
      line(12.25, 15, 12.25, 17.5),
      dot(16.5, 7.5),
      dot(16.5, 12),
      dot(16.5, 16.5),
    ],
  },
  lasso: {
    tags: ['select', 'selection'],
    draw: [
      path('M7.25 16.56A9.5 7 0 1 1 10.35 17.39'),
      circle(8.5, 18.5, 1.5),
      path('M7.5 19.75C7 21 5.75 21.5 4 21.5'),
    ],
  },
  'line-dashed': { tags: ['stroke', 'dash'], draw: [line(4, 20, 7, 17), line(10.5, 13.5, 13.5, 10.5), line(17, 7, 20, 4)] },
  'line-diamond-left-horizontal': {
    tags: ['arrowhead', 'marker', 'endpoint'],
    draw: [...body(poly(radial(6, 12, [3.5], 4), { closed: true, r: 0.5 })), line(9.5, 12, 21.5, 12)],
  },
  'line-dot-left-horizontal': {
    tags: ['marker', 'endpoint'],
    draw: [...body(circle(5.5, 12, 3)), line(8.5, 12, 21.5, 12)],
  },
  'line-triangle-left-horizontal': {
    tags: ['arrowhead', 'marker', 'endpoint'],
    draw: [...body(poly([[2.5, 12], [9, 8], [9, 16]], { closed: true, r: 0.75 })), line(9, 12, 21.5, 12)],
  },
  'paint-bucket': {
    tags: ['fill', 'color'],
    draw: [
      ...body(poly([[9.5, 4, 1], [18, 12.5, 1], [11.5, 19, 1.5], [3, 10.5, 1.5]], { closed: true })),
      line(7.5, 6, 16, 14.5),
      path('M20 15C20 15 21.5 17 21.5 18A1.5 1.5 0 0 1 18.5 18C18.5 17 20 15 20 15Z'),
    ],
  },
  'paint-roller': {
    tags: ['paint', 'wall', 'decorate'],
    draw: [
      ...body(rect(3, 3, 16, 6, 2)),
      poly([[19, 6], [20.5, 6, 1], [20.5, 11.5, 1], [12, 11.5, 1], [12, 14]]),
      rect(10.5, 14, 3, 7.5, 1.5),
    ],
  },
  paintbrush: {
    tags: ['paint', 'draw', 'artist'],
    draw: [
      ...body(poly([[10.59, 10.59, 0.5], [13.41, 13.41, 0.5], [9.5, 18.5, 2], [3.5, 20.5], [5.5, 14.5, 2]], { closed: true })),
      line(13.25, 10.75, 20.5, 3.5),
    ],
  },
  palette: {
    tags: ['color', 'theme'],
    draw: [
      ...body(path('M12 2.5A9.5 9.5 0 0 0 12 21.5C13.4 21.5 14 20.5 14 19.5C14 18 12.8 17.5 12.8 16.2C12.8 15 13.8 14 15 14H17.5A4 4 0 0 0 21.5 10C21.5 5.8 17.2 2.5 12 2.5Z')),
      dot(7.5, 11), dot(9.75, 7), dot(14.5, 6.75), dot(17.25, 10),
    ],
  },
  pipette: {
    tags: ['eyedropper', 'color picker'],
    draw: [
      ...body(poly([[12.6, 8.6], [15.4, 11.4], [7.9, 18.9, 1], [3.5, 20.5], [5.1, 16.1, 1]], { closed: true })),
      line(11, 7, 17, 13),
      path('M12.6 8.6L15.6 5.6A1.98 1.98 0 0 1 18.4 8.4L15.4 11.4'),
    ],
  },
  scaling: {
    tags: ['resize', 'scale'],
    draw: [
      rect(3, 3, 18, 18, 2.5),
      ...body(poly([[3, 13], [11, 13, 1], [11, 21], [3, 21, 2.5]], { closed: true })),
      line(14, 10, 17.5, 6.5),
      poly([[13, 6.5], [17.5, 6.5], [17.5, 11]]),
    ],
  },
  scribble: {
    tags: ['draw', 'doodle', 'sketch'],
    draw: [path('M3.5 16C6 10 8.5 6 10 7.5S7.5 17 10 17.5 15.5 7 17.5 8.5 15 18.5 20.5 15')],
  },
  spline: {
    tags: ['curve', 'bezier', 'path'],
    draw: [...body(circle(5, 19, 2), circle(19, 5, 2)), path('M5 17C5 10 19 14 19 7')],
  },
  spool: {
    tags: ['thread', 'sewing'],
    draw: [
      ...body(rect(5, 3, 14, 3, 1.5), rect(7, 6, 10, 12, 0), rect(5, 18, 14, 3, 1.5)),
      line(7, 9.25, 17, 9.25),
      line(7, 12, 17, 12),
      line(7, 14.75, 17, 14.75),
    ],
  },
  'square-round-corner': {
    tags: ['radius', 'corner'],
    draw: body(path('M3.5 3.5H13.5A7 7 0 0 1 20.5 10.5V20.5H3.5Z')),
  },
  'stroke-line-join-bevel': { draw: joinShape('M4 21V9.5L9.5 4H21V10H10V21Z') },
  'stroke-line-join-miter': { draw: joinShape('M4 21V4H21V10H10V21Z') },
  'stroke-line-join-round': { draw: joinShape('M4 21V10A6 6 0 0 1 10 4H21V10H10V21Z') },
  'swatch-book': {
    tags: ['colors', 'samples', 'palette'],
    draw: [
      ...body(rect(3, 3, 7, 18, 2)),
      dot(6.5, 17),
      poly([[10, 8], [14, 4, 1], [19, 9, 1], [10, 18]]),
      poly([[14, 14], [21, 14, 2], [21, 21, 2], [10, 21]]),
    ],
  },
  tangent: {
    tags: ['geometry', 'touch'],
    draw: [...body(circle(11, 13, 7)), line(11.5, 3.6, 20.4, 12.5)],
  },
  'vector-circle': { tags: ['ellipse', 'path'], draw: vectorCircle() },
  'vector-corner': {
    tags: ['anchor', 'node'],
    draw: [anchor(4.75, 4.75), line(4.75, 7.75, 4.75, 21), line(7.75, 4.75, 21, 4.75)],
  },
  'vector-distort': { tags: ['warp', 'transform'], draw: anchored([[5, 4.5], [19.5, 7], [17.5, 19.5], [4, 17]]) },
  'vector-point-minus': {
    tags: ['anchor', 'node', 'remove'],
    draw: [
      ...body(rect(8.5, 6.5, 5, 5, 1)),
      path('M2.5 15C4 11 6 9.5 8.5 9'),
      path('M13.5 9C16 9.5 18 11 19.5 14'),
      line(16, 19, 22, 19),
    ],
  },
  'vector-polygon': { tags: ['shape', 'path'], draw: anchored(radial(12, 12.5, [8.5], 5)) },
  'vector-skew': { tags: ['slant', 'transform'], draw: anchored([[8.5, 5], [20.5, 5], [15.5, 19], [3.5, 19]]) },
  'vector-square': { tags: ['shape', 'path'], draw: anchored([[5, 5], [19, 5], [19, 19], [5, 19]]) },
  wand: {
    tags: ['magic', 'tool'],
    draw: [
      ...body(
        poly([[3.543, 19.043], [12.793, 9.793], [14.207, 11.207], [4.957, 20.457]], { closed: true, r: 0.7 }),
        poly([[14.543, 8.043], [15.793, 6.793], [17.207, 8.207], [15.957, 9.457]], { closed: true, r: 0.7 }),
        circle(19.1, 4.9, 1.1),
      ),
    ],
  },
  'brush-cleaning': {
    tags: ['broom', 'sweep', 'clean'],
    draw: [
      ...body(poly(BROOM, { closed: true })),
      line(14.75, 9.25, 20.5, 3.5),
      line(10.32, 12.26, 6.9, 15.1),
      line(11.74, 13.68, 8.9, 17.1),
    ],
  },
});
