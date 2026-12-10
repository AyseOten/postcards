import { useRef, useState, type ComponentRef } from 'react';
import type { ScrollView } from 'react-native-gesture-handler';
import { useMarks } from '@postcards/app';
import { continentBox, getMapLabels, type CountryCode } from '@postcards/core';
import { Screen } from '../../src/Screen';
import { useI18n } from '../../src/i18n';
import { CountryList } from '../../src/map/CountryList';
import { MapCard } from '../../src/map/MapCard';
import { ThisYear } from '../../src/map/ThisYear';
import { TravelStats } from '../../src/map/TravelStats';
import { useMarking } from '../../src/map/useMarking';
import { useMapGesture, type WorldMapHandle } from '../../src/map/WorldMap';
import { stores } from '../../src/repositories';

const LABELS = new Map(getMapLabels().map((l) => [l.code, l]));

/**
 * The Harita tab (Phase 6 spec §8 step 3, the owner's Stitch design for mobile): the travel
 * summary, the map card, the searchable list by continent and "Bu yıl". Marking a country
 * "Gittim" adds its automatic trip, as on the web.
 */
export default function MapTab() {
  const { locale } = useI18n();
  const marking = useMarks(stores.marks, stores.trips, locale);
  const { marks, byCode, saveFailed, saveDetails } = marking;
  const { undo, choose, undoLast, clear } = useMarking(marking);
  const [selected, setSelected] = useState<CountryCode>();
  const map = useRef<WorldMapHandle>(null);
  const gesture = useMapGesture();
  const page = useRef<ComponentRef<typeof ScrollView>>(null);

  /** From the list: select the country, show it on the map, and scroll up to the map. */
  const selectFromList = (code: CountryCode) => {
    setSelected(code);
    const label = LABELS.get(code);
    if (label) {
      const w = Math.max(label.width, 2);
      map.current?.focus({ x: label.x - w / 2, y: label.y - w * 0.35, width: w, height: w * 0.7 });
    }
    page.current?.scrollTo({ y: 0, animated: true });
  };

  return (
    <Screen ref={page} waitFor={gesture.gesture}>
      <TravelStats marks={marks} />
      <MapCard
        byCode={byCode}
        selected={selected}
        onSelect={setSelected}
        onChoose={choose}
        undo={undo}
        onUndo={undoLast}
        onUndoDone={clear}
        saveFailed={saveFailed}
        mapRef={map}
        gesture={gesture}
      />
      <CountryList
        marks={marks}
        byCode={byCode}
        selected={selected}
        onSelect={selectFromList}
        onChoose={choose}
        onContinent={(continent) => {
          const box = continentBox(continent);
          if (box) map.current?.focus(box);
          page.current?.scrollTo({ y: 0, animated: true });
        }}
      />
      <ThisYear
        marks={marks}
        onSetYear={(code, year) => void saveDetails(code, { firstVisitYear: year })}
      />
    </Screen>
  );
}
