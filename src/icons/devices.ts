import { body, defineIcons, line, rect } from '../core.ts';

export const devices = defineIcons('devices', {
  monitor: { tags: ['desktop', 'screen'], draw: [...body(rect(2.5, 3.5, 19, 13, 2.5)), line(8, 20.5, 16, 20.5), line(12, 16.5, 12, 20.5)] },
  smartphone: { tags: ['mobile', 'phone'], draw: [...body(rect(6, 2.5, 12, 19, 3)), line(10.5, 18, 13.5, 18)] },
});
