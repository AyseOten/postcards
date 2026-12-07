import { ExploreView } from '../../../components/explore/ExploreView';
import { countryPhotos } from '../../../lib/country-photos.server';
import { pageLocale, type LocaleParams } from '../../../lib/page-locale';

/**
 * The Explore tab: every country with its photo, search and a continent filter, and the user's
 * own lists (Phase 2 spec §5.6). Only a small photo URL per country goes to the browser.
 */
export default async function Page(props: LocaleParams) {
  await pageLocale(props);
  return <ExploreView photos={countryPhotos(960)} />;
}
