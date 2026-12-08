import { AccountInvite } from '../../../components/AccountInvite';
import { TripsView } from '../../../components/trips/TripsView';
import { pageLocale, type LocaleParams } from '../../../lib/page-locale';

/** The Seyahatler tab (Phase 3 spec §5.1). */
export default async function Page(props: LocaleParams) {
  await pageLocale(props);
  return (
    <>
      <AccountInvite />
      <TripsView />
    </>
  );
}
