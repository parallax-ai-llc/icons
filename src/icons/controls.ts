import { body, circle, dcos, defineIcons, dot, dsin, line, path, rect, type Prim } from '../core.ts';

const RAD = Math.PI / 180;
const n3 = (v: number) => Math.round(v * 1000) / 1000;
const at = (r: number, a: number) => `${n3(12 + r * dcos(a * RAD))} ${n3(12 + r * dsin(a * RAD))}`;
const arc = (r: number, a0: number, a1: number) => path(`M${at(r, a0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${at(r, a1)}`);

const rays = (r0: number, r1: number): Prim[] =>
  Array.from({ length: 8 }, (_, i) => {
    const a = i * 45 * RAD;
    return line(12 + r0 * dcos(a), 12 + r0 * dsin(a), 12 + r1 * dcos(a), 12 + r1 * dsin(a));
  });

// A track stops where the knob's stroke ends, so in the fill style no cap bites into the knob.
const K = 2.5 + 1.75;
const track = (a: number, b: number, at: (t: number) => [number, number]): Prim[] =>
  b - a < 1 ? [] : [line(...at(a), ...at(b))];
const hRow = (y: number, x: number): Prim[] => [
  ...track(3.5, x - K, (t) => [t, y]), ...body(circle(x, y, 2.5)), ...track(x + K, 20.5, (t) => [t, y]),
];
const vCol = (x: number, y: number): Prim[] => [
  ...track(3.5, y - K, (t) => [x, t]), ...body(circle(x, y, 2.5)), ...track(y + K, 20.5, (t) => [x, t]),
];

const PWR = 8.75;
const toggle = (on: boolean) => [...body(rect(2, 6, 20, 12, 6)), circle(on ? 16 : 8, 12, 3)];

export const controls = defineIcons('controls', {
  grip: { tags: ['drag', 'handle'], draw: [6, 12, 18].flatMap((y) => [dot(6, y), dot(12, y), dot(18, y)]) },
  'grip-horizontal': { tags: ['drag', 'handle'], draw: [9, 15].flatMap((y) => [dot(6, y), dot(12, y), dot(18, y)]) },
  'grip-vertical': { tags: ['drag'], draw: [dot(9, 6), dot(15, 6), dot(9, 12), dot(15, 12), dot(9, 18), dot(15, 18)] },
  'light-max': { tags: ['brightness', 'sun'], draw: [...body(circle(12, 12, 4.25)), ...rays(7, 9.75)] },
  'light-min': {
    tags: ['brightness', 'dim'],
    draw: [
      ...body(circle(12, 12, 3.75)),
      ...Array.from({ length: 8 }, (_, i) => dot(12 + 7.5 * dcos(i * 45 * RAD), 12 + 7.5 * dsin(i * 45 * RAD))),
    ],
  },
  power: { tags: ['on', 'shutdown'], draw: [arc(PWR, -55, 235), line(12, 2.5, 12, 11)] },
  'power-off': { tags: ['shutdown', 'disabled'], draw: [arc(PWR, -55, 30), arc(PWR, 60, 210), line(12, 2.5, 12, 9), line(3, 3, 21, 21)] },
  slider: { tags: ['range', 'volume'], draw: [line(12, 3, 12, 7.75), ...body(circle(12, 12.5, 3)), line(12, 17.25, 12, 21)] },
  'slider-horizontal': { tags: ['range', 'volume'], draw: [line(3, 12, 7.75, 12), ...body(circle(12.5, 12, 3)), line(17.25, 12, 21, 12)] },
  'sliders-horizontal': {
    tags: ['adjust'],
    draw: [
      line(3.5, 6, 10.5, 6), line(15.5, 6, 20.5, 6), ...body(circle(13, 6, 2.5)),
      line(3.5, 12, 5.5, 12), line(10.5, 12, 20.5, 12), ...body(circle(8, 12, 2.5)),
      line(3.5, 18, 13.5, 18), line(18.5, 18, 20.5, 18), ...body(circle(16, 18, 2.5)),
    ],
  },
  'sliders-vertical': { tags: ['adjust', 'equalizer'], draw: [...vCol(6, 13), ...vCol(12, 8), ...vCol(18, 16)] },
  'sliders-2-horizontal': { tags: ['adjust', 'filter'], draw: [...hRow(8, 9.5), ...hRow(16, 14.5)] },
  'sliders-2-vertical': { tags: ['adjust', 'filter'], draw: [...vCol(8, 9.5), ...vCol(16, 14.5)] },
  'toggle-off': { tags: ['switch', 'disabled'], draw: toggle(false) },
  'toggle-on': { tags: ['switch', 'enabled'], draw: toggle(true) },
  toggles: {
    tags: ['switches', 'settings'],
    draw: [
      ...body(rect(3, 2.5, 18, 8, 4), rect(3, 13.5, 18, 8, 4)),
      circle(7, 6.5, 1.5),
      circle(17, 17.5, 1.5),
    ],
  },
});
