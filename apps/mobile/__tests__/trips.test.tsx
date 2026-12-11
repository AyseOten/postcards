import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Slot } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { localDay, newTrip } from '@postcards/core';
import { getMessages } from '@postcards/i18n';
import TripsTab from '../app/(tabs)/trips';
import TripScreen from '../app/trip/[id]';
import { I18nProvider } from '../src/i18n';
import { stores } from '../src/repositories';

const mockItems = new Map<string, string>();
jest.mock('expo-sqlite/kv-store', () => ({
  Storage: {
    getItemSync: (key: string) => mockItems.get(key) ?? null,
    setItemSync: (key: string, value: string) => void mockItems.set(key, value),
  },
}));

const m = getMessages('tr');
const day = (offset: number) => localDay(new Date(Date.now() + offset * 86_400_000));

async function seed() {
  const trips = [
    {
      id: 'up',
      title: 'Sakura Zamanı Japonya',
      start: day(1),
      end: day(3),
      stops: [{ id: 's1', countryCode: 'JP' }],
    },
    // A trip the user wrote a place in: kept by the one-time cleanup of old automatic trips.
    { id: 'none', title: 'Türkiye', stops: [{ id: 's2', countryCode: 'TR', place: 'İstanbul' }] },
    {
      id: 'old',
      title: 'Lizbon & Porto',
      start: day(-90),
      end: day(-83),
      stops: [{ id: 's3', countryCode: 'PT' }],
    },
  ];
  for (const input of trips) {
    const result = newTrip(input.id, input, new Date());
    if (!result.ok) throw new Error(`bad trip ${input.id}`);
    await stores.trips.upsert(result.trip);
  }
}

async function show() {
  await render(
    <GestureHandlerRootView>
      <I18nProvider locale="tr">
        <TripsTab />
      </I18nProvider>
    </GestureHandlerRootView>,
  );
  await screen.findByText('Sakura Zamanı Japonya');
}

describe('Seyahatler tab on the phone (the 2026-12-10 Stitch design)', () => {
  beforeAll(seed);

  it('shows upcoming with a countdown, undated, and past trips by year', async () => {
    await show();
    expect(screen.getByRole('header', { name: m.trips.upcoming })).toBeOnTheScreen();
    expect(screen.getByText(m.trips.tomorrow)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: m.trips.undated })).toBeOnTheScreen();
    // "Tarihsiz" sits at the bottom, closed at first; a tap opens it (owner, 2026-12-11).
    expect(screen.queryByText('Türkiye')).toBeNull();
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${m.trips.undated}, `) })),
    );
    expect(screen.getByText('Türkiye')).toBeOnTheScreen();
    // No summary lines in the list any more (2026-12-11: too busy).
    expect(screen.queryByText('1 seyahat · 1 ülke · 8 gün yolda')).toBeNull();
    const year = String(new Date(`${day(-90)}T00:00:00`).getFullYear());
    // The year in the section title, as in the 2026-12-11 design ("Geçmiş · 2026").
    expect(
      screen.getByRole('header', { name: `${m.trips.filterPast} · ${year}` }),
    ).toBeOnTheScreen();
    // The year's recap left the list (2026-12-11).
    expect(screen.queryByLabelText(`${year} özeti`)).toBeNull();
    expect(screen.getByText(m.trips.done)).toBeOnTheScreen();
  });

  it('filters by status, with the counts on the chips', async () => {
    await show();
    expect(screen.getByRole('button', { name: 'Tümü 3' })).toBeOnTheScreen();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Geçmiş 1' })));
    expect(screen.getByText('Lizbon & Porto')).toBeOnTheScreen();
    expect(screen.queryByText('Sakura Zamanı Japonya')).toBeNull();
    expect(screen.queryByRole('header', { name: m.trips.undated })).toBeNull();
  });

  it('adds a new trip with its first stop and dates, and opens it, as on the web', async () => {
    await renderRouter(
      {
        _layout: () => (
          <GestureHandlerRootView>
            <I18nProvider locale="tr">
              <Slot />
            </I18nProvider>
          </GestureHandlerRootView>
        ),
        index: TripsTab,
        'trip/[id]': TripScreen,
      },
      { initialUrl: '/' },
    );
    await screen.findByText('Sakura Zamanı Japonya');
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.trips.new })));
    await act(async () =>
      fireEvent.changeText(screen.getByLabelText(m.trips.name), 'Kış Viyanası'),
    );
    await act(async () =>
      fireEvent.changeText(screen.getByLabelText(m.trips.firstStop), 'Avustur'),
    );
    await act(async () => fireEvent.press(screen.getByRole('button', { name: /^Avusturya/ })));
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${m.trips.start}: `) })),
    );
    const days = screen.getAllByRole('button', { name: /^\d{1,2} \S+ \d{4}$/ });
    await act(async () => fireEvent.press(days.at(-3) as never));
    await act(async () => fireEvent.press(days.at(-1) as never));
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.trips.create })));

    const saved = (await stores.trips.list()).find((t) => t.title === 'Kış Viyanası');
    expect(saved?.stops.map((s) => s.countryCode)).toEqual(['AT']);
    expect(saved?.start && saved.end && saved.start < saved.end).toBe(true);
    // The new trip opened.
    expect(await screen.findByRole('header', { name: 'Kış Viyanası' })).toBeOnTheScreen();
  });
});
