import { geoInterpolate } from 'd3-geo';
import { GLOBE_HOME, globeArc, globePoint, placeCentre } from '../globe';
import type { ReplayScript } from './index';
import {
  countUp,
  ease,
  filledCountries,
  globeCentreAt,
  routeAt,
  sceneTime,
  tripLegs,
} from './motion';

const script = (countries: string[], trips = 3) =>
  ({
    countries,
    trips: Array.from({ length: trips }, (_, i) => ({ id: `t${i}` })),
  }) as unknown as ReplayScript;

describe('Replay motion (spec §5.2)', () => {
  it('knows the scene and how far into it, at every moment', () => {
    expect(sceneTime(0)).toEqual({ kind: 'opening', t: 0 });
    expect(sceneTime(1000)).toEqual({ kind: 'opening', t: 0.5 });
    expect(sceneTime(4000)).toEqual({ kind: 'globe', t: 0.5 });
    expect(sceneTime(8000)).toEqual({ kind: 'routes', t: 0.5 });
    expect(sceneTime(11_500)).toEqual({ kind: 'numbers', t: 0.5 });
    expect(sceneTime(14_999).kind).toBe('ending');
    expect(sceneTime(99_999).kind).toBe('ending');
  });

  it('eases smoothly and counts up to the exact value', () => {
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(0.5)).toBe(0.5);
    expect(countUp(42, 0)).toBe(0);
    expect(countUp(42, 0.4)).toBeGreaterThan(0);
    expect(countUp(42, 0.8)).toBe(42);
    expect(countUp(42, 1)).toBe(42);
  });

  it('gives each trip its own slice of the routes scene', () => {
    expect(routeAt(script([], 3), 0)).toEqual({ index: 0, progress: 0 });
    expect(routeAt(script([], 3), 0.5).index).toBe(1);
    expect(routeAt(script([], 3), 1)).toEqual({ index: 2, progress: 1 });
    expect(routeAt(script([], 1), 0.9).progress).toBe(1);
  });

  it('turns the globe from home to the first country, filling countries in order', () => {
    const s = script(['JP', 'KR', 'TH']);
    expect(globeCentreAt(s, 0)).toEqual(GLOBE_HOME);
    expect(globeCentreAt(s, 1)).toEqual(placeCentre('JP'));
    expect(filledCountries(s, 0)).toEqual([]);
    expect(filledCountries(s, 0.5).length).toBeGreaterThan(0);
    expect(filledCountries(s, 1)).toEqual(['JP', 'KR', 'TH']);
  });

  it('draws a trip from its airports, or from its countries without flights', () => {
    expect(tripLegs(['IST', 'NRT'], ['JP'])).toEqual([
      expect.objectContaining({ lon: expect.any(Number) }),
      expect.objectContaining({ lon: expect.any(Number) }),
    ]);
    expect(tripLegs([], ['FR', 'IT'])).toEqual([placeCentre('FR'), placeCentre('IT')]);
  });
});

describe('globe helpers for the Replay', () => {
  const view = { centre: { lon: 35, lat: 39 }, zoom: 1, width: 1000, height: 1000 };

  it('places a point on the near side and hides one behind', () => {
    expect(globePoint(view, 35, 39)).toEqual({ x: 500, y: 500 });
    expect(globePoint(view, -145, -39)).toBeUndefined();
  });

  it('draws a great-circle arc, partly or fully', () => {
    const istanbul = { lon: 28.98, lat: 41.01 };
    const tokyo = { lon: 139.69, lat: 35.69 };
    const full = globeArc(view, istanbul, tokyo, 1);
    const half = globeArc(view, istanbul, tokyo, 0.5);
    expect(full).toMatch(/^M/);
    // The half arc ends at the great circle's midpoint, not at Tokyo.
    const end = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).slice(-2).map(Number);
    const mid = geoInterpolate([istanbul.lon, istanbul.lat], [tokyo.lon, tokyo.lat])(0.5);
    const midOnScreen = globePoint(view, mid[0], mid[1]);
    expect(end(half)[0]).toBeCloseTo(midOnScreen?.x ?? NaN, 0);
    expect(end(half)[1]).toBeCloseTo(midOnScreen?.y ?? NaN, 0);
    expect(end(full)).not.toEqual(end(half));
  });
});
