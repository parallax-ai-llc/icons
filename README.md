# Parallax Icons

One drawing per icon, cut every way a product needs it.

- **2,447 icons** in 42 categories on a 24×24 grid
- **4 styles**: stroke, layer, duotone, fill
- **2 corner cuts**: rounded, sharp
- **3 containers**: none, square, circle
- **Any stroke width**, default 1.75
- MIT licensed

## Styles

| Style | Drawing |
|---|---|
| `stroke` | The drawing itself. Every other style is derived from it. |
| `layer` | The keylines over a plate shifted 1.5px right and down at 20% ink. The Parallax signature. |
| `duotone` | No outline on the body: a 30% plate with the detail in full ink. |
| `fill` | A solid body with the detail cut out of it. |

Icons without a body (arrows, `x`, `menu`) stay stroked in every style, so switching styles never leaves a gap in a layout.

## React

```bash
pnpm add @parallax-ai/icons
```

```tsx
import { Search, Bell, IconStyleProvider, Icon } from '@parallax-ai/icons/react';

<Search className="size-4" />
<Bell variant="layer" size={20} />
<Icon name="calendar" corners="sharp" container="circle" />

// Set defaults for a whole subtree.
<IconStyleProvider variant="duotone" strokeWidth={1.5}>
  <App />
</IconStyleProvider>
```

Icons are `aria-hidden` unless you pass `title`, `aria-label` or `aria-labelledby`. All other SVG props go to the root element. Colour is `currentColor`.

## Plain SVG and other frameworks

`renderIcon` and `toSvg` work anywhere:

```ts
import { ICONS, renderIcon, toSvg } from '@parallax-ai/icons';

const markup = toSvg(renderIcon(ICONS.search, { variant: 'fill', size: 20 }));
```

Ready-made files live in `dist/svg/<rounded|sharp>/<stroke|layer|duotone|fill>/<name>.svg` after `pnpm build`.

## Drawing rules

| Rule | Value |
|---|---|
| Canvas | 24×24, live area 2 to 22 |
| Stroke | 1.75, round caps and joins (sharp cut: square caps, miter joins) |
| Square base shape | 3 to 21, radius 3 |
| Circle base shape | centre 12, radius 9.5 |
| Corner radius ladder | 3 for shapes over 14px, 2 to 2.5 for 8 to 14px, 0.75 to 1.5 for small parts |
| Dots | radius 0.6 stroked circle, reads at 16px |
| Gap between parallel lines | at least 2px clear |
| Layer offset | +1.5, +1.5 at 20% opacity |
| Container | square 2.5 to 21.5 radius 5.5, or circle radius 9.75; glyph scaled 0.58 with the stroke compensated |

Each icon is a list of primitives (`rect`, `circle`, `line`, `dot`, `poly`, `path`). Primitives marked `body` are the closed main shape that carries weight in the layer, duotone and fill styles; everything else is detail. `poly` rounds each corner on the ladder and produces the sharp cut from the same points, so the two cuts never drift.

When an outline is cut open, around a badge or an `-off` slash, the cut pieces are `edge` lines and the uncut shape is given as a `plate`: the plate carries the weight in layer, duotone and fill and is never stroked, so a badged icon has the same weight as its plain sibling. `place`, `shift`, `inCircle` and `inSquare` compose glyphs from smaller ones without changing the stroke width.

Drawing code uses `dsin`, `dcos`, `dtan`, `datan2`, `dacos`, `dasin` and `dhypot` from the core instead of the `Math` versions. The built-in functions differ in the last bit between JavaScript engines, which is enough to move a cut, so a page rendered on the server would not match the browser. The core versions use only arithmetic and `Math.sqrt`, so every engine draws the same path. A test fails if `Math.sin` and the like come back.

## Adding an icon

1. Draw it in the file of its category in `src/icons/` with the primitives above, and add a new file to `src/icons/index.ts`.
2. `pnpm build` regenerates the React components, SVG files and `preview/index.html`.
3. Open the preview and check it at 16, 20 and 24px in all four styles.
4. `pnpm test`.

## License

MIT. See [LICENSE](./LICENSE).
