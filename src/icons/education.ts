import { body, circle, defineIcons, line, path, poly, rect, type Prim } from '../core.ts';

const BEAD = 1.5;
/** A rod across the abacus frame with round beads slid along it. The rod stops at each bead. */
const rod = (y: number, beads: number[]): Prim[] => {
  const out: Prim[] = [];
  let x = 3;
  for (const b of beads) {
    if (b - BEAD - x > 1) out.push(line(x, y, b - BEAD, y));
    out.push(circle(b, y, BEAD));
    x = b + BEAD;
  }
  if (21 - x > 1) out.push(line(x, y, 21, y));
  return out;
};

export const education = defineIcons('education', {
  abacus: {
    tags: ['math', 'counting'],
    draw: [...body(rect(3, 3, 18, 18, 2.5)), ...rod(8.5, [7.5, 13]), ...rod(15.5, [11, 16.5])],
  },
  backpack: {
    tags: ['school', 'bag'],
    draw: [
      ...body(rect(4.5, 6.5, 15, 15, 4)),
      path('M9 6.5V5.5A3 3 0 0 1 15 5.5V6.5'),
      poly([[8, 21.5], [8, 14, 1.5], [16, 14, 1.5], [16, 21.5]]),
      line(8, 17.5, 16, 17.5),
    ],
  },
  'graduation-cap': {
    tags: ['school', 'degree', 'university'],
    draw: [
      ...body(poly([[12, 4], [22, 9], [12, 14], [2, 9]], { closed: true, r: 1 })),
      path('M6 11V16C6 17.75 8.75 19 12 19S18 17.75 18 16V11', { sharp: 'M6 11V17.5L12 19L18 17.5V11' }),
      line(21, 9.5, 21, 15),
    ],
  },
  student: {
    tags: ['learner', 'pupil'],
    draw: [
      ...body(poly([[12, 2.5], [20, 6], [12, 9.5], [4, 6]], { closed: true, r: 0.75 })),
      path('M8.5 8V10.5A3.5 3.5 0 0 0 15.5 10.5V8'),
      path('M4.5 21.5V20.5A4.5 4.5 0 0 1 9 16H15A4.5 4.5 0 0 1 19.5 20.5V21.5'),
    ],
  },
  teacher: {
    tags: ['tutor', 'lecture'],
    draw: [
      ...body(rect(9.5, 2.5, 12, 9, 1.5)),
      line(15.5, 6, 18.5, 6),
      line(15.5, 9, 18.5, 9),
      circle(5.5, 10.5, 2.5),
      path('M2.5 21.5V19.5A3.5 3.5 0 0 1 6 16H9'),
      line(9, 16, 14, 10),
      line(16, 11.5, 15, 15.5),
      line(19.5, 11.5, 20.5, 15.5),
    ],
  },
  presentation: {
    tags: ['slides'],
    draw: [...body(rect(4, 3.5, 16, 11.5, 2)), line(2.5, 3.5, 21.5, 3.5), line(12, 15, 12, 17), poly([[8, 21], [12, 17, 0.5], [16, 21]])],
  },
});
