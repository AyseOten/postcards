import { TripPage } from '../../../../components/trips/TripPage';
import { pageLocale } from '../../../../lib/page-locale';

/** A personal page: never indexed. */
export const metadata = { robots: { index: false, follow: false } };

/**
 * One trip (Phase 3 spec §5.2). Trips live on the device, so the page reads it there; the id in
 * the address is a random one and says nothing about the trip.
 */
export default async function Page(props: { params: Promise<{ lang: string; id: string }> }) {
  await pageLocale(props);
  const { id } = await props.params;
  return <TripPage id={id} />;
}
