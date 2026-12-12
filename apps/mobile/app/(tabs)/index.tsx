import { useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';
import type { ScrollView } from 'react-native-gesture-handler';
import { useMarks } from '@postcards/app';
import { continentBox, getMapLabels, type CountryCode } from '@postcards/core';
import { Screen } from '../../src/Screen';
import { CountryList, type Filter } from '../../src/map/CountryList';
import { MapCard } from '../../src/map/MapCard';
import { ThisYear } from '../../src/map/ThisYear';
import { TravelStats } from '../../src/map/TravelStats';
import { useMarking } from '../../src/map/useMarking';
import { useMapGesture, type WorldMapHandle } from '../../src/map/WorldMap';
import { useGlobeGesture, type GlobeMapHandle } from '../../src/map/GlobeMap';
import type { MapMode } from '../../src/map/MapCard';
import { storage, stores } from '../../src/repositories';

/** "Düz" or "Küre", remembered on this phone (2026-12-11). */
const MODE_KEY = 'postcards.mapMode.v1';
function readMode(): MapMode {
  try {
    return storage.getItem(MODE_KEY) === 'globe' ? 'globe' : 'flat';
  } catch {
    return 'flat';
  }
}
function saveMode(mode: MapMode) {
  try {
    storage.setItem(MODE_KEY, mode);
  } catch {
    // Storage blocked: the choice lasts this session.
  }
}

const LABELS = new Map(getMapLabels().map((l) => [l.code, l]));

/**
 * The Harita tab (Phase 6 spec §8 step 3, the owner's Stitch design for mobile): the travel
 * summary, the map card, the searchable list by continent and "Bu yıl". Marking a country
 * "Gittim" adds its automatic trip, as on the web.
 */
export default function MapTab() {
  const marking = useMarks(stores.marks);
  const { marks, byCode, saveFailed, saveDetails } = marking;
  // No "Geri al" bar on the map (owner, 2026-12-11: too busy); tapping the status again undoes.
  const { choose } = useMarking(marking);
  const [selected, setSelected] = useState<CountryCode>();
  const [filter, setFilter] = useState<Filter>('all');
  const map = useRef<WorldMapHandle>(null);
  const gesture = useMapGesture();
  const globe = useRef<GlobeMapHandle>(null);
  const globeGesture = useGlobeGesture();
  const [mode, setMode] = useState<MapMode>(readMode);
  const changeMode = (next: MapMode) => {
    setMode(next);
    saveMode(next);
  };
  const page = useRef<ComponentRef<typeof ScrollView>>(null);

  /** From the list: select the country, show it on the map, and scroll up to the map. */
  const selectFromList = (code: CountryCode) => {
    setSelected(code);
    const label = LABELS.get(code);
    if (mode === 'globe') globe.current?.turnTo(code);
    else if (label) {
      const w = Math.max(label.width, 2);
      map.current?.focus({ x: label.x - w / 2, y: label.y - w * 0.35, width: w, height: w * 0.7 });
    }
    page.current?.scrollTo({ y: 0, animated: true });
  };

  return (
    <View style={styles.page}>
      <Screen ref={page} waitFor={[gesture.gesture, globeGesture.gesture]}>
        <TravelStats marks={marks} />
        <MapCard
          mode={mode}
          onMode={changeMode}
          globeRef={globe}
          globeGesture={globeGesture}
          byCode={byCode}
          selected={selected}
          onSelect={setSelected}
          onChoose={choose}
          saveFailed={saveFailed}
          mapRef={map}
          gesture={gesture}
          only={filter === 'all' ? undefined : filter}
        />
        <CountryList
          marks={marks}
          byCode={byCode}
          selected={selected}
          onSelect={selectFromList}
          onChoose={choose}
          filter={filter}
          onFilter={setFilter}
          onContinent={(continent) => {
            const box = continentBox(continent);
            // The map moves, but the page stays on the list (2026-12-10, the owner).
            if (box) map.current?.focus(box);
          }}
        />
        <ThisYear
          marks={marks}
          onSetYear={(code, year) => void saveDetails(code, { firstVisitYear: year })}
        />
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
