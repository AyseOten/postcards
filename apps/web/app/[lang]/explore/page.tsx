import { getMessages } from '@postcards/i18n';
import { ComingSoon } from '../../../components/shell/ComingSoon';
import { pageLocale, type LocaleParams } from '../../../lib/page-locale';

export default async function Page(props: LocaleParams) {
  const messages = getMessages(await pageLocale(props));
  return <ComingSoon tab="explore" messages={messages} />;
}
