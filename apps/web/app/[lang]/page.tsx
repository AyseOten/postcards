import { getMapViewBox } from '@postcards/core';
import { getMessages } from '@postcards/i18n';
import { AccountInvite } from '../../components/AccountInvite';
import { MapView } from '../../components/map/MapView';
import { buildPlaces } from '../../components/map/places';
import { WorldMap } from '../../components/map/WorldMap';
import { pageLocale, type LocaleParams } from '../../lib/page-locale';

/** The Map tab; the app opens here (SPEC.md §2, §5.1). */
export default async function Home(props: LocaleParams) {
  const locale = await pageLocale(props);
  return (
    <>
      <h1 className="visually-hidden">{getMessages(locale).nav.map}</h1>
      <MapView places={buildPlaces(locale)} world={getMapViewBox()}>
        <WorldMap locale={locale} />
      </MapView>
      <AccountInvite />
    </>
  );
}
