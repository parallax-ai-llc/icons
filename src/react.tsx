import { createElement, type ReactElement } from 'react';
import type { IconDef } from './core.ts';
import { ICONS } from './icons/index.ts';
import { createIcon, type IconProps } from './react/create.tsx';

export { createIcon, IconStyleProvider, type IconComponent, type IconProps, type IconStyle } from './react/create.tsx';

/** Renders an icon by name, for data-driven lists. Unknown names render nothing. */
export function Icon({ name, ...props }: IconProps & { name: string }): ReactElement | null {
  const def = ICONS[name];
  return def ? createElement(createIconCached(def), props) : null;
}

const cache = new Map<string, (props: IconProps) => ReactElement>();
function createIconCached(def: IconDef) {
  let c = cache.get(def.name);
  if (!c) {
    c = createIcon(def);
    cache.set(def.name, c);
  }
  return c;
}

export * from './react/icons.generated.ts';
