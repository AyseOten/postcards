import { getSchengenVisaStats, SCHENGEN_MEMBERS, SCHENGEN_VISA_STATS_SOURCE } from './index';

describe('Schengen visa statistics for consulates in Türkiye (European Commission, 2024)', () => {
  it('gives the multiple-entry share and the refusal rate as the Commission counts them', () => {
    const greece = getSchengenVisaStats('GR');
    expect(greece).toMatchObject({ year: 2024, applied: 296377 });
    expect(greece?.multipleEntryShare).toBeCloseTo(0.741, 3);
    expect(greece?.refusalRate).toBeCloseTo(0.106, 3);
    expect(getSchengenVisaStats('DE')?.multipleEntryShare).toBeCloseTo(0.941, 3);
  });

  it('has numbers only for Schengen members, and shares between 0 and 1', () => {
    const covered = SCHENGEN_MEMBERS.filter((code) => getSchengenVisaStats(code));
    // Iceland and Liechtenstein have no consulate in Türkiye.
    expect(SCHENGEN_MEMBERS.filter((code) => !covered.includes(code))).toEqual(['IS', 'LI']);
    for (const s of covered.map(getSchengenVisaStats)) {
      if (!s) throw new Error('covered');
      expect(s.multipleEntryShare).toBeGreaterThanOrEqual(0);
      expect(s.multipleEntryShare).toBeLessThanOrEqual(1);
      expect(s.refusalRate).toBeGreaterThanOrEqual(0);
      expect(s.refusalRate).toBeLessThan(1);
    }
    expect(getSchengenVisaStats('TR')).toBeUndefined();
    expect(getSchengenVisaStats('GB')).toBeUndefined();
    expect(SCHENGEN_VISA_STATS_SOURCE.url).toMatch(/^https:\/\/home-affairs\.ec\.europa\.eu\//);
  });
});
