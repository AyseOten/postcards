import { Alert, type AlertButton } from 'react-native';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Slot } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { localDay, newTrip, type Trip } from '@postcards/core';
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

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));

const m = getMessages('tr');
const day = (offset: number) => localDay(new Date(Date.now() + offset * 86_400_000));

function Layout() {
  return (
    <GestureHandlerRootView>
      <I18nProvider locale="tr">
        <Slot />
      </I18nProvider>
    </GestureHandlerRootView>
  );
}

async function seed(input: Partial<Trip> & { id: string; title: string }) {
  const made = newTrip(input.id, { stops: [], ...input }, new Date());
  if (!made.ok) throw new Error('bad trip');
  await stores.trips.upsert(made.trip);
}

async function open(url: string) {
  await renderRouter(
    { _layout: Layout, 'trip/[id]': TripScreen, trips: TripsTab },
    { initialUrl: url },
  );
}

/** Presses the Alert button with this text in the last Alert shown. */
function pressAlert(spy: jest.SpyInstance, text: string) {
  const buttons = (spy.mock.calls.at(-1)?.[2] ?? []) as AlertButton[];
  const button = buttons.find((b) => b.text === text);
  if (!button?.onPress) throw new Error(`no alert button ${text}`);
  return act(async () => button.onPress?.());
}

describe('the trip page on the phone (Phase 6 step 5, part 1)', () => {
  beforeEach(() => mockItems.clear());

  it('shows the header, the route, and writes a memory in this trip', async () => {
    await seed({
      id: 'jp',
      title: 'Sakura Zamanı Japonya',
      start: day(-10),
      end: day(-5),
      stops: [{ id: 's1', countryCode: 'JP', place: 'Kyoto' }],
    });
    await open('/trip/jp');
    expect(await screen.findByRole('header', { name: 'Sakura Zamanı Japonya' })).toBeOnTheScreen();
    expect(screen.getByText(`✓ ${m.trips.done}`)).toBeOnTheScreen();
    expect(screen.getByText('Kyoto')).toBeOnTheScreen();

    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: `+ ${m.memories.add}` })),
    );
    await act(async () =>
      fireEvent.changeText(screen.getByLabelText(m.memories.text), 'Fushimi Inari'),
    );
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.memories.save })));
    const saved = await stores.postcards.list();
    expect(saved).toEqual([expect.objectContaining({ text: 'Fushimi Inari', tripId: 'jp' })]);
    expect(screen.getByText('Fushimi Inari')).toBeOnTheScreen();
  });

  it('opens with the dates form from ?edit=dates', async () => {
    await seed({ id: 'it', title: 'İtalya', stops: [{ id: 's', countryCode: 'IT' }] });
    await open('/trip/it?edit=dates');
    expect(await screen.findByText(m.trips.start)).toBeOnTheScreen();
    expect(screen.getByText(m.trips.end)).toBeOnTheScreen();
  });

  it('asks before deleting a trip with memories, and undo brings both back', async () => {
    await seed({
      id: 'pt',
      title: 'Lizbon',
      start: day(-30),
      stops: [{ id: 's', countryCode: 'PT' }],
    });
    const at = new Date().toISOString();
    await stores.postcards.upsert({
      id: 'p1',
      countryCode: 'PT',
      text: 'Tramvay 28',
      tripId: 'pt',
      createdAt: at,
      updatedAt: at,
    });
    const alert = jest.spyOn(Alert, 'alert');
    await open('/trip/pt');
    await screen.findByRole('header', { name: 'Lizbon' });
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: /Lizbon için seçenekler/ })),
    );
    await pressAlert(alert, m.trips.deleteTrip);
    expect(alert.mock.calls.at(-1)?.[0]).toBe(m.trips.deleteWithMemoriesTitle);
    await pressAlert(alert, m.trips.deleteWithMemories);
    // The repositories keep earlier tests' records: look at this trip and memory only.
    const has = async () => ({
      trip: (await stores.trips.list()).some((t) => t.id === 'pt'),
      memory: (await stores.postcards.list()).some((p) => p.id === 'p1'),
    });
    expect(await has()).toEqual({ trip: false, memory: false });
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.map.undo })));
    expect(await has()).toEqual({ trip: true, memory: true });
    alert.mockRestore();
  });

  it('turns a suggested country into a trip with dates', async () => {
    await stores.marks.upsert({
      countryCode: 'DE',
      status: 'visited',
      createdAt: new Date().toISOString(),
    });
    const alert = jest.spyOn(Alert, 'alert');
    await open('/trips');
    await act(async () => fireEvent.press(await screen.findByRole('button', { name: 'Almanya' })));
    await pressAlert(alert, m.trips.suggestionDates);
    const made = (await stores.trips.list()).find((t) => t.title === 'Almanya');
    expect(made?.stops).toEqual([expect.objectContaining({ countryCode: 'DE' })]);
    expect(screen).toHavePathname(`/trip/${made?.id}`);
    alert.mockRestore();
  });

  it('starts the checklist from the suggested list and ticks an item', async () => {
    await seed({
      id: 'up',
      title: 'Kış Viyanası',
      start: day(20),
      end: day(24),
      stops: [{ id: 's', countryCode: 'AT' }],
    });
    await open('/trip/up');
    await act(async () =>
      fireEvent.press(await screen.findByRole('button', { name: new RegExp(`^${m.prep.title}`) })),
    );
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: m.prep.addSuggested })),
    );
    const passport = screen.getByRole('checkbox', { name: m.prep.suggested.passport });
    await act(async () => fireEvent.press(passport));
    const trip = (await stores.trips.list()).find((t) => t.id === 'up');
    expect(trip?.checklist).toHaveLength(10);
    expect(trip?.checklist?.find((i) => i.text === m.prep.suggested.passport)?.done).toBe(true);
    expect(screen.getByRole('button', { name: new RegExp(`1/10 hazır`) })).toBeOnTheScreen();
  });

  it('adds a reservation and copies its confirmation code', async () => {
    const Clipboard = jest.requireMock('expo-clipboard') as { setStringAsync: jest.Mock };
    await seed({
      id: 'rs',
      title: 'Tokyo',
      start: day(10),
      end: day(14),
      stops: [{ id: 's', countryCode: 'JP' }],
    });
    await open('/trip/rs');
    await act(async () =>
      fireEvent.press(
        await screen.findByRole('button', { name: new RegExp(`^${m.reservations.title}`) }),
      ),
    );
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: m.reservations.addButton })),
    );
    await act(async () =>
      fireEvent.changeText(screen.getByLabelText(m.reservations.name), 'Park Hotel Tokyo'),
    );
    await act(async () =>
      fireEvent.changeText(screen.getByLabelText(m.reservations.confirmation), 'JP-849201'),
    );
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.trips.save })));
    const trip = (await stores.trips.list()).find((t) => t.id === 'rs');
    expect(trip?.reservations).toEqual([
      expect.objectContaining({
        kind: 'hotel',
        name: 'Park Hotel Tokyo',
        confirmation: 'JP-849201',
      }),
    ]);
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: 'Onay kodunu kopyala: JP-849201' })),
    );
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith('JP-849201');
    expect(screen.getByText(m.reservations.copied)).toBeOnTheScreen();
  });
});
