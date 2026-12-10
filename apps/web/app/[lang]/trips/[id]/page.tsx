import { listMarkable } from '@postcards/core';
import { getCountryFacts } from '@postcards/core/facts';
import { TripPage } from '../../../../components/trips/TripPage';
import { pageLocale } from '../../../../lib/page-locale';
import { stopPhotos } from '../../../../lib/country-photos.server';

/** A personal page: never indexed. */
export const metadata = { robots: { index: false, follow: false } };

/**
 * One trip (Phase 3 spec §5.2). Trips live on the device, so the page reads it there; the id in
 * the address is a random one and says nothing about the trip.
 */
export default async function Page(props: { params: Promise<{ lang: string; id: string }> }) {
  await pageLocale(props);
  const { id } = await props.params;
  // Each country's currencies, so spending starts in the right one (a few kB).
  const currencies: Record<string, string[]> = {};
  for (const country of listMarkable()) {
    const list = getCountryFacts(country.code).currencies;
    if (list?.length) currencies[country.code] = list;
  }
  return <TripPage id={id} currencies={currencies} photos={stopPhotos()} />;
}
