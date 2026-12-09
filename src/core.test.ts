import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { FRAME_SCALE, circle, dacos, dasin, datan, datan2, dcos, dhypot, dsin, dtan, edge, inCircle, line, place, plate, poly, rect, renderIcon, toSvg, type Container, type Corners, type Variant } from './core.ts';
import { CATEGORIES, ICONS } from './icons/index.ts';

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

test('a plate carries the weight of a cut outline and is never stroked', () => {
  const def = {
    name: 't',
    category: 't',
    tags: [],
    prims: [...plate(rect(3, 3, 18, 18, 3)), ...edge(poly([[12, 21], [3, 21], [3, 3], [21, 3], [21, 12]])), line(4, 4, 20, 20)],
  };
  const stroke = toSvg(renderIcon(def));
  assert.doesNotMatch(stroke, /<rect/);
  const layer = toSvg(renderIcon(def, { variant: 'layer' }));
  assert.match(layer, /<rect/);
  const fill = toSvg(renderIcon(def, { variant: 'fill', idPrefix: 'p' }));
  assert.match(fill, /<rect/);
  assert.doesNotMatch(fill.replace(/<mask[\s\S]*?<\/mask>/g, ''), /M12 21/);
});

test('place keeps the stroke and moves the drawing', () => {
  const [l] = place([line(4, 4, 20, 20)], 0.5);
  assert.deepEqual(l.kind === 'line' && [l.x1, l.y1, l.x2, l.y2], [8, 8, 16, 16]);
  const [c] = inCircle([circle(12, 12, 6)]).slice(1);
  assert.equal(c.kind === 'circle' && c.r, 6 * FRAME_SCALE);
});

test('no name is defined in two files and every category is listed', async () => {
  const { readdirSync } = await import('node:fs');
  const files = readdirSync(new URL('./icons/', import.meta.url)).filter((f) => f !== 'index.ts');
  const seen = new Map<string, string>();
  for (const file of files) {
    const mod = (await import(`./icons/${file}`)) as Record<string, Record<string, unknown>>;
    for (const rec of Object.values(mod))
      for (const name of Object.keys(rec)) {
        assert.ok(!seen.has(name), `${name} is in ${seen.get(name)} and ${file}`);
        seen.set(name, file);
      }
  }
  assert.equal(seen.size, Object.keys(ICONS).length);
  for (const def of Object.values(ICONS)) assert.ok(CATEGORIES.includes(def.category), def.category);
});

test('deterministic math stays within a few ulps of Math', () => {
  const close = (a: number, b: number) => Math.abs(a - b) <= 4e-15 * Math.max(1, Math.abs(a));
  for (let i = -2000; i <= 2000; i++) {
    const x = i / 97;
    assert.ok(close(Math.sin(x), dsin(x)), `sin ${x}`);
    assert.ok(close(Math.cos(x), dcos(x)), `cos ${x}`);
    assert.ok(close(Math.atan(x), datan(x)), `atan ${x}`);
    assert.ok(close(Math.atan2(x, 1.3 - x / 7), datan2(x, 1.3 - x / 7)), `atan2 ${x}`);
    assert.equal(dhypot(x, 3), Math.sqrt(x * x + 9));
  }
  for (let i = -100; i <= 100; i++) {
    const x = i / 100;
    assert.ok(close(Math.acos(x), dacos(x)), `acos ${x}`);
    assert.ok(close(Math.asin(x), dasin(x)), `asin ${x}`);
  }
  assert.ok(close(Math.tan(0.7), dtan(0.7)));
});

test('drawing code uses the deterministic math, so server and browser render the same path', () => {
  const dir = new URL('./', import.meta.url);
  const files = ['core.ts', ...readdirSync(new URL('./icons/', dir)).filter((f) => f.endsWith('.ts')).map((f) => `icons/${f}`)];
  for (const f of files) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    assert.doesNotMatch(src, /\bMath\.(sin|cos|tan|atan2?|acos|asin|hypot)\(/, f);
  }
});
