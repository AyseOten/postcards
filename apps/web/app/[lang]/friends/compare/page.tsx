import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import {
  compareQuery,
  countCountries,
  getMapLabels,
  getMapViewBox,
  parseCompareQuery,
} from '@postcards/core';
import { format, getMessages } from '@postcards/i18n';
import { CompareView } from '../../../../components/compare/CompareView';
import styles from '../../../../components/compare/Compare.module.css';
import { buildPlaces } from '../../../../components/map/places';
import { WorldMap } from '../../../../components/map/WorldMap';
import { countryPhotos } from '../../../../lib/country-photos.server';
import { pageLocale } from '../../../../lib/page-locale';

type Props = {
  params: Promise<{ lang: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** The site's own origin from the request, so previews work on any deployment. */
async function origin(): Promise<string> {
  const list = await headers();
  const host = list.get('x-forwarded-host') ?? list.get('host') ?? 'localhost:3000';
  const proto = list.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

/**
 * Link preview (SPEC.md §5.12): "Can 6 ülke gezdi. Sen kaç tane?" with an image from
 * /api/og/compare. Personal links are not for search engines.
 */
export async function generateMetadata(props: Props): Promise<Metadata> {
  const locale = await pageLocale(props);
  const messages = getMessages(locale);
  const result = parseCompareQuery(await props.searchParams);
  const robots = { index: false, follow: false };
  if (!result.ok) return { title: messages.compare.broken, robots };

  const { profile } = result;
  const name = profile.nickname || messages.compare.friend;
  const count = countCountries(profile.been);
  const title = format(messages.compare.heading, { name, count });
  const image = {
    url: `${await origin()}/api/og/compare?lang=${locale}&${compareQuery(profile)}`,
    width: 1200,
    height: 630,
    alt: format(messages.compare.ogAlt, { name, count }),
  };
  return {
    title,
    description: messages.compare.ogCta,
    robots,
    openGraph: { title, description: messages.compare.ogCta, images: [image], type: 'website' },
    twitter: { card: 'summary_large_image', title, images: [image.url] },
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
      <CompareView
        them={result.profile}
        places={buildPlaces(locale)}
        world={getMapViewBox()}
        points={Object.fromEntries(getMapLabels().map((l) => [l.code, { x: l.x, y: l.y }]))}
        photos={countryPhotos(500)}
      >
        <WorldMap locale={locale} />
      </CompareView>
    </>
  );
}
