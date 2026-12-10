import { listMarkable } from './index';
import { cardPhoto, FACTS_SOURCE_DATE, getCountryFacts, PHOTO_FOCUS } from './facts';
import { COUNTRY_FACTS } from './facts.generated';
import { CURATED_PHOTOS } from './photos.curated';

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

  it('prefers a hand-picked Unsplash photo served from our site, credited (ADR 0030)', () => {
    for (const [code, curated] of Object.entries(CURATED_PHOTOS)) {
      const photo = getCountryFacts(code).photo;
      expect(photo).toEqual({
        url: `/photos/${code.toLowerCase()}.jpg`,
        page: `https://unsplash.com/photos/${curated?.id}`,
        author: curated?.author,
        licence: 'Unsplash License',
        width: curated?.width,
        height: curated?.height,
      });
      expect(curated?.id).toMatch(/^[A-Za-z0-9_-]{11}$/);
      expect(curated?.author.trim().length).toBeGreaterThan(0);
      expect(photo?.width).toBeGreaterThan(photo?.height ?? Infinity);
      // The currency still comes from Wikidata.
      expect(getCountryFacts(code).currencies).toEqual(COUNTRY_FACTS[code]?.currencies);
    }
  });

  it('has currency codes', () => {
    for (const facts of Object.values(COUNTRY_FACTS)) {
      for (const currency of facts.currencies ?? []) expect(currency).toMatch(/^[A-Z]{3}$/);
    }
  });

  it('points the crop at the subject of a lopsided banner', () => {
    expect(getCountryFacts('US').photo?.focus).toBe('82% 50%');
    expect(getCountryFacts('JP').photo?.focus).toBeUndefined();
    for (const [code, focus] of Object.entries(PHOTO_FOCUS)) {
      expect([code, focus]).toEqual([code, expect.stringMatching(/^\d{1,3}% \d{1,3}%$/)]);
      expect(getCountryFacts(code).photo).toBeDefined();
    }
  });

  it('knows Japan', () => {
    expect(getCountryFacts('JP')).toMatchObject({ currencies: ['JPY'] });
  });

  it('returns an empty sheet for an unknown code', () => {
    expect(getCountryFacts('ZZ')).toEqual({});
  });
});

describe('cardPhoto (shared with the phone, 2026-12-10)', () => {
  it('asks Commons for a smaller copy, and uses our own card copy for Unsplash photos', () => {
    const commons = {
      url: 'https://upload.wikimedia.org/x/1920px-Lisbon.jpg',
      page: 'p',
      author: 'a',
      licence: 'CC BY-SA 4.0',
      width: 1920,
      height: 1080,
    };
    expect(cardPhoto(commons)).toBe('https://upload.wikimedia.org/x/960px-Lisbon.jpg');
    expect(cardPhoto({ ...commons, url: '/photos/pt.jpg' })).toBe('/photos/pt-640.jpg');
    expect(cardPhoto({ ...commons, width: 800 })).toBe(commons.url);
  });
});
