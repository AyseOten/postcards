import { listMarkable } from './index';
import { FACTS_SOURCE_DATE, getCountryFacts } from './facts';
import { COUNTRY_FACTS } from './facts.generated';

const FREE = /^(CC0|Public domain|CC BY(-SA)? [0-9.]+( [a-z]{2})?)$/;

describe('country facts and photos (ADR 0022)', () => {
  it('has a fact sheet for every markable place', () => {
    for (const { code } of listMarkable()) {
      expect(COUNTRY_FACTS[code]).toBeDefined();
    }
  });

  it('records the source date', () => {
    expect(FACTS_SOURCE_DATE).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('uses only free photos from Wikimedia, with an author and a Commons page', () => {
    for (const [code, facts] of Object.entries(COUNTRY_FACTS)) {
      if (!facts.photo) continue;
      const { url, page, author, licence } = facts.photo;
      expect([code, licence]).toEqual([code, expect.stringMatching(FREE)]);
      expect(url).toMatch(/^https:\/\/(thumb|upload)\.wikimedia\.org\//);
      expect(page).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      expect(author.length).toBeGreaterThan(0);
      expect(facts.photo.width).toBeGreaterThanOrEqual(facts.photo.height);
      expect(facts.photo.height).toBeGreaterThan(0);
    }
  });

  it('has sensible numbers and codes', () => {
    for (const facts of Object.values(COUNTRY_FACTS)) {
      if (facts.population !== undefined) expect(facts.population).toBeGreaterThan(0);
      for (const currency of facts.currencies ?? []) expect(currency).toMatch(/^[A-Z]{3}$/);
      if (facts.callingCode) expect(facts.callingCode).toMatch(/^\+\d{1,4}$/);
    }
  });

  it('shows no capital where it is disputed between states', () => {
    expect(getCountryFacts('IL').capital).toBeUndefined();
    expect(getCountryFacts('PS').capital).toBeUndefined();
  });

  it('knows Japan', () => {
    expect(getCountryFacts('JP')).toMatchObject({
      capital: { tr: 'Tokyo', en: 'Tokyo' },
      currencies: ['JPY'],
      drives: 'left',
      callingCode: '+81',
    });
  });

  it('returns an empty sheet for an unknown code', () => {
    expect(getCountryFacts('ZZ')).toEqual({});
  });
});
