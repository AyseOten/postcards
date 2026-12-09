import { getStamps, stampAlbum } from './stamps';
import { mark } from './test-helpers';

describe('getStamps (SPEC.md §5.5)', () => {
  it('gives no stamps without marks', () => {
    expect(getStamps([])).toEqual([]);
  });

  it('gives a stamp for each visited or lived country, oldest first', () => {
    const tr = mark('TR', 'lived');
    const jp = mark('JP');
    expect(getStamps([jp, tr])).toEqual([
      { countryCode: 'TR', earnedAt: tr.createdAt },
      { countryCode: 'JP', earnedAt: jp.createdAt },
    ]);
  });

  it('gives no stamp for wishlist countries', () => {
    expect(getStamps([mark('JP', 'wishlist')])).toEqual([]);
  });

  it('gives no stamp for Antarctica (ADR 0007)', () => {
    expect(getStamps([mark('AQ')])).toEqual([]);
  });

  it('uses the marking time, not the first-visit year (ADR 0007)', () => {
    const tr = mark('TR', 'visited', { firstVisitYear: 1999 });
    expect(getStamps([tr])[0]?.earnedAt).toBe(tr.createdAt);
  });

  it('removes the stamp when the country moves to the wishlist', () => {
    expect(getStamps([mark('TR'), mark('TR', 'wishlist')])).toEqual([]);
  });

  it('gives Northern Cyprus and Kosovo stamps like any country', () => {
    expect(getStamps([mark('XN'), mark('XK')]).map((s) => s.countryCode)).toEqual(['XN', 'XK']);
  });
});

describe('stampAlbum (2026-12-09)', () => {
  it('lists earned stamps newest first, then wished-for ones as locked', () => {
    const marks = [
      { countryCode: 'TR', status: 'lived' as const, createdAt: '2026-01-01T00:00:00.000Z' },
      { countryCode: 'IS', status: 'wishlist' as const, createdAt: '2026-01-02T00:00:00.000Z' },
      { countryCode: 'JP', status: 'visited' as const, createdAt: '2026-01-03T00:00:00.000Z' },
      { countryCode: 'PE', status: 'wishlist' as const, createdAt: '2026-01-04T00:00:00.000Z' },
    ];
    expect(stampAlbum(marks)).toEqual([
      { countryCode: 'JP', locked: false },
      { countryCode: 'TR', locked: false },
      { countryCode: 'PE', locked: true },
      { countryCode: 'IS', locked: true },
    ]);
  });
});
