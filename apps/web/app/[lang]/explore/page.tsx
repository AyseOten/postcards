import { ExploreView } from '../../../components/explore/ExploreView';
import { pageLocale, type LocaleParams } from '../../../lib/page-locale';

/** The Explore tab: search a country, and the user's own lists (Phase 2 spec §5.6). */
export default async function Page(props: LocaleParams) {
  await pageLocale(props);
  return <ExploreView />;
}
