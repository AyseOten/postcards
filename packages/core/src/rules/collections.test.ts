import { REGIONS } from '../countries';
import { getCollections, type CollectionId } from './collections';
import { mark, marks } from './test-helpers';

const byId = (list: ReturnType<typeof getCollections>, id: CollectionId) =>
  list.find((c) => c.id === id);

describe('getCollections (SPEC.md §5.5)', () => {
  it('lists the count, continent and region collections in a fixed order', () => {
    expect(getCollections([]).map((c) => c.id)).toEqual([
      'first-5',
      'first-10',
      'first-25',
      'first-50',
      'all-continents',
      ...REGIONS.map((r) => r.id),
    ]);
  });

  it('starts at zero with nothing completed', () => {
    for (const c of getCollections([])) {
      expect(c.current).toBe(0);
      expect(c.progress).toBe(0);
      expect(c.completed).toBe(false);
    }
  });

  it('completes "first 5" at five visited or lived countries', () => {
    const four = getCollections(marks(['TR', 'JP', 'FR', 'IT']));
    expect(byId(four, 'first-5')).toMatchObject({ current: 4, target: 5, completed: false });
    expect(byId(four, 'first-5')?.progress).toBeCloseTo(0.8);

    const five = getCollections([...marks(['TR', 'JP', 'FR', 'IT']), mark('ES', 'lived')]);
    expect(byId(five, 'first-5')).toMatchObject({ current: 5, progress: 1, completed: true });
    expect(byId(five, 'first-10')).toMatchObject({ current: 5, progress: 0.5, completed: false });
  });

  it('caps progress at the target', () => {
    const six = getCollections(marks(['TR', 'JP', 'FR', 'IT', 'ES', 'DE']));
    expect(byId(six, 'first-5')).toMatchObject({ current: 5, progress: 1 });
  });

  it('ignores wishlist countries', () => {
    const list = getCollections(marks(['TR', 'JP', 'FR', 'IT', 'ES'], 'wishlist'));
    expect(byId(list, 'first-5')?.current).toBe(0);
  });

  it('needs Antarctica to complete all seven continents (ADR 0005)', () => {
    const sixContinents = marks(['TR', 'FR', 'EG', 'US', 'BR', 'AU']);
    expect(byId(getCollections(sixContinents), 'all-continents')).toMatchObject({
      current: 6,
      target: 7,
      completed: false,
    });
    expect(byId(getCollections([...sixContinents, mark('AQ')]), 'all-continents')).toMatchObject({
      current: 7,
      completed: true,
    });
  });

  it('does not count Antarctica as a country for "first N"', () => {
    expect(byId(getCollections([mark('AQ')]), 'first-5')?.current).toBe(0);
  });

  it('tracks regions by their member countries', () => {
    const list = getCollections(marks(['DK', 'NO', 'SE', 'TR']));
    expect(byId(list, 'nordic')).toMatchObject({ current: 3, target: 5, completed: false });
    expect(byId(list, 'mediterranean')).toMatchObject({ current: 1, target: 23 });
  });

  it('completes a region when every member is visited or lived', () => {
    const nordic = REGIONS.find((r) => r.id === 'nordic')?.countries ?? [];
    expect(byId(getCollections(marks(nordic)), 'nordic')?.completed).toBe(true);
  });
});
