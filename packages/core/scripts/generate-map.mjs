/**
 * Generates src/map/map.generated.ts (and a preview SVG) from world-atlas with d3-geo (ADR 0006).
 *   pnpm --filter @postcards/core generate:map           # write
 *   pnpm --filter @postcards/core generate:map --check   # fail if out of date
 *
 * Shapes: world-atlas countries-110m, projected with Natural Earth.
 * Dots: centroids of countries-50m shapes for markable countries without a 110m shape.
 * Every 110m shape must be classified (markable, territory or disputed), or generation fails.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { geoArea, geoBounds, geoCentroid, geoGraticule10, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature, merge } from 'topojson-client';
import { RAW_COUNTRIES } from '../src/countries/data.generated.ts';
import { listMarkable } from '../src/countries/index.ts';
import {
  DISPUTED,
  DOT_COORDINATES,
  GLOBE_PRECISION,
  MAP_PRECISION,
  SMALL_SHAPE_AREA,
  MAP_WIDTH,
  SHAPES_WITHOUT_ID,
  TERRITORIES,
} from '../src/map/map-config.ts';

const require = createRequire(import.meta.url);
const atlasVersion = require('../package.json').devDependencies['world-atlas'];
const readAtlas = (name) =>
  JSON.parse(readFileSync(require.resolve(`world-atlas/${name}`), 'utf8'));
const topo110 = readAtlas('countries-110m.json');
const topo50 = readAtlas('countries-50m.json');

const markable = listMarkable();
const markableByNumeric = new Map(
  markable.filter((m) => m.numericCode).map((m) => [m.numericCode, m.code]),
);
const rawByNumeric = new Map(
  RAW_COUNTRIES.filter((r) => r.numeric).map((r) => [r.numeric, r.code]),
);

/** Decides what a 110m geometry is. Throws for anything unclassified. */
function classify(geometry) {
  const name = geometry.properties?.name;
  if (geometry.id === undefined) {
    const code = SHAPES_WITHOUT_ID[name];
    if (!code) throw new Error(`Unclassified shape without id: "${name}"`);
    return { code, kind: 'markable' };
  }
  const markableCode = markableByNumeric.get(geometry.id);
  if (markableCode) return { code: markableCode, kind: 'markable' };
  const rawCode = rawByNumeric.get(geometry.id);
  if (rawCode && TERRITORIES[rawCode]) {
    return { code: rawCode, kind: 'territory', belongsTo: TERRITORIES[rawCode] };
  }
  if (rawCode && DISPUTED.includes(rawCode)) return { code: rawCode, kind: 'disputed' };
  throw new Error(`Unclassified shape: id ${geometry.id} "${name}" (${rawCode ?? 'no ISO match'})`);
}

// Projection fitted to the whole globe at MAP_WIDTH; Antarctica is shown in full (ADR 0006).
const sphere = { type: 'Sphere' };
const projection = geoNaturalEarth1().fitWidth(MAP_WIDTH, sphere);
const path = geoPath(projection).digits(MAP_PRECISION);
const [[, top], [, bottom]] = path.bounds(sphere);
const height = Math.ceil(bottom - top);
const round = (n) => Number(n.toFixed(MAP_PRECISION));

/** True when the projected bounding box is smaller than SMALL_SHAPE_AREA. */
const isSmall = (geometry) => {
  const [[x0, y0], [x1, y1]] = path.bounds(geometry);
  return (x1 - x0) * (y1 - y0) < SMALL_SHAPE_AREA;
};

// Group 110m geometries by code (Somaliland joins Somalia), then merge each group into one shape.
const groups = new Map();
for (const geometry of topo110.objects.countries.geometries) {
  const info = classify(geometry);
  const group = groups.get(info.code) ?? { info, geometries: [] };
  group.geometries.push(geometry);
  groups.set(info.code, group);
}

const shapes = [...groups.values()]
  .map(({ info, geometries }) => ({
    code: info.code,
    kind: info.kind,
    ...(info.belongsTo ? { belongsTo: info.belongsTo } : {}),
    d: path(merge(topo110, geometries)),
    ...(isSmall(merge(topo110, geometries)) ? { small: true } : {}),
  }))
  .sort((a, b) => a.code.localeCompare(b.code));

// Globe data (ADR 0017): the same shapes as longitude/latitude, rounded to GLOBE_PRECISION
// decimals, projected on the client with an orthographic projection.
const roundRing = (ring) => {
  const out = [];
  for (const [lon, lat] of ring) {
    const point = [Number(lon.toFixed(GLOBE_PRECISION)), Number(lat.toFixed(GLOBE_PRECISION))];
    const last = out[out.length - 1];
    if (!last || last[0] !== point[0] || last[1] !== point[1]) out.push(point);
  }
  return out;
};
/** Rounds a polygon; drops it if rounding left no area, and fixes a ring turned inside out. */
const roundPolygon = (polygon) => {
  const rings = polygon.map(roundRing).filter((ring) => ring.length >= 4);
  if (!rings.length) return undefined;
  // A polygon covering more than half the sphere was reversed by rounding: turn it back.
  if (geoArea({ type: 'Polygon', coordinates: rings }) > 2 * Math.PI) {
    return rings.map((ring) => [...ring].reverse());
  }
  return rings;
};
const globeShapes = [...groups.values()]
  .map(({ info, geometries }) => {
    const merged = merge(topo110, geometries);
    const polygons = (merged.type === 'Polygon' ? [merged.coordinates] : merged.coordinates)
      .map(roundPolygon)
      .filter(Boolean);
    return {
      code: info.code,
      kind: info.kind,
      ...(isSmall(merged) ? { small: true } : {}),
      polygons,
    };
  })
  .sort((a, b) => a.code.localeCompare(b.code));

// Dots for markable codes without a 110m shape.
const shaped = new Set(shapes.map((s) => s.code));
const features50 = feature(topo50, topo50.objects.countries).features;
const dots = markable
  .filter((m) => !shaped.has(m.code))
  .map((m) => {
    const lonLat =
      DOT_COORDINATES[m.code] ??
      (() => {
        const f = features50.find((candidate) => candidate.id === m.numericCode);
        if (!f) throw new Error(`No 50m shape or DOT_COORDINATES entry for ${m.code}`);
        return geoCentroid(f);
      })();
    const point = projection(lonLat);
    if (!point) throw new Error(`Could not project ${m.code}`);
    return {
      code: m.code,
      x: round(point[0]),
      y: round(point[1] - top),
      lon: Number(lonLat[0].toFixed(2)),
      lat: Number(lonLat[1].toFixed(2)),
    };
  });
const flatDots = dots.map(({ code, x, y }) => ({ code, x, y }));

// Name labels (SPEC.md §5.1): one per markable place, at the centre of its largest part (so the
// US label sits on the mainland, not between Alaska and Hawaii), with that part's width, which
// decides how far the map must be zoomed in before the name fits. Dots get a narrow width.
const labels = [
  ...[...groups.values()]
    .filter(({ info }) => info.kind === 'markable')
    .map(({ info, geometries }) => {
      const merged = merge(topo110, geometries);
      const parts = merged.type === 'Polygon' ? [merged.coordinates] : merged.coordinates;
      const largest = parts
        .map((coordinates) => ({ type: 'Polygon', coordinates }))
        .reduce((a, b) => (path.area(b) > path.area(a) ? b : a));
      const [x, y] = path.centroid(largest);
      const [[x0], [x1]] = path.bounds(largest);
      return { code: info.code, x: round(x), y: round(y - top), width: round(x1 - x0) };
    }),
  ...flatDots.map(({ code, x, y }) => ({ code, x, y, width: 2 })),
].sort((a, b) => a.code.localeCompare(b.code));
const globeDots = dots.map(({ code, lon, lat }) => ({ code, lon, lat }));

// Globe name labels: the centre of each place's largest part (by area on the sphere) and its
// east–west width in degrees of arc, which decides when the name fits (SPEC.md §5.1).
const globeLabels = [
  ...[...groups.values()]
    .filter(({ info }) => info.kind === 'markable')
    .map(({ info, geometries }) => {
      const merged = merge(topo110, geometries);
      const parts = merged.type === 'Polygon' ? [merged.coordinates] : merged.coordinates;
      const largest = parts
        .map((coordinates) => ({ type: 'Polygon', coordinates }))
        .reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a));
      const [lon, lat] = geoCentroid(largest);
      const [[west], [east]] = geoBounds(largest);
      const span = east >= west ? east - west : east + 360 - west;
      const width = span * Math.cos((lat * Math.PI) / 180);
      return {
        code: info.code,
        lon: Number(lon.toFixed(2)),
        lat: Number(lat.toFixed(2)),
        width: Number(width.toFixed(1)),
      };
    }),
  ...globeDots.map(({ code, lon, lat }) => ({ code, lon, lat, width: 0.2 })),
].sort((a, b) => a.code.localeCompare(b.code));

// Shift paths so the map starts at y = 0 (fitWidth centres the globe vertically).
const shiftY = (d) =>
  top === 0
    ? d
    : d.replace(
        /(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g,
        (_, x, y) => `${x},${round(Number(y) - top)}`,
      );
for (const shape of shapes) shape.d = shiftY(shape.d);

// The globe's outline (ocean) and a 10° grid of lines, drawn behind the countries.
const frame = { sphere: shiftY(path(sphere)), graticule: shiftY(path(geoGraticule10())) };

const module = `// Generated by scripts/generate-map.mjs. Do not edit by hand.
// Source: world-atlas@${atlasVersion} (ISC; Natural Earth data, public domain), d3-geo Natural Earth projection.

import type { MapDot, MapFrame, MapLabel, MapShape, MapViewBox } from './types';

export const MAP_VIEWBOX: MapViewBox = { width: ${MAP_WIDTH}, height: ${height} };

export const MAP_SHAPES: readonly MapShape[] = ${JSON.stringify(shapes, null, 2)};

export const MAP_DOTS: readonly MapDot[] = ${JSON.stringify(flatDots, null, 2)};

export const MAP_FRAME: MapFrame = ${JSON.stringify(frame, null, 2)};

export const MAP_LABELS: readonly MapLabel[] = ${JSON.stringify(labels, null, 2)};
`;

// Review aid only (docs/design/map-preview.svg); colors are fixed here on purpose.
// Unmarked state everywhere: dots look exactly like unmarked land, no outline (ADR 0006).
const fill = { markable: '#E8E2D9', territory: '#C9C2B8', disputed: '#C9C2B8' };
const preview = [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MAP_WIDTH} ${height}" role="img">`,
  `<title>Postcards map preview (generated)</title>`,
  `<rect width="${MAP_WIDTH}" height="${height}" fill="#FAF8F5"/>`,
  ...shapes.map(
    (s) =>
      `<path d="${s.d}" fill="${fill[s.kind]}" stroke="#FFFFFF" stroke-width="0.5"><title>${s.code}${s.belongsTo ? ` (${s.belongsTo})` : ''}</title></path>`,
  ),
  ...flatDots.map(
    (d) =>
      `<circle cx="${d.x}" cy="${d.y}" r="2.5" fill="#E8E2D9"><title>${d.code}</title></circle>`,
  ),
  `</svg>`,
  '',
].join('\n');

const globeModule = `// Generated by scripts/generate-map.mjs. Do not edit by hand.
// Source: world-atlas@${atlasVersion} (ISC; Natural Earth data, public domain). Longitude/latitude, ${GLOBE_PRECISION} decimals.

import type { GlobeDot, GlobeLabel, GlobeShape } from './types';

export const GLOBE_SHAPES: readonly GlobeShape[] = ${JSON.stringify(globeShapes)};

export const GLOBE_DOTS: readonly GlobeDot[] = ${JSON.stringify(globeDots)};

export const GLOBE_LABELS: readonly GlobeLabel[] = ${JSON.stringify(globeLabels)};
`;

const targets = [
  [resolve(import.meta.dirname, '../src/map/map.generated.ts'), module],
  [resolve(import.meta.dirname, '../src/globe/globe.generated.ts'), globeModule],
  [resolve(import.meta.dirname, '../../../docs/design/map-preview.svg'), preview],
];

if (process.argv.includes('--check')) {
  // The .ts file is formatted by prettier after writing, so only compare the data it contains.
  const stale = targets.filter(([file, content]) => {
    let current = '';
    try {
      current = readFileSync(file, 'utf8');
    } catch {
      return true;
    }
    return file.endsWith('.ts') ? !sameData(current, content) : current !== content;
  });
  if (stale.length) {
    console.error(
      `Out of date: ${stale.map(([f]) => f).join(', ')}. Run: pnpm --filter @postcards/core generate:map`,
    );
    process.exit(1);
  }
  console.log('Map data is up to date.');
} else {
  for (const [file, content] of targets) writeFileSync(file, content);
  console.log(
    `Wrote ${shapes.length} shapes and ${dots.length} dots (viewBox ${MAP_WIDTH}×${height}).`,
  );
}

/** Compares two versions of the generated module ignoring formatting. */
function sameData(a, b) {
  const normalize = (s) => s.replace(/\/\/.*$/gm, '').replace(/[\s,'"]/g, '');
  return normalize(a) === normalize(b);
}
