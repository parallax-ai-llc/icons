/**
 * tsc rewrites relative `.ts`/`.tsx` imports to `.js` in emitted JavaScript but
 * leaves them in declaration files. Point the declarations at `.js` too so
 * consumers resolve them without `allowImportingTsExtensions`.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (f === 'svg') return [];
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.d.ts') ? [p] : [];
  });
}

for (const file of walk(dist)) {
  const src = readFileSync(file, 'utf8');
  const out = src.replace(/(from\s+['"]\.{1,2}\/[^'"]+?)\.tsx?(['"])/g, '$1.js$2');
  if (out !== src) writeFileSync(file, out);
}
