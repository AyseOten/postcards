import { getMapLabels, getMapViewBox } from '../map';
import type { Trip } from '../trips';
import { tripRouteMap } from './index';

const trip = (extra: Partial<Trip> = {}): Trip => ({
  id: 't1',
  title: 'Asya',
  stops: [],
  flights: [],
  expenses: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});

const box = (viewBox: string) => viewBox.split(' ').map(Number) as [number, number, number, number];

describe('the route map on a trip page (Phase 3 spec §5.5)', () => {
  it('has nothing to draw for a trip without places', () => {
    expect(tripRouteMap(trip())).toBeUndefined();
  });

  it('numbers the stops at their countries and joins ground legs in order', () => {
    const map = tripRouteMap(
      trip({
        stops: [
          { id: 'a', countryCode: 'IT' },
          { id: 'b', countryCode: 'FR', transport: 'train' },
          { id: 'c', countryCode: 'ES', transport: 'flight' },
        ],
      }),
    );
    expect(map?.stops.map((s) => [s.code, s.n])).toEqual([
      ['IT', 1],
      ['FR', 2],
      ['ES', 3],
    ]);
    // No flights entered: the flown leg is still drawn as a line, so the route stays whole.
    expect(map?.legs).toHaveLength(2);
    const italy = getMapLabels().find((l) => l.code === 'IT');
    expect(map?.stops[0]).toMatchObject({ x: italy?.x, y: italy?.y });
  });

  it('draws flights as arcs bowing north from airport to airport, on the world map', () => {
    const map = tripRouteMap(
      trip({
        stops: [
          { id: 'a', countryCode: 'JP' },
          { id: 'b', countryCode: 'KR', transport: 'flight' },
        ],
        flights: [{ id: 'f', from: 'IST', to: 'HND' }],
      }),
    );
    expect(map?.flights).toHaveLength(1);
    expect(map?.legs).toEqual([]);
    const [ist, hnd] = map?.airports ?? [];
    // Istanbul's airport lies near Türkiye's label: the same projection as the map.
    const turkey = getMapLabels().find((l) => l.code === 'TR');
    expect(Math.abs((ist?.x ?? 0) - (turkey?.x ?? 0))).toBeLessThan(30);
    expect(ist?.x).toBeLessThan(hnd?.x ?? 0);
    const control = map?.flights[0]?.d.match(/Q(-?[\d.]+) (-?[\d.]+)/);
    expect(Number(control?.[2])).toBeLessThan(Math.min(ist?.y ?? 0, hnd?.y ?? 0));
  });

  it('keeps both ends of a long flight in a tall phone screen (2026-12-11)', () => {
    const ratio = 390 / 844;
    const map = tripRouteMap(trip({ flights: [{ id: 'f', from: 'IST', to: 'NRT' }] }), ratio);
    const [x, y, w, h] = box(map?.viewBox ?? '');
    expect(w / h).toBeCloseTo(ratio, 1);
    for (const airport of map?.airports ?? []) {
      expect(airport.x).toBeGreaterThan(x);
      expect(airport.x).toBeLessThan(x + w);
      expect(airport.y).toBeGreaterThan(y);
      expect(airport.y).toBeLessThan(y + h);
    }
  });

  it('frames the route inside the world map, wider than tall', () => {
    const { width: mapWidth, height: mapHeight } = getMapViewBox();
    for (const t of [
      trip({ stops: [{ id: 'a', countryCode: 'VA' }] }),
      trip({ flights: [{ id: 'f', from: 'IST', to: 'JFK' }] }),
      trip({ flights: [{ id: 'f', from: 'SYD', to: 'LHR' }] }),
    ]) {
      const map = tripRouteMap(t);
      const [x, y, w, h] = box(map?.viewBox ?? '');
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(mapWidth + 0.1);
      expect(y + h).toBeLessThanOrEqual(mapHeight + 0.1);
      expect(w).toBeGreaterThan(h);
      expect(map?.unit).toBeCloseTo(w / 100, 0);
    }
  });

  it('skips airports that are not in the data', () => {
    expect(tripRouteMap(trip({ flights: [{ id: 'f', from: 'XXX', to: 'IST' }] }))).toBeUndefined();
  });
});
