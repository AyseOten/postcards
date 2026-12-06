import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BRAND, getMarkable, getPlaceName } from '@postcards/core';
import { getCountryFacts } from '@postcards/core/facts';
import { format, getMessages } from '@postcards/i18n';
import { CountryPage } from '../../../../components/explore/CountryPage';
import { pageLocale } from '../../../../lib/page-locale';

type Props = { params: Promise<{ lang: string; code: string }> };

/** The country for a URL segment like "jp", or the 404 page. Lower case is the canonical form. */
async function countryCode({ params }: Props): Promise<string> {
  const { code } = await params;
  const upper = code.toUpperCase();
  if (code !== code.toLowerCase() || !getMarkable(upper)) notFound();
  return upper;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const locale = await pageLocale(props);
  const code = await countryCode(props);
  const name = getPlaceName(code)?.[locale] ?? code;
  return {
    title: `${format(getMessages(locale).countryPage.title, { country: name })} · ${BRAND.name}`,
  };
}

/** A country's page in Explore, e.g. /tr/explore/jp (Phase 2 spec §5.1). */
export default async function Page(props: Props) {
  const locale = await pageLocale(props);
  const code = await countryCode(props);
  const name = getPlaceName(code)?.[locale] ?? code;
  // Read on the server: only this country's facts reach the browser (ADR 0022).
  return <CountryPage code={code} name={name} facts={getCountryFacts(code)} />;
}
