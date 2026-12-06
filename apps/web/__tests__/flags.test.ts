import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { listMarkable } from '@postcards/core';

const require = createRequire(__filename);
const icons = join(dirname(require.resolve('flag-icons/package.json')), 'flags', '4x3');
const own = join(__dirname, '..', 'flags');

describe('SVG flags (ADR 0019)', () => {
  it('has a flag for every markable place, from flag-icons or drawn in flags/', () => {
    const missing = listMarkable()
      .map((place) => `${place.code.toLowerCase()}.svg`)
      .filter((file) => !existsSync(join(icons, file)) && !existsSync(join(own, file)));
    expect(missing).toEqual([]);
  });
});
