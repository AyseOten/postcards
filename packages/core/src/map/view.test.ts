import {
  centre,
  centredTransform,
  coverView,
  gestureScaleLimits,
  fitView,
  FOCUS_MAX_ZOOM,
  fullView,
  homeView,
  MAX_ZOOM,
  panBy,
  reshape,
  sameView,
  toViewBox,
  zoomAt,
  zoomOf,
  viewAfterGesture,
} from './view';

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

  it('limits zoom to 1×–24× (deep enough for Malta on a phone)', () => {
    expect(MAX_ZOOM).toBe(24);
    const full = fullView(world, ratio);
    expect(zoomOf(zoomAt(full, world, ratio, 100, { x: 500, y: 260 }), world, ratio)).toBe(
      MAX_ZOOM,
    );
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

  it('starts with the whole world on a box shaped like the world (desktop)', () => {
    expect(homeView(world, ratio, { x: 580, y: 160 })).toEqual(fullView(world, ratio));
  });

  it('starts centred on Türkiye on a phone, showing at least 70% of the world and able to pan', () => {
    const home = homeView(world, 0.6, { x: 580, y: 160 });
    expect(home.width).toBeCloseTo(700);
    expect(home.x + home.width / 2).toBeCloseTo(580);
    // Part of the world is out of view, so dragging sideways moves the map.
    expect(panBy(home, world, 0.6, -100, 0).x).toBeCloseTo(home.x - 100);
  });

  it('knows when the start view is shown again', () => {
    const home = homeView(world, 1, { x: 580, y: 160 });
    const moved = panBy(home, world, 1, 50, 0);
    expect(sameView(home, moved)).toBe(false);
    expect(sameView(home, homeView(world, 1, { x: 580, y: 160 }))).toBe(true);
  });
});

describe('focusing a searched country (2026-12-08)', () => {
  it('frames a large country with room around it, centred on it', () => {
    const view = fitView({ x: 500, y: 100, width: 200, height: 80 }, world, ratio);
    expect(view.x + view.width / 2).toBeCloseTo(600);
    expect(view.width).toBeGreaterThanOrEqual(200 * 1.6 - 0.001);
    expect(zoomOf(view, world, ratio)).toBeLessThan(FOCUS_MAX_ZOOM);
  });

  it('never zooms deeper than the focus limit for a tiny island', () => {
    const view = fitView({ x: 300, y: 300, width: 0.5, height: 0.5 }, world, ratio);
    expect(zoomOf(view, world, ratio)).toBeCloseTo(FOCUS_MAX_ZOOM);
  });

  it('comes close to a small country like North Macedonia, deeper than the old 8× (2026-12-11)', () => {
    // About 4.5° of 360° wide: ~12.5 units of the 1000-unit world.
    const mk = { x: 560, y: 140, width: 12.5, height: 8 };
    const view = fitView(mk, world, ratio);
    expect(zoomOf(view, world, ratio)).toBeGreaterThan(8);
    expect(view.x).toBeLessThanOrEqual(mk.x);
    expect(view.x + view.width).toBeGreaterThanOrEqual(mk.x + mk.width);
    expect(view.y).toBeLessThanOrEqual(mk.y);
    expect(view.y + view.height).toBeGreaterThanOrEqual(mk.y + mk.height);
  });

  it('stays inside the world near an edge', () => {
    const view = fitView({ x: 0, y: 0, width: 10, height: 10 }, world, ratio);
    expect(view.x).toBeGreaterThanOrEqual(0);
    expect(view.y).toBeGreaterThanOrEqual(0);
  });

  it('fits a tall country in a wide box by its height', () => {
    const view = fitView({ x: 400, y: 100, width: 20, height: 200 }, world, ratio);
    expect(view.height).toBeGreaterThanOrEqual(200 * 1.6 - 0.001);
  });
});

describe('viewAfterGesture (phone fingers → the next view)', () => {
  const box = 1.2;
  const screen = { width: 360, height: 300 };
  const start = fullView(world, box);

  it('leaves the view as it was when nothing moved', () => {
    expect(
      viewAfterGesture(start, screen, { scale: 1, translateX: 0, translateY: 0 }, world, box),
    ).toEqual(start);
  });

  it('zooms in around the point the fingers held', () => {
    const at = { x: 90, y: 150 }; // screen point under the fingers
    const scale = 2;
    // Zooming around `at` keeps it in place: translate = at − scale × at.
    const next = viewAfterGesture(
      start,
      screen,
      { scale, translateX: at.x - scale * at.x, translateY: at.y - scale * at.y },
      world,
      box,
    );
    expect(zoomOf(next, world, box)).toBeCloseTo(2);
    const unit = start.width / screen.width;
    const worldAt = { x: start.x + at.x * unit, y: start.y + at.y * unit };
    const nextUnit = next.width / screen.width;
    expect(next.x + at.x * nextUnit).toBeCloseTo(worldAt.x);
    expect(next.y + at.y * nextUnit).toBeCloseTo(worldAt.y);
  });

  it('pans the other way to the fingers, by the same distance on screen', () => {
    const zoomed = zoomAt(start, world, box, 4, centre(start));
    const next = viewAfterGesture(
      zoomed,
      screen,
      { scale: 1, translateX: 36, translateY: 0 },
      world,
      box,
    );
    expect(next.x).toBeCloseTo(zoomed.x - (36 * zoomed.width) / screen.width);
    expect(next.width).toBeCloseTo(zoomed.width);
  });

  it('never goes past the zoom limits, however far the fingers spread', () => {
    const far = viewAfterGesture(
      start,
      screen,
      { scale: 500, translateX: 0, translateY: 0 },
      world,
      box,
    );
    expect(zoomOf(far, world, box)).toBeCloseTo(MAX_ZOOM);
    const out = viewAfterGesture(
      start,
      screen,
      { scale: 0.1, translateX: 0, translateY: 0 },
      world,
      box,
    );
    expect(zoomOf(out, world, box)).toBeCloseTo(1);
  });

  it('gives the allowed gesture scales from the current zoom', () => {
    const zoomed = zoomAt(start, world, box, 4, centre(start));
    const [min, max] = gestureScaleLimits(zoomed, world, box);
    expect(min).toBeCloseTo(1 / 4);
    expect(max).toBeCloseTo(MAX_ZOOM / 4);
  });
});

describe('centredTransform (React Native scales around the centre)', () => {
  it('puts every point where the top-left transform does', () => {
    const box = { width: 360, height: 300 };
    const gesture = { scale: 2.5, translateX: -200, translateY: -90 };
    const t = centredTransform(gesture, box);
    const c = { x: box.width / 2, y: box.height / 2 };
    for (const p of [
      { x: 0, y: 0 },
      { x: 90, y: 150 },
      { x: 360, y: 300 },
    ]) {
      // Centre-based: c + s·(p − c), then translate.
      const shown = {
        x: c.x + t.scale * (p.x - c.x) + t.translateX,
        y: c.y + t.scale * (p.y - c.y) + t.translateY,
      };
      expect(shown.x).toBeCloseTo(gesture.translateX + gesture.scale * p.x);
      expect(shown.y).toBeCloseTo(gesture.translateY + gesture.scale * p.y);
    }
  });
});
