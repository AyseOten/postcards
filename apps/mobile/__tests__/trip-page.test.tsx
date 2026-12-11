import { ActionSheetIOS, Alert, Linking, Share, type AlertButton } from 'react-native';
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
    await open('/trip/section/nd?s=memories');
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

  it('opens a flight and a booking from "Yolculuk" on their own pages (2026-12-11 designs)', async () => {
    const Clipboard = jest.requireMock('expo-clipboard') as { setStringAsync: jest.Mock };
    await seed({
      id: 'yd',
      title: 'Tokyo',
      start: day(10),
      end: day(14),
      stops: [{ id: 's', countryCode: 'JP', place: 'Tokyo', arrival: day(10), departure: day(14) }],
      flights: [
        {
          id: 'f',
          from: 'IST',
          to: 'NRT',
          date: day(10),
          departTime: '01:55',
          flightNumber: 'TK52',
          seat: '14C',
          pnr: 'XK7P2Q',
        },
      ],
      reservations: [
        {
          id: 'h',
          kind: 'hotel',
          name: 'Park Hotel Tokyo',
          checkIn: day(10),
          checkOut: day(14),
          confirmation: 'JP-849201',
        },
      ],
    });
    await open('/trip/yd');
    await act(async () =>
      fireEvent.press(await screen.findByRole('button', { name: /^IST → NRT/ })),
    );
    expect(await screen.findByText(m.trips.boardingPass.toLocaleUpperCase('tr'))).toBeOnTheScreen();
    // Seat and the booking code from the flight form (2026-12-11).
    expect(screen.getByText('14C')).toBeOnTheScreen();
    expect(screen.getByText('XK7P2Q')).toBeOnTheScreen();
    // The airline from the flight number, with a link to its site (2026-12-11).
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    expect(screen.getByText('Turkish Airlines')).toBeOnTheScreen();
    await act(async () =>
      fireEvent.press(
        screen.getByRole('link', {
          name: format(m.flight.airlineSite, { airline: 'Turkish Airlines' }),
        }),
      ),
    );
    expect(openURL).toHaveBeenCalledWith('https://www.turkishairlines.com');
    openURL.mockRestore();
    await open('/trip/yd');
    await act(async () =>
      fireEvent.press(await screen.findByRole('button', { name: /^Park Hotel Tokyo/ })),
    );
    await act(async () =>
      fireEvent.press(
        await screen.findByRole('button', { name: 'Onay kodunu kopyala: JP-849201' }),
      ),
    );
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith('JP-849201');
    expect(await screen.findByText(m.reservations.copied)).toBeOnTheScreen();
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
    // The marked country is a "Tarihsiz" card with "Tarih ekle" (2026-12-11 design), in the
    // section at the bottom that opens with a tap.
    await act(async () =>
      fireEvent.press(
        await screen.findByRole('button', { name: new RegExp(`^${m.trips.undated}, `) }),
      ),
    );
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
    await open('/trip/section/up?s=prep');
    await act(async () =>
      fireEvent.press(await screen.findByRole('button', { name: m.prep.addSuggested })),
    );
    const passport = screen.getByRole('checkbox', { name: m.prep.suggested.passport });
    await act(async () => fireEvent.press(passport));
    const trip = (await stores.trips.list()).find((t) => t.id === 'up');
    expect(trip?.checklist).toHaveLength(10);
    expect(trip?.checklist?.find((i) => i.text === m.prep.suggested.passport)?.done).toBe(true);
    expect(screen.getByText(/1\/10 hazır/)).toBeOnTheScreen();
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
    await open('/trip/section/rs?s=bookings');
    await act(async () =>
      fireEvent.press(await screen.findByRole('button', { name: m.reservations.addButton })),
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
    // A trip with no stops: the overview asks for one, and its sheet opens right there
    // (owner, 2026-12-11: adding must not take you to another page).
    await open('/trip/rt');
    await act(async () =>
      fireEvent.press(await screen.findByRole('button', { name: m.trips.firstStopAction })),
    );
    expect(screen).toHavePathname('/trip/rt');
    await act(async () => fireEvent.changeText(screen.getByLabelText(m.trips.country), 'İtal'));
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'İtalya' })));
    await act(async () => fireEvent.changeText(screen.getByLabelText(m.trips.place), 'Roma'));
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.trips.save })));
    expect(screen).toHavePathname('/trip/rt');
    expect((await stores.trips.list()).find((t) => t.id === 'rt')?.stops).toEqual([
      expect.objectContaining({ countryCode: 'IT', place: 'Roma' }),
    ]);

    await open('/trip/section/rt?s=route');

    await act(async () =>
      fireEvent.press(await screen.findByRole('button', { name: `+ ${m.trips.addFlight}` })),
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
    await open('/trip/rt');
    await screen.findByRole('header', { name: 'Akdeniz' });
    // A past trip's unmarked country: marking says so, and undo takes back only that.
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: m.trips.markAction })),
    );
    expect(screen.getByText('1 ülke haritaya eklendi')).toBeOnTheScreen();
    expect((await stores.marks.list()).some((x) => x.countryCode === 'IT')).toBe(true);
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.map.undo })));
    expect((await stores.marks.list()).some((x) => x.countryCode === 'IT')).toBe(false);

    await open('/trip/section/rt?s=budget');
    await act(async () =>
      fireEvent.press(await screen.findByRole('button', { name: m.trips.addExpense })),
    );
    await act(async () => fireEvent.changeText(screen.getByLabelText(m.trips.amount), '45,50'));
    // The sheet from the Stitch design: a category tile and "Harcamayı kaydet" (2026-12-11).
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: m.trips.categories.food })),
    );
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: m.trips.saveExpense })),
    );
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
    // The route map opens from "Haritada gör", named after the route (as on the web).
    await act(async () =>
      fireEvent.press(await screen.findByRole('button', { name: m.trips.seeOnMap })),
    );
    expect(
      first(screen.getAllByLabelText(m.trips.routeMap.replace('{route}', 'Japonya'))),
    ).toBeOnTheScreen();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.trips.listView })));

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
    // The photo hero (2026-12-11 design), with back and ⋯ on it, and the places on it.
    expect(screen.getByRole('button', { name: m.trips.backToTrips })).toBeOnTheScreen();
    expect(screen.getByText('Lizbon · Madrid')).toBeOnTheScreen();
    // "Yolculuk": the flight and the stops in order.
    expect(screen.getByRole('button', { name: /^IST → LIS/ })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Madrid/ })).toBeOnTheScreen();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.trips.seeOnMap })));
    expect(
      first(screen.getAllByLabelText(m.trips.routeMap.replace('{route}', 'Portekiz → İspanya'))),
    ).toBeOnTheScreen();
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
    await open('/trip/section/pl?s=places');
    // The country's list, shared with its page in Keşfet (2026-12-11 design).
    expect(await screen.findByText('Portekiz listesiyle ortak')).toBeOnTheScreen();
    expect(screen.getByText('1 öğe · 0 tamamlandı')).toBeOnTheScreen();
    // Ticked here, the same list as on the country page.
    await act(async () => fireEvent.press(screen.getByRole('checkbox', { name: 'Belém' })));
    const saved = (await stores.lists.list()).find((l) => l.id === 'pt-see');
    expect(saved?.items[0]?.done).toBe(true);
    // And added here too, without leaving the page (Stitch, approved 2026-12-11).
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: 'Portekiz listesine ekle' })),
    );
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.lists.kinds.eat })));
    await act(async () =>
      fireEvent.changeText(screen.getByLabelText('Portekiz listesine ekle'), 'Pastel de nata'),
    );
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.curated.add })));
    const eat = (await stores.lists.list()).find((l) => l.countryCode === 'PT' && l.kind === 'eat');
    expect(eat?.items.map((i) => i.name)).toContain('Pastel de nata');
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
    await open('/trip/section/bp?s=bookings');
    await screen.findByLabelText('IST → LIS, 09:20, 12:15, TK1759');
    expect(screen.getByLabelText('IST → LIS, 09:20, 12:15, TK1759')).toBeOnTheScreen();
  });

  it('keeps Hazırlık on a past trip that has a list, to see what was packed (2026-12-11)', async () => {
    await seed({
      id: 'pp',
      title: 'Geçen yaz',
      start: day(-40),
      end: day(-30),
      stops: [{ id: 's', countryCode: 'GR' }],
      checklist: [{ id: 'c', text: 'Güneş kremi', done: true, category: 'other' }],
    });
    await open('/trip/pp');
    expect(await screen.findByRole('button', { name: new RegExp(m.prep.title) })).toBeOnTheScreen();
    await seed({
      id: 'pe',
      title: 'Boş liste',
      start: day(-40),
      end: day(-30),
      stops: [{ id: 's', countryCode: 'GR' }],
    });
    await open('/trip/pe');
    await screen.findByRole('header', { name: 'Boş liste' });
    expect(screen.queryByRole('button', { name: new RegExp(m.prep.title) })).toBeNull();
  });

  it('asks for the first stop when the trip has none', async () => {
    await seed({ id: 'ns', title: 'Sonbahar Kaçamağı', start: day(60), end: day(67), stops: [] });
    await open('/trip/ns');
    await screen.findByRole('header', { name: 'Sonbahar Kaçamağı' });
    expect(screen.getByText(m.trips.firstStopTitle)).toBeOnTheScreen();
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: m.trips.firstStopAction })),
    );
    // The stop sheet opened on the trip page itself.
    expect(screen.getByLabelText(m.trips.country)).toBeOnTheScreen();
    expect(screen).toHavePathname('/trip/ns');
  });

  it('adds a flight from "Yolculuk" without leaving the trip page (2026-12-11)', async () => {
    await seed({
      id: 'fl',
      title: 'Roma',
      start: day(30),
      end: day(34),
      stops: [{ id: 's', countryCode: 'IT' }],
    });
    await open('/trip/fl');
    await act(async () =>
      fireEvent.press(await screen.findByRole('button', { name: m.trips.addFlight })),
    );
    expect(screen).toHavePathname('/trip/fl');
    await act(async () => fireEvent.changeText(screen.getByLabelText(m.trips.from), 'IST'));
    await act(async () =>
      fireEvent.press(first(screen.getAllByRole('button', { name: /^IST · / }))),
    );
    await act(async () => fireEvent.changeText(screen.getByLabelText(m.trips.to), 'FCO'));
    await act(async () =>
      fireEvent.press(first(screen.getAllByRole('button', { name: /^FCO · / }))),
    );
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.trips.save })));
    expect(screen).toHavePathname('/trip/fl');
    const saved = (await stores.trips.list()).find((t) => t.id === 'fl');
    expect(saved?.flights).toEqual([expect.objectContaining({ from: 'IST', to: 'FCO' })]);
  });

  it('adds a booking from "Yolculuk" without leaving the trip page (2026-12-11)', async () => {
    await seed({
      id: 'bk',
      title: 'Lizbon',
      start: day(30),
      end: day(34),
      stops: [{ id: 's', countryCode: 'PT' }],
    });
    await open('/trip/bk');
    await act(async () =>
      fireEvent.press(await screen.findByRole('button', { name: m.reservations.add })),
    );
    expect(screen).toHavePathname('/trip/bk');
    await act(async () =>
      fireEvent.changeText(screen.getByLabelText(m.reservations.name), 'Hotel Avenida'),
    );
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.trips.save })));
    expect(screen).toHavePathname('/trip/bk');
    const saved = (await stores.trips.list()).find((t) => t.id === 'bk');
    expect(saved?.reservations?.map((r) => r.name)).toEqual(['Hotel Avenida']);
  });

  it('refuses a flight from an airport to itself, as on the web', async () => {
    await seed({ id: 'sa', title: 'Aynı', start: day(-20), end: day(-10), stops: [] });
    await open('/trip/section/sa?s=route');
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
    // The memories page (2026-12-11 layout): it invites one, and the country can be chosen.
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${m.trips.memories}`) })),
    );
    expect(await screen.findByText(m.trips.memoriesInvite)).toBeOnTheScreen();
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: `+ ${m.memories.add}` })),
    );
    await act(async () => fireEvent.press(screen.getByRole('button', { name: /Bosna/ })));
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
    await open('/trip/section/dc?s=documents');
    await screen.findByText(m.documents.pageTitle);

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
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: m.documents.add.replace(/^\+\s*/, '') })),
    );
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
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: m.documents.add.replace(/^\+\s*/, '') })),
    );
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
    // The overview's strip: the place and its local time; it opens the weather page.
    await open('/trip/wx');
    await act(async () =>
      fireEvent.press(
        await screen.findByRole('button', {
          name: new RegExp(`^${m.weather.title}, Tokyo, \\d{2}:\\d{2}`),
        }),
      ),
    );
    expect(await screen.findByText(m.weather.failed)).toBeOnTheScreen();
  });
});
