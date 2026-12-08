import assert from 'node:assert/strict';
import { test } from 'node:test';
import { poly, renderIcon, toSvg, type Container, type Corners, type Variant } from './core.ts';
import { ICONS } from './icons/index.ts';

const variants: Variant[] = ['stroke', 'layer', 'duotone', 'fill'];
const corners: Corners[] = ['rounded', 'sharp'];
const containers: Container[] = ['none', 'square', 'circle'];

test('names are kebab-case and keyed by their own name', () => {
  for (const [key, def] of Object.entries(ICONS)) {
    assert.match(key, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.equal(def.name, key);
    assert.ok(!/sparkle/.test(key), 'sparkle icons are not part of the set');
  }
});

test('every icon renders in every style without invalid numbers', () => {
  for (const def of Object.values(ICONS)) {
    for (const variant of variants)
      for (const c of corners)
        for (const container of containers) {
          const svg = toSvg(renderIcon(def, { variant, corners: c, container }));
          assert.ok(!/NaN|undefined|Infinity/.test(svg), `${def.name} ${variant} ${c} ${container}`);
        }
  }
});

test('drawings stay inside the 24px canvas', () => {
  for (const def of Object.values(ICONS)) {
    for (const p of def.prims) {
      const xs: number[] = [];
      if (p.kind === 'rect') xs.push(p.x, p.y, p.x + p.w, p.y + p.h);
      if (p.kind === 'circle') xs.push(p.cx - p.r, p.cy - p.r, p.cx + p.r, p.cy + p.r);
      if (p.kind === 'line') xs.push(p.x1, p.y1, p.x2, p.y2);
      for (const v of xs) assert.ok(v >= 1 && v <= 23, `${def.name} has ${v}`);
    }
  }
});

test('the sharp cut of a rounded polyline has no arcs', () => {
  const p = poly([[3, 3, 3], [21, 3, 3], [21, 21, 3]], { closed: true });
  assert.equal(p.kind, 'path');
  if (p.kind !== 'path') return;
  assert.match(p.d, /A/);
  assert.doesNotMatch(p.sharp, /A/);
});

test('corner radius is clamped to half the shorter edge', () => {
  const p = poly([[0, 0], [4, 0, 10], [4, 4]]);
  if (p.kind !== 'path') return;
  assert.equal(p.d, 'M0 0L2 0A2 2 0 0 1 4 2L4 4');
});

test('fill masks take the id prefix so two icons on a page never share one', () => {
  const a = toSvg(renderIcon(ICONS.search, { variant: 'fill', idPrefix: 'a1' }));
  const b = toSvg(renderIcon(ICONS.search, { variant: 'fill', idPrefix: 'b2' }));
  assert.match(a, /id="a1-k"/);
  assert.match(b, /id="b2-k"/);
  assert.doesNotMatch(b, /a1-/);
});
