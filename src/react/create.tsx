import { createContext, createElement, useContext, useId, type ReactElement, type ReactNode, type SVGProps } from 'react';
import { renderIcon, type Container, type Corners, type IconDef, type SvgNode, type Variant } from '../core.ts';

export interface IconStyle {
  variant?: Variant;
  corners?: Corners;
  container?: Container;
  strokeWidth?: number;
  size?: number | string;
}

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'strokeWidth'> & IconStyle & { title?: string };

const IconStyleContext = createContext<IconStyle>({});

/** Sets the default style for every Parallax icon below it. */
export function IconStyleProvider({ children, ...style }: IconStyle & { children: ReactNode }): ReactElement {
  const parent = useContext(IconStyleContext);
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

function useIcon(def: IconDef, props: IconProps): ReactElement {
  const ctx = useContext(IconStyleContext);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const { variant, corners, container, strokeWidth, size, title, children, ...rest } = props;
  const tree = renderIcon(def, {
    variant: variant ?? ctx.variant,
    corners: corners ?? ctx.corners,
    container: container ?? ctx.container,
    strokeWidth: strokeWidth ?? ctx.strokeWidth,
    size: size ?? ctx.size,
    idPrefix: `pxi${uid}`,
  });
  const labelled = Boolean(title || rest['aria-label'] || rest['aria-labelledby']);
  const kids = tree.children?.map(toElement) ?? [];
  return createElement(
    'svg',
    {
      ...reactAttrs(tree.attrs),
      'aria-hidden': labelled ? undefined : true,
      role: labelled ? 'img' : undefined,
      focusable: 'false',
      ...rest,
    },
    title ? createElement('title', null, title) : null,
    ...kids,
    children,
  );
}

/** Builds a component for one drawing. */
export function createIcon(def: IconDef): (props: IconProps) => ReactElement {
  const Comp = (props: IconProps) => useIcon(def, props);
  Comp.displayName = def.name;
  return Comp;
}
