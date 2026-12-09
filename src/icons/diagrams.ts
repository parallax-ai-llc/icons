import { body, circle, dcos, defineIcons, dsin, line, path, poly, rect, type Prim } from '../core.ts';

const f = (n: number) => Math.round(n * 1000) / 1000;
const at = (cx: number, cy: number, r: number, a: number): [number, number] => [
  cx + r * dcos((a * Math.PI) / 180),
  cy + r * dsin((a * Math.PI) / 180),
];
function arc(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const [x0, y0] = at(cx, cy, r, a0);
  const [x1, y1] = at(cx, cy, r, a1);
  return `M${f(x0)} ${f(y0)}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${f(x1)} ${f(y1)}`;
}

const inputs = (x: number): Prim[] => [line(2, 9, x, 9), line(2, 15, x, 15)];
const andShape = (x: number): Prim =>
  path(`M${x + 1.5} 5H${x + 5.5}A7 7 0 0 1 ${x + 5.5} 19H${x + 1.5}A1.5 1.5 0 0 1 ${x} 17.5V6.5A1.5 1.5 0 0 1 ${x + 1.5} 5Z`, {
    sharp: `M${x} 5H${x + 5.5}A7 7 0 0 1 ${x + 5.5} 19H${x}Z`,
  });
const orShape = (x: number): Prim => path(`M${x} 5Q${x + 9} 5 ${x + 13.5} 12Q${x + 9} 19 ${x} 19Q${x + 3} 12 ${x} 5Z`);
const orBack = (x: number): number => x + 1.25;
const bubble = (x: number): Prim => circle(x, 12, 1.5);
const buffer = (): Prim => poly([[6, 5], [18, 12], [6, 19]], { closed: true, r: 1.5 });

const doc = (x0: number, y0: number, x1: number, y1: number): Prim => {
  const w = x1 - x0;
  const wave = `C${f(x1 - w * 0.22)} ${f(y1 - 2.5)} ${f(x1 - w * 0.35)} ${f(y1 + 2)} ${f(x0 + w / 2)} ${f(y1)}S${f(x0 + w * 0.2)} ${f(y1 - 2)} ${x0} ${f(y1 + 0.5)}`;
  return path(`M${x0 + 1.5} ${y0}H${x1 - 1.5}A1.5 1.5 0 0 1 ${x1} ${y0 + 1.5}V${f(y1 - 0.5)}${wave}V${y0 + 1.5}A1.5 1.5 0 0 1 ${x0 + 1.5} ${y0}Z`, {
    sharp: `M${x0} ${y0}H${x1}V${f(y1 - 0.5)}${wave}Z`,
  });
};

export const diagrams = defineIcons('diagrams', {
  'diagram-predecessor': {
    tags: ['dependency', 'before'],
    draw: [
      ...body(rect(3, 14.5, 18, 6.5, 2)),
      rect(3, 3, 6.5, 6.5, 1.5),
      poly([[12, 6.25], [16.5, 6.25, 2.5], [16.5, 11.5]]),
      poly([[14, 9], [16.5, 11.5], [19, 9]]),
    ],
  },
  'diagram-project': {
    tags: ['structure', 'plan'],
    draw: [...body(rect(3, 3, 6, 6, 1.5), rect(15, 3, 6, 6, 1.5), rect(9, 15, 6, 6, 1.5)), line(9, 6, 15, 6), line(12, 6, 12, 15)],
  },
  'diagram-subtask': {
    tags: ['child', 'hierarchy'],
    draw: [...body(rect(3, 3, 18, 6.5, 2), rect(10.5, 14.5, 10.5, 6.5, 2)), poly([[6.5, 9.5], [6.5, 17.75, 2.5], [10.5, 17.75]])],
  },
  'diagram-successor': {
    tags: ['dependency', 'after'],
    draw: [
      ...body(rect(3, 3, 18, 6.5, 2)),
      rect(14.5, 14.5, 6.5, 6.5, 1.5),
      poly([[7.5, 12], [7.5, 17.75, 2.5], [11.5, 17.75]]),
      poly([[9, 15.25], [11.5, 17.75], [9, 20.25]]),
    ],
  },
  'flow-delay': { tags: ['flowchart', 'wait'], draw: body(andShape(5.75)) },
  'flow-display': {
    tags: ['flowchart', 'output'],
    draw: body(path('M2.5 12L6.5 5H15A7 7 0 0 1 15 19H6.5Z')),
  },
  'flow-document': { tags: ['flowchart'], draw: body(doc(3, 4, 21, 18.5)) },
  'flow-documents': {
    tags: ['flowchart', 'multiple'],
    draw: [...body(doc(3, 7.5, 18, 19.5)), poly([[6, 4.5], [21, 4.5, 1.5], [21, 16]])],
  },
  'flow-loop-limit': {
    tags: ['flowchart', 'loop'],
    draw: body(poly([[7, 4], [17, 4], [21, 8], [21, 20], [3, 20], [3, 8]], { closed: true, r: 1.5 })),
  },
  'flow-manual-input': {
    tags: ['flowchart', 'input'],
    draw: body(poly([[3, 9.5], [21, 4], [21, 20], [3, 20]], { closed: true, r: 2 })),
  },
  'flow-manual-operation': {
    tags: ['flowchart'],
    draw: body(poly([[3, 5], [21, 5], [17.5, 19], [6.5, 19]], { closed: true, r: 2 })),
  },
  'flow-off-page': {
    tags: ['flowchart', 'connector'],
    draw: body(poly([[4, 3], [20, 3], [20, 14], [12, 21], [4, 14]], { closed: true, r: 2 })),
  },
  'flow-sort': {
    tags: ['flowchart'],
    draw: [...body(poly([[12, 2.5], [21.5, 12], [12, 21.5], [2.5, 12]], { closed: true, r: 1.5 })), line(2.5, 12, 21.5, 12)],
  },
  'flow-stored-data': {
    tags: ['flowchart', 'storage'],
    draw: body(path('M7.5 4H21A10 10 0 0 0 21 20H7.5A10 10 0 0 1 7.5 4Z')),
  },
  'flow-terminator': { tags: ['flowchart', 'start', 'end'], draw: body(rect(2.5, 7, 19, 10, 5)) },
  'gate-and': { tags: ['logic', 'circuit'], draw: [...body(andShape(5.5)), ...inputs(5.5), line(18, 12, 22, 12)] },
  'gate-buffer': { tags: ['logic', 'circuit'], draw: [...body(buffer()), line(2, 12, 6, 12), line(18, 12, 22, 12)] },
  'gate-buffer-tri-state': {
    tags: ['logic', 'circuit', 'enable'],
    draw: [...body(buffer()), line(2, 12, 6, 12), line(18, 12, 22, 12), line(12, 2.5, 12, 8.5)],
  },
  'gate-nand': {
    tags: ['logic', 'circuit'],
    draw: [...body(andShape(4)), ...inputs(4), bubble(18), line(19.5, 12, 22, 12)],
  },
  'gate-nor': {
    tags: ['logic', 'circuit'],
    draw: [...body(orShape(3.5)), ...inputs(orBack(3.5)), bubble(18.5), line(20, 12, 22.5, 12)],
  },
  'gate-not': {
    tags: ['logic', 'inverter'],
    draw: [...body(poly([[5, 5], [16, 12], [5, 19]], { closed: true, r: 1.5 })), line(2, 12, 5, 12), bubble(17.5), line(19, 12, 22, 12)],
  },
  'gate-or': { tags: ['logic', 'circuit'], draw: [...body(orShape(5)), ...inputs(orBack(5)), line(18.5, 12, 22, 12)] },
  'gate-xnor': {
    tags: ['logic', 'circuit'],
    draw: [...body(orShape(5.5)), path('M2.5 5Q5.5 12 2.5 19'), bubble(20.5)],
  },
  'gate-xor': {
    tags: ['logic', 'circuit'],
    draw: [...body(orShape(6.5)), path('M3 5Q6 12 3 19'), line(20, 12, 22.5, 12)],
  },
  'nodes-cycle': {
    tags: ['loop', 'cycle'],
    draw: [
      ...body(circle(12, 4.5, 2.25), circle(18.5, 15.75, 2.25), circle(5.5, 15.75, 2.25)),
      path(arc(12, 12, 7.5, -60, 0)),
      path(arc(12, 12, 7.5, 60, 120)),
      path(arc(12, 12, 7.5, 180, 240)),
    ],
  },
  'wave-square': {
    tags: ['signal', 'pulse', 'clock'],
    draw: [poly([[2, 16], [6, 16], [6, 8], [12, 8], [12, 16], [18, 16], [18, 8], [22, 8]], { r: 0.75 })],
  },
  workflow: {
    draw: [...body(rect(3, 3, 7, 7, 2), rect(14, 14, 7, 7, 2)), poly([[6.5, 10], [6.5, 17.5, 2.5], [14, 17.5]])],
  },
});
