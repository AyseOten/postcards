import { useMarks } from '@postcards/app';
import { Screen } from '../../src/Screen';
import { useI18n } from '../../src/i18n';
import { MapCard } from '../../src/map/MapCard';
import { TravelStats } from '../../src/map/TravelStats';
import { stores } from '../../src/repositories';

/**
 * The Harita tab (Phase 6 spec §8 step 3, the owner's Stitch design for mobile): the travel
 * summary, then the map card. Marking a country "Gittim" adds its automatic trip, as on the web.
 */
export default function MapTab() {
  const { locale } = useI18n();
  const { marks, byCode, setStatus, remove, restore, saveFailed } = useMarks(
    stores.marks,
    stores.trips,
    locale,
  );
  return (
    <Screen>
      <TravelStats marks={marks} />
      <MapCard
        byCode={byCode}
        setStatus={setStatus}
        remove={remove}
        restore={restore}
        saveFailed={saveFailed}
      />
    </Screen>
  );
}
