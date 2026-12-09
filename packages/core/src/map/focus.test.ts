import { MAP_LABELS } from './map.generated';
import { continentBox, type MapBox } from './focus';

const boxOf = (continent: Parameters<typeof continentBox>[0]): MapBox => {
  const box = continentBox(continent);
  if (!box) throw new Error(`no box for ${continent}`);
  return box;
};

const label = (code: string) => MAP_LABELS.find((l) => l.code === code);
const inside = (box: { x: number; y: number; width: number; height: number }, code: string) => {
  const l = label(code);
  return Boolean(
    l && l.x >= box.x && l.x <= box.x + box.width && l.y >= box.y && l.y <= box.y + box.height,
  );
};

describe('continentBox (2026-12-09)', () => {
  it('frames Europe around its core, not out to the Pacific', () => {
    const box = boxOf('EU');
    for (const code of ['FR', 'DE', 'IT', 'ES', 'PL', 'GR']) expect(inside(box, code)).toBe(true);
    expect(inside(box, 'JP')).toBe(false);
    expect(inside(box, 'US')).toBe(false);
    expect(box.width).toBeLessThan(400);
  });

  it('frames South America and Asia on their own side of the map', () => {
    const sa = boxOf('SA');
    expect(inside(sa, 'BR')).toBe(true);
    expect(inside(sa, 'FR')).toBe(false);
    const asia = boxOf('AS');
    expect(inside(asia, 'CN')).toBe(true);
    expect(inside(asia, 'BR')).toBe(false);
  });

  it('frames Oceania around Australia, not the whole map across the date line', () => {
    const oc = boxOf('OC');
    expect(inside(oc, 'AU')).toBe(true);
    expect(oc.width).toBeLessThan(500);
  });

  it('stays inside the map for every continent', () => {
    for (const c of ['AF', 'AN', 'AS', 'EU', 'NA', 'OC', 'SA'] as const) {
      const box = boxOf(c);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(1000);
      expect(box.y + box.height).toBeLessThanOrEqual(520);
      expect(box.width).toBeGreaterThan(0);
    }
  });
});
