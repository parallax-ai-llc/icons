import { body, circle, dcos, defineIcons, dsin, line, path, poly, rect, shift } from '../core.ts';
import type { Point, Prim } from '../core.ts';

function turn(pts: Point[], deg: number, cx: number, cy: number): Point[] {
  const a = (deg * Math.PI) / 180;
  const c = dcos(a);
  const n = dsin(a);
  return pts.map((p) => {
    const x = cx + p[0] * c - p[1] * n;
    const y = cy + p[0] * n + p[1] * c;
    return p.length === 3 ? [x, y, p[2]] : [x, y];
  });
}
const seg = (a: Point[]) => line(a[0][0], a[0][1], a[1][0], a[1][1]);

const PAN_L = 'M2.5 14.5L5.5 7.5L8.5 14.5A3 3 0 0 1 2.5 14.5Z';
const PAN_R = 'M15.5 14.5L18.5 7.5L21.5 14.5A3 3 0 0 1 15.5 14.5Z';
const tilted = (flip: boolean): Prim[] => {
  const d = flip ? -1.625 : 1.625;
  return [
    line(12, 3.5, 12, 20.5),
    line(7.5, 20.5, 16.5, 20.5),
    line(4, 6.5 + d * (8 / 6.5), 20, 6.5 - d * (8 / 6.5)),
    ...shift(body(path(PAN_L)), 0, d),
    ...shift(body(path(PAN_R)), 0, -d),
  ];
};

// The head sits square on the end of the handle, with a band near each face, over a sound block.
const GAVEL = (deg: number, x: number, y: number) => [
  ...body(poly(turn([[-5.5, -2.75, 1.25], [5.5, -2.75, 1.25], [5.5, 2.75, 1.25], [-5.5, 2.75, 1.25]], deg, x, y), { closed: true })),
  seg(turn([[-2.75, -2.75], [-2.75, 2.75]], deg, x, y)),
  seg(turn([[2.75, -2.75], [2.75, 2.75]], deg, x, y)),
  seg(turn([[0, 2.75], [0, 12]], deg, x, y)),
];

export const law = defineIcons('law', {
  copyright: { tags: ['license', 'legal'], draw: [...body(circle(12, 12, 9.5)), path('M14.75 9.5A3.75 3.75 0 1 0 14.75 14.5')] },
  gavel: { tags: ['judge', 'court', 'auction'], draw: [...GAVEL(-45, 10.25, 9), ...body(rect(3, 18, 9.5, 3.5, 1.25))] },
  scale: {
    tags: ['legal', 'balance'],
    draw: [
      line(12, 3.5, 12, 20.5), line(7.5, 20.5, 16.5, 20.5), line(4, 6.5, 20, 6.5),
      ...body(path('M2.5 14.5L5.5 7.5L8.5 14.5A3 3 0 0 1 2.5 14.5Z'), path('M15.5 14.5L18.5 7.5L21.5 14.5A3 3 0 0 1 15.5 14.5Z')),
    ],
  },
  'scale-unbalanced': { tags: ['legal', 'unfair', 'bias'], draw: tilted(false) },
  'scale-unbalanced-flip': { tags: ['legal', 'unfair', 'bias'], draw: tilted(true) },
  signature: {
    tags: ['sign', 'autograph', 'contract'],
    draw: [
      path('M3 16C5 12.5 7 8.5 6.5 6.5C6 4.75 4 6 4.25 9.5C4.5 13.5 6.5 16.5 8.25 16.5C10 16.5 10.25 12.5 11.75 12.5C13.25 12.5 13 15.5 14.5 15.5C16 15.5 17 13.5 18.25 13.5C19.25 13.5 19.75 14.5 21 14.5'),
      line(3, 20.5, 21, 20.5),
    ],
  },
});
