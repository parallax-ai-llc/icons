import { body, circle, dcos, defineIcons, dhypot, dot, dsin, line, path, poly, rect, type Prim } from '../core.ts';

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

const axes = (): Prim => poly([[3, 3], [3, 21, 2.5], [21, 21]]);
const vbars = (tops: number[], base = 20.5, xs = [6, 12, 18]) => xs.map((x, i) => line(x, base, x, tops[i]));
const vdown = (ends: number[], xs = [6, 12, 18]) => xs.map((x, i) => line(x, 3.5, x, ends[i]));
const hstart = (ends: number[], ys = [6, 12, 18]) => ys.map((y, i) => line(3.5, y, ends[i], y));
const hend = (ends: number[], ys = [6, 12, 18]) => ys.map((y, i) => line(20.5, y, ends[i], y));
const arrowUp = (): Prim => poly([[15.5, 6.5], [21.5, 6.5], [21.5, 12.5]]);
const arrowDown = (): Prim => poly([[15.5, 17.5], [21.5, 17.5], [21.5, 11.5]]);
const gaugeArc = (): Prim => path('M4.6 18.5A9 9 0 1 1 19.4 18.5');
const signalBars = (n: number): Prim[] => {
  const xs = [4.5, 9.5, 14.5, 19.5];
  const tops = [17.5, 13.5, 9, 4.5];
  return xs.map((x, i) => (i < n ? line(x, 20.5, x, tops[i]) : dot(x, 20.5)));
};
const link = (ax: number, ay: number, bx: number, by: number, ra: number, rb: number): Prim => {
  const d = dhypot(bx - ax, by - ay);
  const ux = (bx - ax) / d;
  const uy = (by - ay) / d;
  return line(f(ax + ux * ra), f(ay + uy * ra), f(bx - ux * rb), f(by - uy * rb));
};
const frame = () => body(rect(3, 3, 18, 18, 3));

export const charts = defineIcons('charts', {
  activity: { tags: ['pulse'], draw: [poly([[2.5, 12], [6.5, 12], [9, 5], [15, 19], [17.5, 12], [21.5, 12]], { r: 0.75 })] },
  'bar-chart': { tags: ['statistics', 'graph'], draw: vbars([14, 9, 4]) },
  'bar-chart-2': { tags: ['statistics', 'graph'], draw: vbars([13, 4, 9]) },
  'bar-chart-2-down': { draw: vdown([11, 20, 15]) },
  'bar-chart-2-horizontal-end': { draw: hend([13, 4, 9]) },
  'bar-chart-2-horizontal-start': { draw: hstart([11, 20, 15]) },
  'bar-chart-down': { draw: vdown([10, 15, 20]) },
  'bar-chart-horizontal-end': { draw: hend([14, 9, 4]) },
  'bar-chart-horizontal-start': { draw: hstart([10, 15, 20]) },
  'bars-progress': {
    tags: ['tasks', 'status'],
    draw: [...body(rect(3, 4, 18, 6, 3), rect(3, 14, 18, 6, 3)), line(6, 7, 14, 7), line(6, 17, 10, 17)],
  },
  'chart-area': {
    tags: ['graph'],
    draw: [axes(), ...body(poly([[7, 17, 1], [7, 13, 1], [11, 9, 1], [14, 12, 1], [18, 7.5, 1], [18, 17, 1]], { closed: true }))],
  },
  'chart-area-stacked': {
    tags: ['graph'],
    draw: [
      axes(),
      ...body(poly([[7, 17, 1], [7, 10.5, 1], [10.5, 6.5, 1], [14, 9.5, 1], [18, 7.5, 1], [18, 17, 1]], { closed: true })),
      poly([[7, 14.5], [10.5, 11.5, 1], [14, 14, 1], [18, 12]]),
    ],
  },
  'chart-bar': { tags: ['graph', 'horizontal'], draw: [axes(), line(7, 7, 17, 7), line(7, 11.5, 12, 11.5), line(7, 16, 19, 16)] },
  'chart-bar-big': { tags: ['graph'], draw: [axes(), ...body(rect(7, 5.5, 9, 5, 1.5), rect(7, 13, 13, 5, 1.5))] },
  'chart-bar-stacked': {
    tags: ['graph'],
    draw: [axes(), ...body(rect(7, 5.5, 13, 5, 1.5), rect(7, 13, 9, 5, 1.5)), line(13, 5.5, 13, 10.5), line(11.5, 13, 11.5, 18)],
  },
  'chart-bullet': {
    tags: ['target', 'kpi'],
    draw: [...body(rect(2.5, 6.5, 19, 11, 2.5)), line(6, 12, 13, 12), line(16.5, 9.5, 16.5, 14.5)],
  },
  'chart-candlestick': {
    tags: ['stocks', 'trading'],
    draw: [
      axes(),
      ...body(rect(7, 8, 4, 7, 1), rect(14.5, 10, 4, 5, 1)),
      // Wicks stop a stroke short of the candle so the fill style keeps them whole.
      line(9, 4.5, 9, 6.25), line(9, 16.75, 9, 18.5),
      line(16.5, 5.5, 16.5, 8.25), line(16.5, 16.75, 16.5, 18.5),
    ],
  },
  'chart-column': { tags: ['graph', 'vertical'], draw: [axes(), line(8, 17.5, 8, 13), line(12.5, 17.5, 12.5, 6), line(17, 17.5, 17, 10)] },
  'chart-column-big': { tags: ['graph'], draw: [axes(), ...body(rect(6.5, 11, 5, 6.5, 1.5), rect(14.5, 5, 5, 12.5, 1.5))] },
  'chart-column-stacked': {
    tags: ['graph'],
    draw: [axes(), ...body(rect(6.5, 9, 5, 8.5, 1.5), rect(14.5, 4.5, 5, 13, 1.5)), line(6.5, 13, 11.5, 13), line(14.5, 11, 19.5, 11)],
  },
  'chart-diagram': {
    tags: ['hierarchy', 'tree'],
    draw: [
      ...body(rect(8.5, 3, 7, 5, 1.5), rect(3, 16, 7, 5, 1.5), rect(14, 16, 7, 5, 1.5)),
      line(12, 8, 12, 12),
      poly([[6.5, 16], [6.5, 12, 1.5], [17.5, 12, 1.5], [17.5, 16]]),
    ],
  },
  'chart-forecast': {
    tags: ['prediction', 'projection'],
    draw: [axes(), poly([[6.5, 16.5], [10, 12, 1], [13, 14.5]], { r: 1 }), line(15, 12.5, 16.25, 11.25), line(18, 9.5, 19.25, 8.25)],
  },
  'chart-funnel': {
    tags: ['conversion', 'sales'],
    draw: body(rect(3, 3.5, 18, 4.5, 1.5), rect(6, 10, 12, 4.5, 1.5), rect(9, 16.5, 6, 4.5, 1.5)),
  },
  'chart-gantt': {
    tags: ['timeline', 'schedule'],
    draw: [axes(), line(7, 7, 12, 7), line(10.5, 11.5, 16.5, 11.5), line(14, 16, 19.5, 16)],
  },
  'chart-line': { tags: ['graph'], draw: [axes(), poly([[7, 15], [10.5, 9.5], [14, 15], [19, 9]], { r: 1 })] },
  'chart-line-decreasing': { tags: ['graph', 'down'], draw: [axes(), poly([[7, 7], [11, 11.5], [14, 10], [19, 16]], { r: 1 })] },
  'chart-line-down': {
    tags: ['graph', 'decline'],
    draw: [axes(), poly([[7, 7], [11.5, 11.5], [14.5, 9.5], [19.5, 15.5]], { r: 1 }), poly([[15.5, 15.5], [19.5, 15.5], [19.5, 11.5]])],
  },
  'chart-line-increasing': { tags: ['graph', 'up'], draw: [axes(), poly([[7, 16], [11, 11.5], [14, 13], [19, 7]], { r: 1 })] },
  'chart-line-up': {
    tags: ['graph', 'growth'],
    draw: [axes(), poly([[7, 16], [11.5, 11.5], [14.5, 13.5], [19.5, 7.5]], { r: 1 }), poly([[15.5, 7.5], [19.5, 7.5], [19.5, 11.5]])],
  },
  'chart-network': {
    tags: ['graph', 'nodes'],
    draw: [
      axes(),
      ...body(circle(7.5, 15.5, 1.75), circle(13, 6.5, 1.75), circle(18, 14.5, 1.75)),
      // Links stop a stroke short of each node so the fill style keeps the nodes round.
      link(7.5, 15.5, 13, 6.5, 3.5, 3.5),
      link(13, 6.5, 18, 14.5, 3.5, 3.5),
      link(7.5, 15.5, 18, 14.5, 3.5, 3.5),
    ],
  },
  'chart-no-axes-combined': {
    tags: ['graph', 'bars', 'trend'],
    draw: [
      line(6.5, 21, 6.5, 16), line(12, 21, 12, 13), line(17.5, 21, 17.5, 10),
      poly([[3.5, 11], [8.5, 6.5], [12.5, 9], [20.5, 3.5]], { r: 1 }),
    ],
  },
  'chart-pie': {
    tags: ['share', 'percentage'],
    draw: body(path('M11 4.5A8.5 8.5 0 1 0 19.5 13H11Z'), path('M13.5 2.5A8 8 0 0 1 21.5 10.5H13.5Z')),
  },
  'chart-pyramid': {
    tags: ['hierarchy', 'levels'],
    draw: [...body(poly([[12, 3], [21.5, 20], [2.5, 20]], { closed: true, r: 2.5 })), line(8.7, 9, 15.3, 9), line(5.6, 14.5, 18.4, 14.5)],
  },
  'chart-scatter': {
    tags: ['plot', 'points'],
    draw: [axes(), dot(8, 16), dot(11.5, 10), dot(14.5, 14), dot(18.5, 7.5), dot(8.5, 8)],
  },
  'chart-scatter-3d': {
    tags: ['plot', 'points'],
    draw: [line(8, 15, 8, 3), line(8, 15, 21, 15), line(8, 15, 3, 20.5), dot(12.5, 8.5), dot(17, 11), dot(16.5, 5.5), dot(14, 19)],
  },
  'chart-scatter-bubble': {
    tags: ['plot', 'bubbles'],
    draw: [axes(), ...body(circle(9, 14.5, 2), circle(15.5, 8.5, 3), circle(17, 16.5, 1.5))],
  },
  'chart-spline': { tags: ['curve', 'graph'], draw: [axes(), path('M7 16C9 8 12 8 13.5 12S17 16 19.5 7')] },
  'chart-stock-down': {
    tags: ['market', 'decline'],
    draw: [...frame(), poly([[6.5, 8.5], [9.5, 12], [12, 10.5], [17.5, 16]], { r: 1 }), poly([[14, 16], [17.5, 16], [17.5, 12.5]])],
  },
  'chart-stock-up': {
    tags: ['market', 'growth'],
    draw: [...frame(), poly([[6.5, 15.5], [9.5, 12], [12, 13.5], [17.5, 8]], { r: 1 }), poly([[14, 8], [17.5, 8], [17.5, 11.5]])],
  },
  'chart-tree-map': {
    tags: ['treemap', 'blocks'],
    draw: [...frame(), line(12, 3, 12, 21), line(12, 12, 21, 12), line(3, 14, 12, 14), line(16.5, 12, 16.5, 21)],
  },
  'chart-waterfall': {
    tags: ['bridge', 'graph'],
    draw: [axes(), line(7.5, 17.5, 7.5, 12), line(11.5, 12, 11.5, 7), line(15.5, 7, 15.5, 10.5), line(19.5, 17.5, 19.5, 10.5)],
  },
  gauge: { draw: [path('M4.6 18.5A9 9 0 1 1 19.4 18.5'), line(12, 14, 16, 9.5), dot(12, 14)] },
  'gauge-alert': { tags: ['warning'], draw: [gaugeArc(), line(12, 8.5, 12, 12.5), dot(12, 16)] },
  'gauge-dashed-half': {
    tags: ['meter', 'speed'],
    draw: [
      ...[[180, 200], [220, 240], [260, 280], [300, 320], [340, 360]].map(([a, b]) => path(arc(12, 16, 9, a, b))),
      line(12, 16, 15.9, 12.1),
      dot(12, 16),
    ],
  },
  'gauge-high': { tags: ['fast', 'max'], draw: [gaugeArc(), line(12, 14, 17.4, 12.5), dot(12, 14)] },
  'gauge-low': { tags: ['slow', 'min'], draw: [gaugeArc(), line(12, 14, 6.6, 12.5), dot(12, 14)] },
  loader: { tags: ['spinner', 'loading'], draw: [path('M20.5 12A8.5 8.5 0 1 1 12 3.5')] },
  'loader-circle': {
    tags: ['spinner', 'loading'],
    draw: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const [x, y] = at(12, 12, 8.5, i * 45 - 90);
      return dot(f(x), f(y));
    }),
  },
  signal: { tags: ['reception', 'strength'], draw: signalBars(4) },
  'signal-high': { tags: ['reception'], draw: signalBars(3) },
  'signal-low': { tags: ['reception', 'weak'], draw: signalBars(1) },
  'signal-medium': { tags: ['reception'], draw: signalBars(2) },
  'trending-down': {
    tags: ['decline', 'loss'],
    draw: [poly([[2.5, 6.5], [9, 13], [13, 9], [21.5, 17.5]], { r: 1 }), arrowDown()],
  },
  'trending-up': {
    draw: [poly([[2.5, 17.5], [9, 11], [13, 15], [21.5, 6.5]], { r: 1 }), arrowUp()],
  },
  'trending-up-down': {
    tags: ['volatile', 'mixed'],
    draw: [
      line(3, 20.5, 20.5, 3), poly([[14.5, 3], [20.5, 3], [20.5, 9]]),
      line(3, 3, 9.75, 9.75), line(13.75, 13.75, 20.5, 20.5), poly([[20.5, 14.5], [20.5, 20.5], [14.5, 20.5]]),
    ],
  },
});
