import { createRef } from 'react';
import { render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { getMessages } from '@postcards/i18n';
import { I18nProvider } from '../src/i18n';
import { MapCard } from '../src/map/MapCard';
import { useMapGesture, type WorldMapHandle } from '../src/map/WorldMap';
import { useGlobeGesture, type GlobeMapHandle } from '../src/map/GlobeMap';

jest.mock('expo-sqlite/kv-store', () => ({
  // Nothing stored: the first-visit tip has not been seen either.
  Storage: { getItemSync: () => null, setItemSync: () => undefined },
}));

const m = getMessages('tr');

function Card() {
  const gesture = useMapGesture();
  const globeGesture = useGlobeGesture();
  return (
    <MapCard
      byCode={new Map()}
      selected={undefined}
      onSelect={() => undefined}
      onChoose={() => undefined}
      saveFailed={false}
      mapRef={createRef<WorldMapHandle>()}
      gesture={gesture}
      mode="flat"
      onMode={() => undefined}
      globeRef={createRef<GlobeMapHandle>()}
      globeGesture={globeGesture}
    />
  );
}

describe('the map before the first mark (SPEC.md §5.16, as on the web)', () => {
  it('shows "İlk ülkeni ekle" on the map instead of the tip', async () => {
    await render(
      <GestureHandlerRootView>
        <I18nProvider locale="tr">
          <Card />
        </I18nProvider>
      </GestureHandlerRootView>,
    );
    expect(screen.getByText(`${m.map.emptyTitle} · ${m.map.emptyTouch}`)).toBeOnTheScreen();
    expect(screen.queryByText(m.map.hintTouch)).toBeNull();
  });
});
