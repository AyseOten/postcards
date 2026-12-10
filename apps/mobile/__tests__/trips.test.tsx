import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { localDay, newTrip } from '@postcards/core';
import { getMessages } from '@postcards/i18n';
import TripsTab from '../app/(tabs)/trips';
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
    expect(screen.getByText('Türkiye')).toBeOnTheScreen();
    expect(screen.getByText(new RegExp(`^Geçmiş · \\d{4}$`))).toBeOnTheScreen();
    expect(screen.getByText(`✓ ${m.trips.done}`)).toBeOnTheScreen();
  });

  it('filters by status, with the counts on the chips', async () => {
    await show();
    expect(screen.getByRole('button', { name: 'Tümü 3' })).toBeOnTheScreen();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Geçmiş 1' })));
    expect(screen.getByText('Lizbon & Porto')).toBeOnTheScreen();
    expect(screen.queryByText('Sakura Zamanı Japonya')).toBeNull();
    expect(screen.queryByRole('header', { name: m.trips.undated })).toBeNull();
  });

  it('adds a new trip from "Yeni seyahat"', async () => {
    await show();
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: `+ ${m.trips.new}` })),
    );
    await act(async () =>
      fireEvent.changeText(screen.getByLabelText(m.trips.name), 'Kış Viyanası'),
    );
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.trips.create })));
    expect(screen.getByText('Kış Viyanası')).toBeOnTheScreen();
    expect((await stores.trips.list()).some((t) => t.title === 'Kış Viyanası')).toBe(true);
  });
});
