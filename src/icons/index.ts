import type { IconDef } from '../core.ts';
import { ai } from './ai.ts';
import { arrows } from './arrows.ts';
import { chevrons } from './chevrons.ts';
import { git } from './git.ts';
import { files } from './files.ts';
import { time } from './time.ts';
import { mail } from './mail.ts';
import { finance } from './finance.ts';
import { commerce } from './commerce.ts';
import { maps } from './maps.ts';
import { home } from './home.ts';
import { media } from './media.ts';
import { charts } from './charts.ts';
import { diagrams } from './diagrams.ts';
import { devices } from './devices.ts';
import { pointers } from './pointers.ts';
import { text } from './text.ts';
import { layout } from './layout.ts';
import { users } from './users.ts';
import { people } from './people.ts';
import { gender } from './gender.ts';
import { math } from './math.ts';
import { keyboard } from './keyboard.ts';
import { emoji } from './emoji.ts';
import { symbols } from './symbols.ts';
import { actions } from './actions.ts';
import { controls } from './controls.ts';
import { education } from './education.ts';
import { law } from './law.ts';
import { science } from './science.ts';
import { health } from './health.ts';
import { sport } from './sport.ts';
import { food } from './food.ts';
import { art } from './art.ts';
import { tools } from './tools.ts';
import { stationery } from './stationery.ts';
import { shapes } from './shapes.ts';
import { shapesFramed } from './shapes-framed.ts';
import { web } from './web.ts';
import { weather } from './weather.ts';
import { transport } from './transport.ts';
import { nature } from './nature.ts';
import { animals } from './animals.ts';

/** Every icon in the set, keyed by its kebab-case name. */
export const ICONS: Record<string, IconDef> = {
  ...ai,
  ...arrows,
  ...chevrons,
  ...git,
  ...files,
  ...time,
  ...mail,
  ...finance,
  ...commerce,
  ...maps,
  ...home,
  ...media,
  ...charts,
  ...diagrams,
  ...devices,
  ...pointers,
  ...text,
  ...layout,
  ...users,
  ...people,
  ...gender,
  ...math,
  ...keyboard,
  ...emoji,
  ...symbols,
  ...actions,
  ...controls,
  ...education,
  ...law,
  ...science,
  ...health,
  ...sport,
  ...food,
  ...art,
  ...tools,
  ...stationery,
  ...shapes,
  ...shapesFramed,
  ...web,
  ...weather,
  ...transport,
  ...nature,
  ...animals,
};

/** Categories in display order. */
export const CATEGORIES = [
  'ai',
  'arrows',
  'chevrons',
  'git',
  'files',
  'time',
  'mail',
  'finance',
  'commerce',
  'maps',
  'home',
  'media',
  'charts',
  'diagrams',
  'devices',
  'pointers',
  'text',
  'layout',
  'users',
  'people',
  'gender',
  'math',
  'keyboard',
  'emoji',
  'symbols',
  'actions',
  'controls',
  'education',
  'law',
  'science',
  'health',
  'sport',
  'food',
  'art',
  'tools',
  'stationery',
  'shapes',
  'web',
  'weather',
  'transport',
  'nature',
  'animals',
];
