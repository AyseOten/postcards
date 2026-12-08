import { arcPath } from './arc';

describe('arcPath: a curved route on the flat map (2026-12-08 design)', () => {
  it('bends a west-to-east route towards the top of the map', () => {
    // Control point above the midpoint (smaller y), a quarter of the distance away.
    expect(arcPath({ x: 0, y: 100 }, { x: 200, y: 100 })).toBe('M0 100Q100 50 200 100');
  });

  it('bends upwards in either direction', () => {
    expect(arcPath({ x: 200, y: 100 }, { x: 0, y: 100 })).toBe('M200 100Q100 50 0 100');
  });

  it('stays a point when both ends are the same place', () => {
    expect(arcPath({ x: 5, y: 5 }, { x: 5, y: 5 })).toBe('M5 5');
  });
});
