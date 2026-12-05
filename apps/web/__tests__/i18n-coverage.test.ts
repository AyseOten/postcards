import { CONTINENTS, getCollections, REGIONS, TRAVELER_TITLES } from '@postcards/core';
import { getMessages, LOCALES } from '@postcards/i18n';

// Domain ids live in @postcards/core and their names in @postcards/i18n.
// This test fails if an id is added in core without a name in every language.
describe.each(LOCALES)('%s names for domain ids', (locale) => {
  const messages = getMessages(locale);

  it('names every traveler title', () => {
    for (const title of TRAVELER_TITLES) {
      expect(messages.titles[title.id]).toBeTruthy();
    }
  });

  it('names every collection', () => {
    for (const collection of getCollections([])) {
      const name =
        collection.kind === 'region'
          ? messages.regions[collection.id as keyof typeof messages.regions]
          : messages.collections[collection.id as keyof typeof messages.collections];
      expect(name).toBeTruthy();
    }
  });

  it('names every region', () => {
    for (const region of REGIONS) {
      expect(messages.regions[region.id]).toBeTruthy();
    }
  });

  it('names every continent', () => {
    for (const continent of CONTINENTS) {
      expect(messages.continents[continent]).toBeTruthy();
    }
  });
});
