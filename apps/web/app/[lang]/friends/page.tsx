import { getMessages } from '@postcards/i18n';
import { CompareCreate } from '../../../components/compare/CompareCreate';
import { countryPhotos } from '../../../lib/country-photos.server';
import { pageLocale, type LocaleParams } from '../../../lib/page-locale';

/** The Friends tab: compare maps by link, no account needed (SPEC.md §5.12, §5.13). */
export default async function Page(props: LocaleParams) {
  const messages = getMessages(await pageLocale(props));
  return (
    <>
      <h1 className="visually-hidden">{messages.nav.friends}</h1>
      <CompareCreate photos={countryPhotos(500)} />
    </>
  );
}
