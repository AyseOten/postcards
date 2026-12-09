import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BRAND, getMarkable, getPlaceName, getStampShape, listMarkable } from '@postcards/core';
import { format, getMessages } from '@postcards/i18n';
import { StampDetail } from '../../../../components/passport/StampDetail';
import { pageLocale } from '../../../../lib/page-locale';

type Props = { params: Promise<{ lang: string; code: string }> };

/** The country for a URL segment like "pt", or the 404 page. Lower case is the canonical form. */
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
    title: `${format(getMessages(locale).stampDetail.title, { country: name })} · ${BRAND.name}`,
  };
}

/** A stamp on its own page, e.g. /tr/passport/pt (Stitch design, 2026-12-09). */
export default async function Page(props: Props) {
  await pageLocale(props);
  const code = await countryCode(props);
  return (
    <StampDetail
      code={code}
      outlines={listMarkable()
        .filter((c) => getStampShape(c.code))
        .map((c) => c.code)}
    />
  );
}
