import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { getPlaceName, listShareQuery, parseListShare } from '@postcards/core';
import { format, getMessages } from '@postcards/i18n';
import { SharedListView } from '../../../components/explore/SharedListView';
import shared from '../../../components/explore/SharedListView.module.css';
import lists from '../../../components/explore/ListsPanel.module.css';
import { pageLocale } from '../../../lib/page-locale';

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
 * Link preview for a shared list (Phase 2 spec §5.4): "Japonya · Alınacaklar" with the first
 * items. Built only from what the link itself carries. Personal links are not for search engines.
 */
export async function generateMetadata(props: Props): Promise<Metadata> {
  const locale = await pageLocale(props);
  const messages = getMessages(locale);
  const robots = { index: false, follow: false };
  const result = parseListShare(await props.searchParams);
  if (!result.ok) return { title: messages.shared_list.broken, robots };
  const { list } = result;
  const country = getPlaceName(list.countryCode)?.[locale] ?? list.countryCode;
  const name = list.kind === 'route' ? (list.title ?? '') : messages.lists.kinds[list.kind];
  const title = `${country} · ${name}`;
  const description = list.items
    .slice(0, 5)
    .map((item) => item.name)
    .join(' · ');
  const image = {
    url: `${await origin()}/api/og/list?lang=${locale}&${listShareQuery(list)}`,
    width: 1200,
    height: 630,
    alt: format(messages.shared_list.previewAlt, { country, list: name }),
  };
  return {
    title,
    description,
    robots,
    openGraph: { title, description, images: [image], type: 'website' },
    twitter: { card: 'summary_large_image', title, images: [image.url] },
  };
}

/** A list or route opened from a link (Phase 2 spec §5.4). A broken link gets a friendly page. */
export default async function Page(props: Props) {
  const locale = await pageLocale(props);
  const messages = getMessages(locale);
  const result = parseListShare(await props.searchParams);
  if (!result.ok) {
    return (
      <section className={`${shared.card} ${shared.broken}`} aria-labelledby="list-broken">
        <h1 id="list-broken" className={shared.title}>
          {messages.shared_list.broken}
        </h1>
        <p className={shared.meta}>{messages.shared_list.brokenText}</p>
        <Link href={`/${locale}/explore`} className={lists.addButton}>
          {messages.shared_list.toExplore}
        </Link>
      </section>
    );
  }
  return <SharedListView shared={result.list} />;
}
