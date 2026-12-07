import { isMarkable } from '../countries';
import { isRareCountry, RARE_COUNTRIES } from './rare';

describe('rare stamps (ADR 0025)', () => {
  it('lists only markable places', () => {
    for (const code of RARE_COUNTRIES) expect([code, isMarkable(code)]).toEqual([code, true]);
  });

  it('marks remote island states as rare, and common destinations not', () => {
    expect(isRareCountry('TV')).toBe(true);
    expect(isRareCountry('FR')).toBe(false);
    expect(isRareCountry('TR')).toBe(false);
  });
});
