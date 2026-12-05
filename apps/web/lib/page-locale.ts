import { notFound } from 'next/navigation';
import { isLocale, type Locale } from '@postcards/i18n';

export type LocaleParams = { params: Promise<{ lang: string }> };

/** The page's locale, or the 404 page for an unknown one. */
export async function pageLocale({ params }: LocaleParams): Promise<Locale> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}
