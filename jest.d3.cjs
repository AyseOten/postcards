/**
 * d3-geo ships only ES modules; Jest runs CommonJS. Map d3-geo and its d3-array dependency to
 * their UMD builds in tests. Shared by packages/core and apps/web.
 */
const { realpathSync } = require('node:fs');
const { join } = require('node:path');

// pnpm keeps a package's own dependencies next to it: .pnpm/d3-geo@x/node_modules/{d3-geo,d3-array}.
const geoDir = realpathSync(join(__dirname, 'packages/core/node_modules/d3-geo'));
const arrayDir = join(geoDir, '..', 'd3-array');

module.exports = {
  '^d3-geo$': join(geoDir, 'dist/d3-geo.js'),
  '^d3-array$': join(arrayDir, 'dist/d3-array.js'),
};
