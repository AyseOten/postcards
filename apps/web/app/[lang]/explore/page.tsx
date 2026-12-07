import { listMarkable } from '@postcards/core';
import { getCountryFacts } from '@postcards/core/facts';
import { ExploreView, type CardPhoto } from '../../../components/explore/ExploreView';
import { cardPhoto } from '../../../lib/country-photo';
import { pageLocale, type LocaleParams } from '../../../lib/page-locale';

/**
 * The Explore tab: every country with its photo, search and a continent filter, and the user's
 * own lists (Phase 2 spec §5.6). Only a small photo URL per country goes to the browser.
 */
export default async function Page(props: LocaleParams) {
  await pageLocale(props);
  const photos: Record<string, CardPhoto> = {};
  for (const country of listMarkable()) {
    const photo = getCountryFacts(country.code).photo;
    if (photo) {
      photos[country.code] = {
        src: cardPhoto(photo),
        ...(photo.focus ? { focus: photo.focus } : {}),
      };
    }
  }
  return <ExploreView photos={photos} />;
}
