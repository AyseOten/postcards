import { getStampShape, listMarkable } from '@postcards/core';
import { getMessages } from '@postcards/i18n';
import { PassportView } from '../../../components/passport/PassportView';
import { pageLocale, type LocaleParams } from '../../../lib/page-locale';

/** The Pasaport tab: cover, numbers, stamps and collections (SPEC.md §5.5). The account and the
    settings have their own page since 2026-12-09 (Stitch design), behind the header's gear. */
export default async function Page(props: LocaleParams) {
  const messages = getMessages(await pageLocale(props));
  return (
    <>
      <h1 className="visually-hidden">{messages.nav.passport}</h1>
      <PassportView
        outlines={listMarkable()
          .filter((c) => getStampShape(c.code))
          .map((c) => c.code)}
      />
    </>
  );
}
