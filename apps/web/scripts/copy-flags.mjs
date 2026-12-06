/**
 * Copies SVG flags into public/flags (see flags/README.md). Runs before `dev` and `build`.
 * Flags are served as static files, so only the ones on screen are downloaded.
 */
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const root = join(import.meta.dirname, '..');
const source = join(dirname(require.resolve('flag-icons/package.json')), 'flags', '4x3');
const target = join(root, 'public', 'flags');

mkdirSync(target, { recursive: true });
let count = 0;
for (const file of readdirSync(source)) {
  if (!file.endsWith('.svg')) continue;
  copyFileSync(join(source, file), join(target, file));
  count += 1;
}
for (const file of readdirSync(join(root, 'flags'))) {
  if (!file.endsWith('.svg')) continue;
  copyFileSync(join(root, 'flags', file), join(target, file));
  count += 1;
}
console.log(`Copied ${count} flags to public/flags.`);
