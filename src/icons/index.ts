import type { IconDef } from '../core.ts';
import { actions } from './actions.ts';
import { arrows } from './arrows.ts';
import { devices } from './devices.ts';
import { files } from './files.ts';
import { ui } from './interface.ts';
import { media } from './media.ts';
import { objects } from './objects.ts';
import { people } from './people.ts';
import { status } from './status.ts';

/** Every icon in the set, keyed by its kebab-case name. */
export const ICONS: Record<string, IconDef> = {
  ...actions,
  ...arrows,
  ...ui,
  ...status,
  ...files,
  ...media,
  ...people,
  ...objects,
  ...devices,
};

export const CATEGORIES = ['actions', 'arrows', 'interface', 'status', 'files', 'media', 'people', 'objects', 'devices'];
