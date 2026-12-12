import {
  GLOBE_HOME,
  GLOBE_MAX_ZOOM,
  projectGlobe,
  rotateBy,
  zoomGlobe,
  type GlobeView,
} from './index';

const home: GlobeView = { centre: { ...GLOBE_HOME }, zoom: 1, width: 400, height: 400 };
const codes = (view: GlobeView) => projectGlobe(view).shapes.map((s) => s.code);

describe('globe (ADR 0017)', () => {
  it('starts over Türkiye and shows only the near side', () => {
    const visible = codes(home);
    expect(visible).toEqual(expect.arrayContaining(['TR', 'DE', 'EG', 'IR']));
    expect(visible).not.toContain('AR');
    expect(visible).not.toContain('NZ');
  });

  it('draws every place on the far side after turning half way round', () => {
    const turned = { ...home, centre: { lon: -145, lat: -39 } };
    expect(codes(turned)).toEqual(expect.arrayContaining(['NZ']));
    expect(codes(turned)).not.toContain('TR');
  });

  it('fits the globe in the box with a small margin', () => {
    const { sphere } = projectGlobe(home);
    const xs = [...sphere.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((m) =>
      Number(m[1]),
    );
    expect(Math.min(...xs)).toBeGreaterThan(0);
    expect(Math.max(...xs)).toBeLessThan(400);
  });

  it('keeps small countries as dots only on the near side', () => {
    const dots = projectGlobe(home).dots.map((d) => d.code);
    expect(dots).toContain('MT');
    expect(dots).not.toContain('TV');
  });

  it('turns with a drag: dragging left moves the view east', () => {
    const east = rotateBy(home, -100, 0);
    expect(east.centre.lon).toBeGreaterThan(home.centre.lon);
    expect(rotateBy(home, 0, 10_000).centre.lat).toBe(80);
  });

  it('wraps longitude and limits zoom', () => {
    const far = rotateBy({ ...home, centre: { lon: 179, lat: 0 } }, -50, 0);
    expect(far.centre.lon).toBeLessThan(0);
    expect(zoomGlobe(home, 100).zoom).toBe(GLOBE_MAX_ZOOM);
    expect(zoomGlobe(home, 0.01).zoom).toBe(1);
  });

  it('keeps the data free of polygons turned inside out by rounding', () => {
    // An inside-out ring would cover the whole globe and paint every place on the far side.
    const tiny = { ...home, zoom: 1 };
    const area = projectGlobe(tiny).shapes.find((s) => s.code === 'TR')?.d.length ?? 0;
    expect(area).toBeGreaterThan(0);
    expect(codes(home).length).toBeLessThan(150);
  });
});

describe('globe name labels (SPEC.md §5.1)', () => {
  const at = (frame: ReturnType<typeof projectGlobe>, code: string) =>
    frame.labels.find((label) => label.code === code);

  it('places names on the near side only, away from the edge', () => {
    const frame = projectGlobe(home);
    expect(at(frame, 'TR')).toBeDefined();
    expect(at(frame, 'AR')).toBeUndefined(); // far side
    const tr = at(frame, 'TR');
    // Türkiye is at the centre of the start view.
    expect(Math.abs((tr?.x ?? 0) - home.width / 2)).toBeLessThan(10);
  });

  it('gives each name its place’s width on screen, growing with zoom', () => {
    const near = at(projectGlobe(home), 'TR')?.width ?? 0;
    const zoomed = at(projectGlobe({ ...home, zoom: 3 }), 'TR')?.width ?? 0;
    expect(near).toBeGreaterThan(0);
    expect(zoomed).toBeCloseTo(near * 3, -1);
  });

  it('draws a lighter frame while turning, with the same places (2026-12-11)', () => {
    const view = { centre: { lon: 35, lat: 39 }, zoom: 1, width: 360, height: 360 };
    const full = projectGlobe(view);
    const quick = projectGlobe(view, { quick: true });
    expect(quick.shapes.map((s) => s.code).sort()).toEqual(full.shapes.map((s) => s.code).sort());
    const size = (f: typeof full) => f.shapes.reduce((n, s) => n + s.d.length, 0);
    expect(size(quick)).toBeLessThan(size(full) * 0.6);
  });
});
