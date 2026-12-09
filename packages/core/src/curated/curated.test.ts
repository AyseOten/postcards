import { isMarkable } from '../countries';
import { checkItemInput } from '../lists';
import {
  CURATED_LISTS,
  CURATED_TIPS,
  getCuratedLists,
  getCuratedTips,
  getVisaTip,
  TIP_TOPICS,
} from './index';

const texts = [
  ...CURATED_LISTS.flatMap((l) => l.items.flatMap((i) => [i.name, ...(i.note ? [i.note] : [])])),
  ...CURATED_TIPS.map((t) => t.text),
];

describe('curated lists and tips (Phase 2 spec §5.7, §5.7a)', () => {
  it('has Turkish and English for every text', () => {
    for (const text of texts) {
      expect(text.tr.trim()).not.toBe('');
      expect(text.en.trim()).not.toBe('');
    }
  });

  it('never states an exact price', () => {
    const price = /\d[\d.,]*\s*(₺|TL|€|\$|£|¥|yen|euro|dolar|dollar|lira)|(₺|€|\$|£|¥)\s*\d/i;
    for (const text of texts) {
      expect(text.tr).not.toMatch(price);
      expect(text.en).not.toMatch(price);
    }
  });

  it('records when each list and tip was checked', () => {
    for (const item of [...CURATED_LISTS, ...CURATED_TIPS]) {
      expect(item.checked).toMatch(/^20\d{2}-(0[1-9]|1[0-2])$/);
    }
  });

  it('uses known countries, and items that fit in a list', () => {
    for (const list of CURATED_LISTS) {
      expect(isMarkable(list.countryCode)).toBe(true);
      for (const item of list.items) {
        for (const locale of ['tr', 'en'] as const) {
          const input = {
            name: item.name[locale],
            ...(item.note ? { note: item.note[locale] } : {}),
          };
          expect(checkItemInput(input, list.kind).ok).toBe(true);
        }
      }
    }
    for (const tip of CURATED_TIPS) expect(isMarkable(tip.countryCode)).toBe(true);
  });

  it('links only to https sources, and writes visa notes for one passport', () => {
    for (const tip of CURATED_TIPS) {
      if (tip.link) expect(tip.link).toMatch(/^https:\/\//);
      if (tip.topic === 'visa') {
        expect(tip.passport).toBe('TR');
        // A few words for the "Kısaca" tile.
        expect(tip.summary?.tr.length).toBeLessThanOrEqual(45);
        expect(tip.summary?.en.length).toBeLessThanOrEqual(45);
      } else {
        expect(tip.summary).toBeUndefined();
      }
    }
  });

  it('gives a country its lists in order and its tips with the visa first', () => {
    expect(getCuratedLists('JP').map((l) => l.kind)).toEqual(['buy', 'eat', 'see']);
    expect(getCuratedTips('JP')[0]?.topic).toBe('visa');
    expect(TIP_TOPICS[0]).toBe('visa');
    expect(getCuratedLists('ZZ')).toEqual([]);
    expect(getVisaTip('JP')?.summary?.tr).toBe('90 güne kadar vize gerekmez');
    expect(getVisaTip('JP', 'DE')).toBeUndefined();
    expect(getVisaTip('ZZ')).toBeUndefined();
    // Rules with fines come before softer tips (2026-12-08 additions).
    expect(getCuratedTips('TH').map((t) => t.topic)).toEqual([
      'season',
      'laws',
      'dress',
      'money',
      'transport',
      'customs',
    ]);
    expect(getCuratedTips('SG').some((t) => /Sakız/.test(t.text.tr))).toBe(true);
  });
});
