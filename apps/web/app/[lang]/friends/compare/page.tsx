import type { Metadata } from 'next';
import Link from 'next/link';
import { getMapViewBox, parseCompareQuery } from '@postcards/core';
import { format, getMessages } from '@postcards/i18n';
import { CompareView } from '../../../../components/compare/CompareView';
import styles from '../../../../components/compare/Compare.module.css';
import { buildPlaces } from '../../../../components/map/places';
import { WorldMap } from '../../../../components/map/WorldMap';
import { pageLocale } from '../../../../lib/page-locale';

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Personal links are not for search engines. The preview image comes in a later step. */
export async function generateMetadata(props: Props): Promise<Metadata> {
  const messages = getMessages(await pageLocale(props));
  const result = parseCompareQuery(await props.searchParams);
  const name = (result.ok && result.profile.nickname) || messages.compare.friend;
  return {
    title: format(messages.compare.headingMarked, { name }),
    robots: { index: false, follow: false },
  };
}

/** A compare link, opened (SPEC.md §5.12). A broken link gets a friendly message. */
export default async function Page(props: Props) {
  const locale = await pageLocale(props);
  const messages = getMessages(locale);
  const result = parseCompareQuery(await props.searchParams);

  if (!result.ok) {
    return (
      <section className={`${styles.card} ${styles.broken}`} aria-labelledby="compare-broken">
        <h1 id="compare-broken" className={styles.title}>
          {messages.compare.broken}
        </h1>
        <p className={styles.text}>{messages.compare.brokenText}</p>
        <Link href={`/${locale}`} className={styles.primary}>
          {messages.compare.ownMap}
        </Link>
      </section>
    );
  }

  return (
    <>
      <h1 className="visually-hidden">{messages.compare.title}</h1>
      <CompareView them={result.profile} places={buildPlaces(locale)} world={getMapViewBox()}>
        <WorldMap locale={locale} />
      </CompareView>
    </>
  );
}
