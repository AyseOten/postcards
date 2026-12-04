import { getTravelerTitle, TRAVELER_TITLES } from './titles';

describe('getTravelerTitle (SPEC.md §5.4)', () => {
  it.each([
    [0, 'ready'],
    [1, 'weekend-explorer'],
    [4, 'weekend-explorer'],
    [5, 'passport-collector'],
    [14, 'passport-collector'],
    [15, 'border-hunter'],
    [29, 'border-hunter'],
    [30, 'world-traveler'],
    [49, 'world-traveler'],
    [50, 'legendary-nomad'],
    [198, 'legendary-nomad'],
  ])('%i countries → %s', (count, title) => {
    expect(getTravelerTitle(count)).toBe(title);
  });

  it.each([-1, 1.5, Number.NaN])('rejects %p', (count) => {
    expect(() => getTravelerTitle(count)).toThrow(RangeError);
  });

  it('defines six titles with increasing thresholds', () => {
    expect(TRAVELER_TITLES).toHaveLength(6);
    const thresholds = TRAVELER_TITLES.map((t) => t.minCountries);
    expect(thresholds).toEqual([0, 1, 5, 15, 30, 50]);
  });
});
