import {
  coverView,
  fullView,
  panBy,
  reshape,
  toViewBox,
  zoomAt,
  zoomOf,
} from '../components/map/viewport/view';

const world = { width: 1000, height: 520 };
const ratio = 1000 / 520;

describe('map viewport math (SPEC.md §5.1)', () => {
  it('shows the whole world at 1× in a box of the same shape', () => {
    expect(toViewBox(fullView(world, ratio))).toBe('0 0 1000 520');
    expect(zoomOf(fullView(world, ratio), world, ratio)).toBe(1);
  });

  it('fits the whole world in a taller box with ocean above and below', () => {
    expect(fullView(world, 1)).toEqual({ x: 0, y: -240, width: 1000, height: 1000 });
  });

  it('fills a taller box, centred on a point (Türkiye first on phones)', () => {
    const view = coverView(world, 1, { x: 580, y: 160 });
    expect(view.height).toBe(520);
    expect(view.width).toBe(520);
    expect(view.x).toBe(320);
    expect(view.y).toBe(0);
  });

  it('zooms around a point, keeping it in place', () => {
    expect(zoomAt(fullView(world, ratio), world, ratio, 2, { x: 250, y: 130 })).toEqual({
      x: 125,
      y: 65,
      width: 500,
      height: 260,
    });
  });

  it('limits zoom to 1×–8×', () => {
    const full = fullView(world, ratio);
    expect(zoomOf(zoomAt(full, world, ratio, 100, { x: 500, y: 260 }), world, ratio)).toBe(8);
    expect(zoomOf(zoomAt(full, world, ratio, 0.1, { x: 500, y: 260 }), world, ratio)).toBe(1);
  });

  it('stops panning at the edges of the world', () => {
    const zoomed = zoomAt(fullView(world, ratio), world, ratio, 2, { x: 500, y: 260 });
    expect(panBy(zoomed, world, ratio, -9999, -9999)).toMatchObject({ x: 0, y: 0 });
    expect(panBy(zoomed, world, ratio, 9999, 9999)).toMatchObject({ x: 500, y: 260 });
  });

  it('keeps zoom and centre when the box changes shape', () => {
    const zoomed = zoomAt(fullView(world, ratio), world, ratio, 2, { x: 500, y: 260 });
    const turned = reshape(zoomed, world, ratio, 1);
    expect(zoomOf(turned, world, 1)).toBeCloseTo(2);
    expect(turned.x + turned.width / 2).toBeCloseTo(500);
  });
});
