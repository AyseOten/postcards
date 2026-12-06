import { isCountry, isMarkable, MARKABLE_CODES } from '../countries';
import {
  DISPUTED,
  getMapDots,
  getMapFrame,
  getMapLabels,
  getMapShapes,
  getMapViewBox,
  SHAPES_WITHOUT_ID,
  TERRITORIES,
} from './index';

const shapes = getMapShapes();
const dots = getMapDots();
const { width, height } = getMapViewBox();
const markableShapes = shapes.filter((s) => s.kind === 'markable');
const shapeByCode = new Map(shapes.map((s) => [s.code, s]));

/** All x,y pairs in an SVG path produced by d3-geo (M/L/Z commands, "x,y" coordinates). */
function points(d: string): [number, number][] {
  return [...d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((m) => [
    Number(m[1]),
    Number(m[2]),
  ]);
}

describe('map view box', () => {
  it('is 1000 wide with the Natural Earth aspect ratio (~0.52)', () => {
    expect(width).toBe(1000);
    expect(height / width).toBeGreaterThan(0.5);
    expect(height / width).toBeLessThan(0.54);
  });
});

describe('map coverage', () => {
  it('shows every markable place exactly once, as a shape or a dot', () => {
    const shown = [...markableShapes.map((s) => s.code), ...dots.map((d) => d.code)].sort();
    expect(shown).toEqual([...MARKABLE_CODES]);
  });

  it('has one shape per code', () => {
    expect(new Set(shapes.map((s) => s.code)).size).toBe(shapes.length);
  });

  it('only uses markable codes for markable shapes', () => {
    for (const shape of markableShapes) expect(isMarkable(shape.code)).toBe(true);
  });

  it('draws Antarctica as a markable shape (ADR 0005)', () => {
    expect(shapeByCode.get('AQ')?.kind).toBe('markable');
  });
});

describe('shapes without an id in world-atlas (ADR 0005)', () => {
  it('maps N. Cyprus to XN, Kosovo to XK and Somaliland to SO', () => {
    expect(SHAPES_WITHOUT_ID).toEqual({ Kosovo: 'XK', 'N. Cyprus': 'XN', Somaliland: 'SO' });
    for (const code of ['XN', 'XK', 'SO', 'CY']) {
      expect(shapeByCode.get(code)?.kind).toBe('markable');
    }
  });

  it('draws Cyprus and Northern Cyprus as two separate shapes', () => {
    expect(shapeByCode.get('CY')?.d).not.toBe(shapeByCode.get('XN')?.d);
  });

  it('merges Somaliland into a single Somalia shape', () => {
    expect(shapes.filter((s) => s.code === 'SO')).toHaveLength(1);
  });
});

describe('territories and disputed areas (ADR 0005)', () => {
  it('draws the five territories grey with the country they belong to', () => {
    const territories = shapes.filter((s) => s.kind === 'territory');
    expect(territories.map((s) => s.code)).toEqual(['FK', 'GL', 'NC', 'PR', 'TF']);
    for (const territory of territories) {
      expect(territory.belongsTo).toBe(TERRITORIES[territory.code]);
      expect(isCountry(territory.belongsTo ?? '')).toBe(true);
      expect(isMarkable(territory.code)).toBe(false);
    }
  });

  it('draws Western Sahara as disputed, without an owner', () => {
    const disputed = shapes.filter((s) => s.kind === 'disputed');
    expect(disputed.map((s) => s.code)).toEqual([...DISPUTED]);
    expect(disputed[0]?.belongsTo).toBeUndefined();
    expect(isMarkable('EH')).toBe(false);
  });
});

describe('geometry', () => {
  it.each(shapes.map((s) => [s.code, s] as const))(
    '%s has a non-empty path inside the view box',
    (_code, shape) => {
      expect(shape.d.startsWith('M')).toBe(true);
      const coords = points(shape.d);
      expect(coords.length).toBeGreaterThan(2);
      for (const [x, y] of coords) {
        expect(x).toBeGreaterThanOrEqual(-1);
        expect(x).toBeLessThanOrEqual(width + 1);
        expect(y).toBeGreaterThanOrEqual(-1);
        expect(y).toBeLessThanOrEqual(height + 1);
      }
    },
  );

  it('places every dot inside the view box', () => {
    for (const dot of dots) {
      expect(dot.x).toBeGreaterThanOrEqual(0);
      expect(dot.x).toBeLessThanOrEqual(width);
      expect(dot.y).toBeGreaterThanOrEqual(0);
      expect(dot.y).toBeLessThanOrEqual(height);
    }
  });

  it('places known countries roughly where they are', () => {
    // Projected x grows eastward, y grows southward.
    const center = (code: string): [number, number] => {
      const coords = points(shapeByCode.get(code)?.d ?? '');
      return [
        coords.reduce((sum, [x]) => sum + x, 0) / coords.length,
        coords.reduce((sum, [, y]) => sum + y, 0) / coords.length,
      ];
    };
    const [trX, trY] = center('TR');
    const [jpX] = center('JP');
    const [brX, brY] = center('BR');
    expect(jpX).toBeGreaterThan(trX);
    expect(brX).toBeLessThan(trX);
    expect(brY).toBeGreaterThan(trY);
  });

  it('gives Tuvalu a dot from DOT_COORDINATES and Malta one from the 50m data', () => {
    expect(dots.map((d) => d.code)).toEqual(expect.arrayContaining(['TV', 'MT', 'SG', 'VA']));
  });

  it('keeps the generated data small enough for the web bundle', () => {
    const size = shapes.reduce((sum, s) => sum + s.d.length, 0);
    expect(size).toBeLessThan(140_000);
  });

  it('draws the globe outline and grid inside the viewBox', () => {
    const { sphere, graticule } = getMapFrame();
    for (const d of [sphere, graticule]) {
      const coords = points(d);
      expect(coords.length).toBeGreaterThan(10);
      for (const [x, y] of coords) {
        expect(x).toBeGreaterThanOrEqual(-0.5);
        expect(x).toBeLessThanOrEqual(width + 0.5);
        expect(y).toBeGreaterThanOrEqual(-0.5);
        expect(y).toBeLessThanOrEqual(height + 0.5);
      }
    }
    // The outline touches the top and bottom edges (the map starts at y = 0).
    const ys = points(sphere).map(([, y]) => y);
    expect(Math.min(...ys)).toBeCloseTo(0, 0);
    expect(Math.max(...ys)).toBeGreaterThan(height - 2);
  });

  it('marks small islands and countries for a thinner outline', () => {
    const small = new Set(shapes.filter((s) => s.small).map((s) => s.code));
    for (const code of ['LU', 'CY', 'JM', 'TT', 'QA']) expect(small.has(code)).toBe(true);
    for (const code of ['FR', 'TR', 'JP', 'BE']) expect(small.has(code)).toBe(false);
  });
});

describe('name labels (SPEC.md §5.1)', () => {
  const labels = getMapLabels();
  const { width, height } = getMapViewBox();

  it('has exactly one label per markable place, inside the view box', () => {
    expect(labels.map((l) => l.code).sort()).toEqual([...MARKABLE_CODES].sort());
    for (const label of labels) {
      expect(label.x).toBeGreaterThanOrEqual(0);
      expect(label.x).toBeLessThanOrEqual(width);
      expect(label.y).toBeGreaterThanOrEqual(0);
      expect(label.y).toBeLessThanOrEqual(height);
      expect(label.width).toBeGreaterThan(0);
    }
  });

  it('puts a name on the largest part: the US on the mainland, not between Alaska and Hawaii', () => {
    const at = (code: string) => labels.find((l) => l.code === code);
    const us = at('US');
    const canada = at('CA');
    expect(us && canada && us.y > canada.y).toBe(true);
    expect(us?.x).toBeGreaterThan(200);
  });

  it('gives dots a narrow width, so their names come last when zooming in', () => {
    const dotCodes = new Set(getMapDots().map((d) => d.code));
    for (const label of labels.filter((l) => dotCodes.has(l.code))) {
      expect(label.width).toBe(2);
    }
  });
});
