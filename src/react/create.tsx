import * as React from 'react';
import { createElement, useId, type Context, type ReactElement, type ReactNode, type SVGProps } from 'react';
import { renderIcon, type Container, type Corners, type IconDef, type SvgNode, type Variant } from '../core.ts';

export interface IconStyle {
  variant?: Variant;
  corners?: Corners;
  container?: Container;
  strokeWidth?: number;
  size?: number | string;
}

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'strokeWidth'> & IconStyle & { title?: string };

/**
 * React Server Components have no context API, and a server module may not even name it in an import.
 * Context is looked up at run time: on the server icons take the default style, in client trees the
 * nearest IconStyleProvider applies. Either way the same module renders.
 */
const ReactApi = React as unknown as {
  createContext?: <T>(value: T) => Context<T>;
  useContext?: <T>(context: Context<T>) => T;
};
const IconStyleContext = ReactApi.createContext ? ReactApi.createContext<IconStyle>({}) : null;
const NO_STYLE: IconStyle = {};

function useIconStyle(): IconStyle {
  return IconStyleContext && ReactApi.useContext ? ReactApi.useContext(IconStyleContext) : NO_STYLE;
}

/** Sets the default style for every Parallax icon below it (client components; on the server it only renders its children). */
export function IconStyleProvider({ children, ...style }: IconStyle & { children: ReactNode }): ReactElement {
  const parent = useIconStyle();
  if (!IconStyleContext) return createElement(React.Fragment, null, children);
  return createElement(IconStyleContext.Provider, { value: { ...parent, ...style } }, children);
}

const KEEP = new Set(['viewBox', 'maskUnits']);
function reactAttrs(attrs: SvgNode['attrs']): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'xmlns') continue;
    out[KEEP.has(k) ? k : k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())] = v;
  }
  return out;
}

function toElement(node: SvgNode, key: number): ReactElement {
  return createElement(node.tag, { key, ...reactAttrs(node.attrs) }, node.children?.map(toElement));
}

interface Drawn {
  attrs: Record<string, string | number>;
  kids: ReactElement[];
}

/**
 * Drawings without mask ids (most stroke icons) are the same for every instance with the same style,
 * so they are drawn once and reused. Drawings with masks get a per-instance id prefix.
 */
const SHARED = 'pxiShared';
const drawn = new WeakMap<IconDef, Map<string, Drawn | null>>();

function draw(def: IconDef, style: IconStyle, uid: string): Drawn {
  const key = `${style.variant}|${style.corners}|${style.container}|${style.strokeWidth}|${style.size}`;
  let byStyle = drawn.get(def);
  if (!byStyle) {
    byStyle = new Map();
    drawn.set(def, byStyle);
  }
  const hit = byStyle.get(key);
  if (hit) return hit;
  if (hit === undefined) {
    const tree = renderIcon(def, { ...style, idPrefix: SHARED });
    const shared = !JSON.stringify(tree).includes(SHARED);
    const out = { attrs: reactAttrs(tree.attrs), kids: tree.children?.map(toElement) ?? [] };
    byStyle.set(key, shared ? out : null);
    if (shared) return out;
  }
  const tree = renderIcon(def, { ...style, idPrefix: `pxi${uid}` });
  return { attrs: reactAttrs(tree.attrs), kids: tree.children?.map(toElement) ?? [] };
}

function useIcon(def: IconDef, props: IconProps): ReactElement {
  const ctx = useIconStyle();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const { variant, corners, container, strokeWidth, size, title, children, ...rest } = props;
  const { attrs, kids } = draw(
    def,
    {
      variant: variant ?? ctx.variant,
      corners: corners ?? ctx.corners,
      container: container ?? ctx.container,
      strokeWidth: strokeWidth ?? ctx.strokeWidth,
      size: size ?? ctx.size,
    },
    uid
  );
  const labelled = Boolean(title || rest['aria-label'] || rest['aria-labelledby']);
  return createElement(
    'svg',
    {
      ...attrs,
      'aria-hidden': labelled ? undefined : true,
      role: labelled ? 'img' : undefined,
      focusable: 'false',
      'data-icon': def.name,
      ...rest,
    },
    title ? createElement('title', null, title) : null,
    ...kids,
    children,
  );
}

/** The type of every icon component, for props and maps that hold an icon (like lucide's `LucideIcon`). */
export type IconComponent = (props: IconProps) => ReactElement;

/** Builds a component for one drawing. */
export function createIcon(def: IconDef): (props: IconProps) => ReactElement {
  const Comp = (props: IconProps) => useIcon(def, props);
  Comp.displayName = def.name;
  return Comp;
}
