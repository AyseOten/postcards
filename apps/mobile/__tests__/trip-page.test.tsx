import { ActionSheetIOS, Alert, Share, type AlertButton } from 'react-native';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Slot } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { localDay, newTrip, type Trip } from '@postcards/core';
import { format, getMessages } from '@postcards/i18n';
import TripsTab from '../app/(tabs)/trips';
import TripScreen from '../app/trip/[id]';
import TripSectionScreen from '../app/trip/section/[id]';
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
    {
      _layout: Layout,
      'trip/[id]': TripScreen,
      'trip/section/[id]': TripSectionScreen,
      trips: TripsTab,
    },
    { initialUrl: url },
  );
}

/** The first of several matches (a search lists more than one airport). */
function first<T>(items: T[]): T {
  const [item] = items;
  if (item === undefined) throw new Error('no match');
  return item;
}

/** The "⋯" menus: on iOS the system's action sheet (2026-12-10). */
// (No native module in tests: the sheet is only recorded, and pressed by `pressAlert`.)
const sheet = jest
  .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
  .mockImplementation(() => undefined);

/**
 * Presses the item with this text in whichever was shown last: an action sheet (menus) or an
 * Alert (confirmations).
 */
function pressAlert(spy: jest.SpyInstance, text: string) {
  const lastSheet = sheet.mock.invocationCallOrder.at(-1) ?? -1;
  const lastAlert = spy.mock.invocationCallOrder.at(-1) ?? -1;
  if (lastSheet > lastAlert) {
    const [options, done] = sheet.mock.calls.at(-1) as [{ options: string[] }, (i: number) => void];
    const index = options.options.indexOf(text);
    if (index < 0) throw new Error(`no menu item ${text}`);
    return act(async () => done(index));
  }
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
    expect(screen.getByText(m.trips.done)).toBeOnTheScreen();
    // The 2026-12-11 layout: summaries, and "Yolculuk" with the stop; memories on their page.
    expect(screen.getByRole('button', { name: /^Kyoto/ })).toBeOnTheScreen();
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${m.trips.memories}`) })),
    );
    expect(screen).toHavePathname('/trip/section/jp');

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
    // One calendar: the first tap is the start, the second the end, the days between are marked.
    // The boxes open the calendar; it says what the next tap picks and closes at the end.
    await act(async () =>
      fireEvent.press(
        await screen.findByRole('button', { name: new RegExp(`^${m.trips.start}: `) }),
      ),
    );
    expect(screen.getByText(m.trips.pickStart)).toBeOnTheScreen();
    const days = () => screen.queryAllByRole('button', { name: /^\d{1,2} \S+ \d{4}$/ });
    await act(async () => fireEvent.press(days().at(10) as never));
    expect(screen.getByText(m.trips.pickEnd)).toBeOnTheScreen();
    await act(async () => fireEvent.press(days().at(13) as never));
    expect(days()).toHaveLength(0);
    // The day is shown with its weekday ("14 Ara 2026 Pzt").
    expect(
      screen.getByRole('button', { name: new RegExp(`^${m.trips.end}: 14 .+ \\p{L}+$`, 'u') }),
    ).toBeOnTheScreen();
    // Saving wrote the range without crashing (2026-12-10: the phone lacks formatRange).
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.trips.save })));
    expect(await screen.findByText(/11\D{0,8}[–-]\s?14/)).toBeOnTheScreen();
  });

  it('deletes an undated memory from its ⋯ menu (2026-12-11)', async () => {
    await seed({ id: 'nd', title: 'Tarihsiz Fas', stops: [{ id: 's', countryCode: 'MA' }] });
    const at = new Date().toISOString();
    await stores.postcards.upsert({
      id: 'nd-m',
      countryCode: 'MA',
      text: 'Çarşıda kaybolduk',
      tripId: 'nd',
      createdAt: at,
      updatedAt: at,
    });
    const alert = jest.spyOn(Alert, 'alert');
    await open('/trip/nd');
    await screen.findByText('Çarşıda kaybolduk');
    await act(async () =>
      fireEvent.press(
        screen.getByRole('button', {
          name: format(m.memories.actions, { memory: m.memories.undated }),
        }),
      ),
    );
    await pressAlert(alert, m.memories.remove);
    expect((await stores.postcards.list()).some((p) => p.id === 'nd-m')).toBe(false);
    expect(screen.queryByText('Çarşıda kaybolduk')).toBeNull();
    alert.mockRestore();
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
    // The marked country is a "Tarihsiz" card with "Tarih ekle" (2026-12-11 design).
    await act(async () =>
      fireEvent.press(
        await screen.findByRole('button', { name: `Almanya: ${m.trips.suggestionDates}` }),
      ),
    );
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

  it('adds a stop and a flight to the route, and spending', async () => {
    await seed({ id: 'rt', title: 'Akdeniz', start: day(-20), end: day(-10), stops: [] });
    await open('/trip/rt');
    await screen.findByRole('header', { name: 'Akdeniz' });

    // A trip with no stops: the cover says so, and its "+ Durak ekle" opens the stop form.
    expect(screen.getByText(m.trips.noStopsTitle)).toBeOnTheScreen();
    await act(async () =>
      fireEvent.press(first(screen.getAllByRole('button', { name: `+ ${m.trips.addStop}` }))),
    );
    await act(async () => fireEvent.changeText(screen.getByLabelText(m.trips.country), 'İtal'));
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'İtalya' })));
    await act(async () => fireEvent.changeText(screen.getByLabelText(m.trips.place), 'Roma'));
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.trips.save })));

    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: `+ ${m.trips.addFlight}` })),
    );
    await act(async () => fireEvent.changeText(screen.getByLabelText(m.trips.from), 'IST'));
    await act(async () =>
      fireEvent.press(first(screen.getAllByRole('button', { name: /^IST · / }))),
    );
    await act(async () => fireEvent.changeText(screen.getByLabelText(m.trips.to), 'FCO'));
    await act(async () =>
      fireEvent.press(first(screen.getAllByRole('button', { name: /^FCO · / }))),
    );
    await act(async () =>
      fireEvent.changeText(screen.getByLabelText(m.trips.flightNumber), 'tk 1861'),
    );
    // As on the web: terminal and gate.
    await act(async () => fireEvent.changeText(screen.getByLabelText(m.flight.terminal), '1'));
    await act(async () => fireEvent.changeText(screen.getByLabelText(m.flight.gate), 'B12'));
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.trips.save })));
    expect(screen.getByText(/Terminal 1 · Kapı B12/)).toBeOnTheScreen();

    let trip = (await stores.trips.list()).find((t) => t.id === 'rt');
    expect(trip?.stops).toEqual([expect.objectContaining({ countryCode: 'IT', place: 'Roma' })]);
    expect(trip?.flights).toEqual([
      expect.objectContaining({ from: 'IST', to: 'FCO', flightNumber: 'TK1861' }),
    ]);
    expect(screen.getByText('Roma')).toBeOnTheScreen();

    // A past trip's unmarked country: marking says so, and undo takes back only that.
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: m.trips.markAction })),
    );
    expect(screen.getByText('1 ülke haritaya eklendi')).toBeOnTheScreen();
    expect((await stores.marks.list()).some((x) => x.countryCode === 'IT')).toBe(true);
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.map.undo })));
    expect((await stores.marks.list()).some((x) => x.countryCode === 'IT')).toBe(false);

    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${m.trips.spending}`) })),
    );
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: `+ ${m.trips.addExpense}` })),
    );
    await act(async () => fireEvent.changeText(screen.getByLabelText(m.trips.amount), '45,50'));
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.trips.save })));
    trip = (await stores.trips.list()).find((t) => t.id === 'rt');
    expect(trip?.expenses).toEqual([
      expect.objectContaining({ amount: 45.5, currency: 'EUR', category: 'food' }),
    ]);
  });

  it('draws the route on a small map, and adds the trip and its flight to the calendar', async () => {
    const calendar = jest.requireMock('expo-calendar/legacy') as {
      createEventInCalendarAsync: jest.Mock;
    };
    calendar.createEventInCalendarAsync.mockClear();
    const alert = jest.spyOn(Alert, 'alert');
    await seed({
      id: 'cal',
      title: 'Tokyo baharı',
      start: '2027-04-01',
      end: '2027-04-08',
      stops: [{ id: 's', countryCode: 'JP' }],
      flights: [{ id: 'f', from: 'IST', to: 'NRT', date: '2027-04-01', flightNumber: 'TK52' }],
    });
    await open('/trip/cal');
    // As on the web: the map is named after the route, and shows the first flight's distance.
    expect(
      await screen.findByLabelText(m.trips.routeMap.replace('{route}', 'Japonya')),
    ).toBeOnTheScreen();
    expect(screen.getByText(/^IST → NRT · [\d.,]+ km$/)).toBeOnTheScreen();

    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: 'Tokyo baharı için seçenekler' })),
    );
    await pressAlert(alert, m.trips.calendar);
    expect(calendar.createEventInCalendarAsync.mock.calls.map(([e]) => e.title)).toEqual([
      'Tokyo baharı',
      'IST → NRT · TK52',
    ]);
    expect(calendar.createEventInCalendarAsync.mock.calls[0][0]).toEqual(
      expect.objectContaining({ allDay: true, notes: 'Japonya' }),
    );
    alert.mockRestore();
  });

  it('opens with the route map as a cover, and shows it on the whole screen from "Harita"', async () => {
    await seed({
      id: 'cv',
      title: 'Avrupa 2026',
      start: day(20),
      end: day(40),
      stops: [
        { id: 'l', countryCode: 'PT', place: 'Lizbon' },
        { id: 'p', countryCode: 'ES', place: 'Madrid' },
      ],
      flights: [{ id: 'f', from: 'IST', to: 'LIS', date: day(20) }],
    });
    await open('/trip/cv');
    await screen.findByRole('header', { name: 'Avrupa 2026' });
    // The cover: the route map, with back and ⋯ on it.
    expect(
      screen.getByLabelText(m.trips.routeMap.replace('{route}', 'Portekiz → İspanya')),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: m.trips.backToTrips })).toBeOnTheScreen();
    // The first stop's card: how the traveller came, and the photo's credit as its licence asks.
    expect(screen.getByRole('header', { name: '1 · Lizbon' })).toBeOnTheScreen();
    expect(screen.getByText('✈ IST → LIS')).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: /^Foto: / })).toBeOnTheScreen();

    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.trips.mapView })));
    const list = screen.getAllByRole('button', { name: m.trips.listView });
    await act(async () => fireEvent.press(list.at(-1) as never));
    expect(screen.getByRole('header', { name: 'Avrupa 2026' })).toBeOnTheScreen();
  });

  it('shows the trip countries\' lists under "Yerler & alınacaklar", as on the web', async () => {
    const at = new Date().toISOString();
    await stores.lists.upsert({
      id: 'pt-see',
      countryCode: 'PT',
      kind: 'see',
      items: [{ id: 'i', name: 'Belém', done: false }],
      createdAt: at,
      updatedAt: at,
    });
    await seed({
      id: 'pl',
      title: 'Lizbon',
      stops: [{ id: 's', countryCode: 'PT', place: 'Lizbon' }],
    });
    await open('/trip/pl');
    const card = await screen.findByRole('button', { name: new RegExp(`^${m.trips.placesTitle}`) });
    await act(async () => fireEvent.press(card));
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${m.lists.sections.see}`) })),
    );
    expect(screen.getByText(/Belém$/)).toBeOnTheScreen();
    // Ticked here, the same list as on the country page.
    await act(async () => fireEvent.press(screen.getByRole('checkbox', { name: 'Belém' })));
    const saved = (await stores.lists.list()).find((l) => l.id === 'pt-see');
    expect(saved?.items[0]?.done).toBe(true);
    // Added on the country page only, as on the web (owner, 2026-12-11): no add box here.
    expect(screen.queryByRole('button', { name: `+ ${m.trips.placesAdd}` })).toBeNull();
    expect(
      screen.getByRole('link', { name: new RegExp(`^Portekiz listelerine ekle`) }),
    ).toBeOnTheScreen();
  });

  it('shows the dated flights as boarding passes in Rezervasyonlar, as on the web', async () => {
    await seed({
      id: 'bp',
      title: 'Lizbon uçuşu',
      start: day(5),
      end: day(9),
      stops: [{ id: 's', countryCode: 'PT', place: 'Lizbon' }],
      flights: [
        {
          id: 'f',
          from: 'IST',
          to: 'LIS',
          date: day(5),
          flightNumber: 'TK1759',
          departTime: '09:20',
          arriveTime: '12:15',
        },
      ],
    });
    await open('/trip/bp');
    await act(async () =>
      fireEvent.press(
        await screen.findByRole('button', { name: new RegExp(`^${m.reservations.title}`) }),
      ),
    );
    expect(screen.getByLabelText('IST → LIS, 09:20, 12:15, TK1759')).toBeOnTheScreen();
  });

  it('asks for the first stop when the trip has none', async () => {
    await seed({ id: 'ns', title: 'Sonbahar Kaçamağı', start: day(60), end: day(67), stops: [] });
    await open('/trip/ns');
    await screen.findByRole('header', { name: 'Sonbahar Kaçamağı' });
    expect(screen.getByText(m.trips.firstStopTitle)).toBeOnTheScreen();
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: m.trips.firstStopAction })),
    );
    // The Rota card opened its stop form.
    expect(screen.getByLabelText(m.trips.country)).toBeOnTheScreen();
  });

  it('refuses a flight from an airport to itself, as on the web', async () => {
    await seed({ id: 'sa', title: 'Aynı', start: day(-20), end: day(-10), stops: [] });
    await open('/trip/sa');
    await screen.findByRole('header', { name: 'Aynı' });
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: `+ ${m.trips.addFlight}` })),
    );
    for (const label of [m.trips.from, m.trips.to]) {
      await act(async () => fireEvent.changeText(screen.getByLabelText(label), 'IST'));
      await act(async () =>
        fireEvent.press(first(screen.getAllByRole('button', { name: /^IST · / }))),
      );
    }
    expect(screen.getByText(m.trips.sameAirport)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: m.trips.save })).toBeDisabled();
  });

  it("invites a memory at a stop, and writes it in that stop's country", async () => {
    await seed({
      id: 'mi',
      title: 'Balkanlar',
      start: day(-40),
      end: day(-30),
      stops: [
        { id: 'a', countryCode: 'RS' },
        { id: 'b', countryCode: 'BA' },
      ],
    });
    await open('/trip/mi');
    await screen.findByRole('header', { name: 'Balkanlar' });
    expect(screen.getByText(m.trips.memoriesInvite)).toBeOnTheScreen();
    // The second stop's tab: its memories are written in Bosna-Hersek.
    await act(async () => fireEvent.press(screen.getByRole('tab', { name: /^2 · Bosna/ })));
    expect(screen.getByRole('header', { name: /^2 · Bosna/ })).toBeOnTheScreen();
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: `+ ${m.memories.add}` })),
    );
    await act(async () =>
      fireEvent.changeText(screen.getByLabelText(m.memories.text), 'Mostar köprüsü'),
    );
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.memories.save })));
    const saved = (await stores.postcards.list()).find((p) => p.text === 'Mostar köprüsü');
    expect(saved).toEqual(expect.objectContaining({ countryCode: 'BA', tripId: 'mi' }));
  });

  it('adds a document from the files app, refuses one too big, and opens it', async () => {
    const picker = jest.requireMock('expo-document-picker') as { getDocumentAsync: jest.Mock };
    const fs = jest.requireMock('expo-file-system') as { __files: Map<string, string> };
    fs.__files.set('file://cache/bilet.pdf', 'pdf');
    const alert = jest.spyOn(Alert, 'alert');
    await seed({
      id: 'dc',
      title: 'Belge testi',
      start: day(3),
      end: day(6),
      stops: [{ id: 's', countryCode: 'JP' }],
    });
    await open('/trip/dc');
    await act(async () =>
      fireEvent.press(
        await screen.findByRole('button', { name: new RegExp(`^${m.documents.title}`) }),
      ),
    );

    picker.getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [
        {
          uri: 'file://cache/bilet.pdf',
          name: 'e-Bilet TK 293.pdf',
          mimeType: 'application/pdf',
          size: 1234,
        },
      ],
    });
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.documents.add })));
    await pressAlert(alert, m.documents.fromFiles);
    expect(
      await screen.findByRole('button', { name: 'e-Bilet TK 293.pdf belgesini aç' }),
    ).toBeOnTheScreen();
    // Said plainly, and a copy can be kept elsewhere from the phone's share sheet (2026-12-10).
    expect(screen.getByText(/bu cihaz kaybolursa onlar da gider/)).toBeOnTheScreen();
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: 'e-Bilet TK 293.pdf için seçenekler' })),
    );
    await pressAlert(alert, m.documents.share);
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringContaining('file://'),
        title: 'e-Bilet TK 293.pdf',
      }),
    );
    share.mockRestore();

    picker.getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [
        {
          uri: 'file://cache/bilet.pdf',
          name: 'büyük.pdf',
          mimeType: 'application/pdf',
          size: 11 * 1024 * 1024,
        },
      ],
    });
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.documents.add })));
    await pressAlert(alert, m.documents.fromFiles);
    expect(await screen.findByText('“büyük.pdf” çok büyük: en fazla 10 MB.')).toBeOnTheScreen();
    alert.mockRestore();
  });

  it('shows the local time of an upcoming trip, and says when the forecast cannot be fetched', async () => {
    await seed({
      id: 'wx',
      title: 'Tokyo',
      start: day(2),
      end: day(4),
      stops: [{ id: 's', countryCode: 'JP' }],
      flights: [{ id: 'f', from: 'IST', to: 'NRT', date: day(2) }],
    });
    await open('/trip/wx');
    const card = await screen.findByRole('button', {
      name: new RegExp(`^${m.weather.title}, Tokyo \\d{2}:\\d{2}`),
    });
    await act(async () => fireEvent.press(card));
    expect(await screen.findByText(m.weather.failed)).toBeOnTheScreen();
  });
});
