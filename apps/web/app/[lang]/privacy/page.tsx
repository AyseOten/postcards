import type { Metadata } from 'next';
import { getMessages } from '@postcards/i18n';
import { LegalPage } from '../../../components/LegalPage';
import { pageLocale, type LocaleParams } from '../../../lib/page-locale';

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  const messages = getMessages(await pageLocale(props));
  return { title: messages.legal.privacyTitle };
}

export default async function Page(props: LocaleParams) {
  const locale = await pageLocale(props);
  return <LegalPage messages={getMessages(locale)} locale={locale} kind="privacy" />;
}
