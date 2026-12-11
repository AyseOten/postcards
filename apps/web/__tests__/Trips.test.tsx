import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { CountryMark, Postcard, Trip } from '@postcards/core';
import type {
  ListsRepository,
  MarksRepository,
  PostcardsRepository,
  TripsRepository,
} from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { TripPage } from '../components/trips/TripPage';
import { TripsView } from '../components/trips/TripsView';
import { setAnalyticsSink, type AnalyticsEvent } from '../lib/analytics';

const push = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const m = getMessages('tr');
const at = '2026-01-01T00:00:00.000Z';
const trip = (extra: Partial<Trip> = {}): Trip => ({
  id: 't1',
  title: 'Japonya baharı',
  stops: [],
  flights: [],
  expenses: [],
  createdAt: at,
  updatedAt: at,
  ...extra,
});

function tripsRepo(initial: Trip[] = []) {
  const stored = new Map(initial.map((t) => [t.id, t]));
  const repository: TripsRepository & { stored: typeof stored } = {
    stored,
    list: jest.fn(async () => [...stored.values()]),
    upsert: jest.fn(async (t: Trip) => void stored.set(t.id, t)),
    remove: jest.fn(async (id: string) => void stored.delete(id)),
  };
  return repository;
}

function marksRepo(initial: CountryMark[] = []) {
  const stored = new Map(initial.map((x) => [x.countryCode, x]));
  const repository: MarksRepository = {
    list: async () => [...stored.values()],
    upsert: jest.fn(async (x: CountryMark) => void stored.set(x.countryCode, x)),
    remove: jest.fn(async (code: string) => void stored.delete(code)),
  };
  return repository;
}

const postcardsRepo = (list: Postcard[] = []): PostcardsRepository => ({
  list: async () => list,
  upsert: async () => {},
  remove: async () => {},
  isStored: async () => true,
});

const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

describe('Seyahatler tab (Phase 3 spec §5.1)', () => {
  const events: AnalyticsEvent[] = [];
  beforeEach(() => {
    events.length = 0;
    push.mockClear();
    setAnalyticsSink((e) => events.push(e));
  });
  afterEach(() => setAnalyticsSink(undefined));

  it('creates a trip with a first stop and opens it, counting it without details', async () => {
    const repository = tripsRepo();
    render(<TripsView repository={repository} marks={marksRepo()} />);
    await act(async () => {});
    // With no trips the empty page offers "Yeni seyahat" too (2026-12-10); the header's is first.
    expect(screen.getByText(m.trips.emptyHint)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: m.trips.new })[0] as HTMLElement);
    const form = screen.getByRole('form', { name: m.trips.newTitle });
    fireEvent.change(within(form).getByRole('combobox', { name: m.trips.firstStop }), {
      target: { value: 'japon' },
    });
    fireEvent.pointerDown(within(form).getByRole('option', { name: /Japonya/ }));
    await act(async () => {
      fireEvent.click(within(form).getByRole('button', { name: m.trips.create }));
    });
    const [saved] = [...repository.stored.values()];
    expect(saved).toMatchObject({ title: 'Japonya', stops: [{ countryCode: 'JP' }] });
    expect(push).toHaveBeenCalledWith(`/tr/trips/${saved?.id}`);
    expect(events).toEqual([{ name: 'trip_created' }]);
  });

  it('shows upcoming trips with a countdown, past ones by year, undated ones last', async () => {
    render(
      <TripsView
        repository={tripsRepo([
          trip({ id: 'a', title: 'Yakında', start: day(12) }),
          trip({ id: 'b', title: 'Geçen', start: '2024-05-01', end: '2024-05-04' }),
          trip({ id: 'c', title: 'Bir gün' }),
        ])}
        marks={marksRepo()}
      />,
    );
    await act(async () => {});
    const upcoming = screen.getByRole('region', { name: m.trips.upcoming });
    expect(within(upcoming).getByRole('link', { name: /Yakında/ })).toHaveTextContent(
      '12 gün kaldı',
    );
    expect(screen.getByRole('region', { name: '2024' })).toHaveTextContent('Geçen');
    expect(screen.getByRole('region', { name: m.trips.undated })).toHaveTextContent('Bir gün');
  });

  it('ends each past year with its recap, without upcoming trips', async () => {
    render(
      <TripsView
        repository={tripsRepo([
          trip({
            id: 'b',
            title: 'Geçen',
            start: '2024-05-01',
            end: '2024-05-04',
            stops: [
              { id: 'x', countryCode: 'IT' },
              { id: 'y', countryCode: 'FR' },
            ],
          }),
          trip({ id: 'a', title: 'Yakında', start: day(12) }),
        ])}
        marks={marksRepo()}
      />,
    );
    await act(async () => {});
    const recap = screen.getByRole('complementary', { name: '2024 özeti' });
    expect(within(recap).getByText(m.trips.summaryCountries).nextSibling).toHaveTextContent('2');
    expect(within(recap).getByText(m.trips.summaryDays).nextSibling).toHaveTextContent('4');
    expect(within(recap).getByRole('button', { name: m.trips.shareYear })).toBeInTheDocument();
  });

  it('links each flag in the year recap to that year’s trip there (2026-12-09)', async () => {
    render(
      <TripsView
        repository={tripsRepo([
          trip({
            id: 'b',
            title: 'Geçen',
            start: '2024-05-01',
            end: '2024-05-04',
            stops: [
              { id: 'x', countryCode: 'IT' },
              { id: 'y', countryCode: 'FR' },
            ],
          }),
        ])}
        marks={marksRepo()}
      />,
    );
    await act(async () => {});
    const recap = screen.getByRole('complementary', { name: '2024 özeti' });
    expect(
      within(recap).getByRole('link', { name: 'İtalya: Geçen seyahatini aç' }),
    ).toHaveAttribute('href', '/tr/trips/b');
    expect(
      within(recap).getByRole('link', { name: 'Fransa: Geçen seyahatini aç' }),
    ).toBeInTheDocument();
  });

  it('shows each past trip as a card: done, dates, memories, route and money spent', async () => {
    render(
      <TripsView
        repository={tripsRepo([
          trip({
            id: 'new',
            title: 'Japonya',
            start: '2025-10-01',
            end: '2025-10-14',
            stops: [{ id: 's', countryCode: 'JP', place: 'Tokyo, Kyoto' }],
            flights: [
              { id: 'f1', from: 'IST', to: 'HND', date: '2025-10-01' },
              { id: 'f2', from: 'KIX', to: 'IST', date: '2025-10-14' },
            ],
            expenses: [{ id: 'e', amount: 1000, currency: 'TRY', category: 'food' }],
          }),
        ])}
        marks={marksRepo()}
        postcards={postcardsRepo([
          {
            id: 'm',
            countryCode: 'JP',
            date: '2025-10',
            text: 'Fushimi Inari sabahı',
            createdAt: at,
            updatedAt: at,
          },
        ])}
      />,
    );
    await act(async () => {});
    // The card, not the recap's flag link to the same trip.
    const card = screen
      .getAllByRole('link', { name: /Japonya/ })
      .find((link) => !link.getAttribute('aria-label')?.includes(':')) as HTMLElement;
    expect(card).toHaveTextContent(m.trips.done);
    expect(card).toHaveTextContent('1 anı');
    expect(card).toHaveTextContent('IST → HND → KIX → IST');
    expect(card).toHaveTextContent(/₺1\.000/);
    expect(screen.getByRole('region', { name: '2025' })).toContainElement(card);
  });

  it('shows an upcoming trip with its countdown and its stops and flights', async () => {
    render(
      <TripsView
        repository={tripsRepo([
          trip({
            id: 'a',
            title: 'Maldivler',
            start: day(30),
            stops: [{ id: 's', countryCode: 'MV' }],
            flights: [{ id: 'f', from: 'IST', to: 'MLE' }],
          }),
        ])}
        marks={marksRepo()}
      />,
    );
    await act(async () => {});
    const upcoming = screen.getByRole('region', { name: m.trips.upcoming });
    expect(upcoming).toHaveTextContent('1 plan');
    const card = within(upcoming).getByRole('link', { name: /Maldivler/ });
    expect(card).toHaveTextContent('30 gün kaldı');
    expect(card).toHaveTextContent('IST → MLE · 1 durak · 1 uçuş');
  });

  it('suggests the last visited country as a first trip', async () => {
    render(
      <TripsView
        repository={tripsRepo()}
        marks={marksRepo([{ countryCode: 'IT', status: 'visited', createdAt: at }])}
      />,
    );
    await act(async () => {});
    expect(screen.getByText(/İtalya/)).toBeInTheDocument();
  });
});

describe('a trip (Phase 3 spec §5.2)', () => {
  async function open(t: Trip, marks: CountryMark[] = [], memories: Postcard[] = []) {
    const repository = tripsRepo([t]);
    const markRepository = marksRepo(marks);
    render(
      <TripPage
        id={t.id}
        repository={repository}
        marks={markRepository}
        postcards={postcardsRepo(memories)}
      />,
    );
    await act(async () => {});
    return { repository, markRepository };
  }

  it('writes a memory on an undated trip too, and opens the form from ?memory=new', async () => {
    window.history.pushState({}, '', '/tr/trips/t1?memory=new');
    try {
      await open(trip({ stops: [{ id: 's1', countryCode: 'JP' }] }));
      expect(screen.getByRole('form', { name: m.memories.formTitle })).toBeInTheDocument();
    } finally {
      window.history.pushState({}, '', '/');
    }
  });

  it('adds, moves and removes stops, with undo', async () => {
    const { repository } = await open(trip({ stops: [{ id: 's1', countryCode: 'JP' }] }));
    fireEvent.click(screen.getByRole('button', { name: m.trips.addStop }));
    const form = screen.getByRole('form', { name: m.trips.addStop });
    fireEvent.change(within(form).getByRole('combobox', { name: m.trips.country }), {
      target: { value: 'kore' },
    });
    fireEvent.pointerDown(within(form).getAllByRole('option')[0] as Element);
    fireEvent.change(within(form).getByRole('textbox', { name: m.trips.place }), {
      target: { value: 'Seul' },
    });
    await act(async () => {
      fireEvent.click(within(form).getByRole('button', { name: m.trips.save }));
    });
    expect(repository.stored.get('t1')?.stops.map((s) => s.countryCode)).toEqual(['JP', 'KR']);
    // Saved: the form closes, so an empty form never looks like nothing was saved.
    expect(screen.queryByRole('form', { name: m.trips.addStop })).not.toBeInTheDocument();

    // The route card's row (the stop card's menu is "1 · Japonya için seçenekler").
    fireEvent.click(screen.getByRole('button', { name: /^Japonya için seçenekler/ }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.trips.remove }));
    });
    expect(repository.stored.get('t1')?.stops.map((s) => s.countryCode)).toEqual(['KR']);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.map.undo }));
    });
    expect(repository.stored.get('t1')?.stops.map((s) => s.countryCode)).toEqual(['JP', 'KR']);
  });

  it('offers to mark a past trip’s new countries as visited, never on its own', async () => {
    const { markRepository } = await open(
      trip({
        start: '2025-04-01',
        end: '2025-04-10',
        stops: [
          { id: 'a', countryCode: 'JP' },
          { id: 'b', countryCode: 'KR' },
        ],
      }),
      [{ countryCode: 'JP', status: 'visited', createdAt: at }],
    );
    expect(markRepository.upsert).not.toHaveBeenCalled();
    const offer = screen.getByRole('region', { name: m.trips.markTitle });
    expect(offer).toHaveTextContent('Güney Kore');
    expect(offer).not.toHaveTextContent('Japonya');
    await act(async () => {
      fireEvent.click(within(offer).getByRole('button', { name: m.trips.markAction }));
    });
    expect(markRepository.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ countryCode: 'KR', status: 'visited' }),
    );
  });

  it('shows the stops as tabs, the chosen stop with its credited photo, and the countries’ lists', async () => {
    const lists: ListsRepository = {
      list: async () => [
        {
          id: 'l',
          countryCode: 'PT',
          kind: 'see',
          items: [
            { id: 'i1', name: 'Belém', done: false },
            { id: 'i2', name: 'Alfama', done: true },
          ],
          createdAt: at,
          updatedAt: at,
        },
      ],
      upsert: jest.fn(async () => {}),
      remove: async () => {},
    } as unknown as ListsRepository;
    render(
      <TripPage
        id="t1"
        repository={tripsRepo([
          trip({
            start: '2025-05-07',
            end: '2025-05-28',
            stops: [
              {
                id: 'a',
                countryCode: 'PT',
                place: 'Lizbon',
                arrival: '2025-05-07',
                departure: '2025-05-12',
              },
              { id: 'b', countryCode: 'ES', place: 'San Sebastián', transport: 'train' },
            ],
            flights: [{ id: 'f', from: 'IST', to: 'LIS', date: '2025-05-07' }],
          }),
        ])}
        marks={marksRepo()}
        postcards={postcardsRepo()}
        lists={lists}
        photos={{
          PT: {
            src: 'https://upload.wikimedia.org/x/960px-Lisboa.jpg',
            author: 'Ana',
            licence: 'CC BY-SA 4.0',
            page: 'https://commons.wikimedia.org/wiki/File:Lisboa.jpg',
          },
        }}
      />,
    );
    await act(async () => {});
    expect(screen.getByRole('tab', { name: '1 · Lizbon · 7–12 May' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const card = screen.getByRole('region', { name: '1 · Lizbon' });
    expect(within(card).getByText('✈ IST → LIS')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'Foto: Ana · CC BY-SA 4.0' })).toHaveAttribute(
      'href',
      'https://commons.wikimedia.org/wiki/File:Lisboa.jpg',
    );
    // The second stop came by train and has no photo here.
    fireEvent.click(screen.getByRole('tab', { name: /^2 · San Sebastián/ }));
    expect(screen.getByRole('region', { name: '2 · San Sebastián' })).toHaveTextContent(
      m.trips.transports.train,
    );

    const places = screen.getByRole('region', { name: m.trips.placesTitle });
    expect(places).toHaveTextContent(m.lists.sections.see);
    expect(within(places).getByText('Belém')).toBeInTheDocument();
    expect(within(places).getByRole('link', { name: /^Portekiz listelerini aç/ })).toHaveAttribute(
      'href',
      '/tr/explore/pt#lists',
    );
    // Ticked here, the same list as on the country page.
    await act(async () => {
      fireEvent.click(within(places).getByRole('checkbox', { name: /Belém/ }));
    });
    expect(lists.upsert).toHaveBeenLastCalledWith(
      expect.objectContaining({
        countryCode: 'PT',
        items: expect.arrayContaining([expect.objectContaining({ name: 'Belém', done: true })]),
      }),
    );
    // "+ Ekle": to the chosen stop's country (İspanya), in the chosen list.
    fireEvent.click(within(places).getByRole('button', { name: `+ ${m.trips.placesAdd}` }));
    fireEvent.change(within(places).getByRole('textbox', { name: m.trips.placesName }), {
      target: { value: 'Pintxos' },
    });
    fireEvent.change(within(places).getByRole('combobox', { name: m.trips.placesKind }), {
      target: { value: 'eat' },
    });
    await act(async () => {
      fireEvent.click(within(places).getByRole('button', { name: m.trips.placesAdd }));
    });
    expect(lists.upsert).toHaveBeenLastCalledWith(
      expect.objectContaining({
        countryCode: 'ES',
        kind: 'eat',
        items: [expect.objectContaining({ name: 'Pintxos', done: false })],
      }),
    );
  });

  it('shows the memories from its countries and dates', async () => {
    await open(
      trip({ start: '2025-04-01', end: '2025-04-10', stops: [{ id: 'a', countryCode: 'JP' }] }),
      [],
      [
        {
          id: 'in',
          countryCode: 'JP',
          date: '2025-04',
          text: 'Sakura',
          createdAt: at,
          updatedAt: at,
        },
        { id: 'out', countryCode: 'JP', date: '2019', text: 'Eski', createdAt: at, updatedAt: at },
      ],
    );
    const section = screen.getByRole('region', { name: m.trips.stopMemories });
    expect(section).toHaveTextContent('Sakura');
    expect(section).not.toHaveTextContent('Eski');
  });

  it('adds a memory at the chosen stop, in its country and the trip’s month', async () => {
    const saved: Postcard[] = [];
    const repository = tripsRepo([
      trip({
        start: '2025-04-01',
        end: '2025-04-10',
        stops: [
          { id: 'a', countryCode: 'JP' },
          { id: 'b', countryCode: 'KR' },
        ],
      }),
    ]);
    render(
      <TripPage
        id="t1"
        repository={repository}
        marks={marksRepo()}
        postcards={{ ...postcardsRepo(), upsert: async (p: Postcard) => void saved.push(p) }}
      />,
    );
    await act(async () => {});
    const section = screen.getByRole('region', { name: m.trips.stopMemories });
    expect(section).toHaveTextContent(m.trips.memoriesInvite);
    expect(screen.getByText(m.trips.done)).toBeInTheDocument();
    // The second stop's tab (2026-12-10 design): its memories are written in Güney Kore.
    fireEvent.click(screen.getByRole('tab', { name: /^2 · Güney Kore/ }));
    const atStop = screen.getByRole('region', { name: m.trips.stopMemories });
    fireEvent.click(within(atStop).getByRole('button', { name: m.memories.add }));
    fireEvent.change(within(atStop).getByRole('textbox', { name: new RegExp(m.memories.text) }), {
      target: { value: 'Seul’de ilk akşam' },
    });
    await act(async () => {
      fireEvent.click(within(atStop).getByRole('button', { name: m.memories.save }));
    });
    expect(saved).toEqual([
      expect.objectContaining({ countryCode: 'KR', date: '2025-04', text: 'Seul’de ilk akşam' }),
    ]);
    expect(atStop).toHaveTextContent('Seul’de ilk akşam');
  });

  it('offers the stops’ and flights’ dates when the trip’s own dates miss them (2026-12-09)', async () => {
    const { repository } = await open(
      trip({
        start: day(2),
        end: day(4),
        stops: [{ id: 'a', countryCode: 'JP', arrival: day(12), departure: day(14) }],
        flights: [{ id: 'f', from: 'IST', to: 'NRT', date: day(12) }],
      }),
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.trips.datesUpdate }));
    });
    expect(repository.upsert).toHaveBeenLastCalledWith(
      expect.objectContaining({ start: day(12), end: day(14) }),
    );
  });

  it('asks nothing of an upcoming trip’s memories yet', async () => {
    await open(trip({ start: day(30), stops: [{ id: 'a', countryCode: 'JP' }] }));
    const section = screen.getByRole('region', { name: m.trips.stopMemories });
    expect(section).toHaveTextContent(m.trips.memoriesUpcoming);
    expect(within(section).queryByRole('button', { name: m.memories.add })).not.toBeInTheDocument();
  });

  it('adds a flight by airport search and shows its distance', async () => {
    const { repository } = await open(trip());
    fireEvent.click(screen.getByRole('button', { name: m.trips.addFlight }));
    const form = screen.getByRole('form', { name: m.trips.addFlight });
    fireEvent.change(within(form).getByRole('combobox', { name: m.trips.from }), {
      target: { value: 'istanbul' },
    });
    fireEvent.pointerDown(within(form).getByRole('option', { name: /^IST/ }));
    fireEvent.change(within(form).getByRole('combobox', { name: m.trips.to }), {
      target: { value: 'haneda' },
    });
    fireEvent.pointerDown(within(form).getByRole('option', { name: /^HND/ }));
    fireEvent.change(within(form).getByRole('textbox', { name: m.trips.flightNumber }), {
      target: { value: 'tk 198' },
    });
    await act(async () => {
      fireEvent.click(within(form).getByRole('button', { name: m.trips.save }));
    });
    expect(repository.stored.get('t1')?.flights).toEqual([
      expect.objectContaining({ from: 'IST', to: 'HND', flightNumber: 'TK198' }),
    ]);
    // Saved: the form closes, as for stops (2026-12-08 feedback).
    expect(screen.queryByRole('form', { name: m.trips.addFlight })).not.toBeInTheDocument();
    const flights = screen.getByRole('region', { name: m.trips.route });
    expect(flights).toHaveTextContent('IST → HND');
    // Turkish digit grouping: "8.9xx km".
    expect(flights).toHaveTextContent(/8\.9\d\d km/);
  });

  it('downloads a calendar file for a trip with dates, counting it without details', async () => {
    const events: AnalyticsEvent[] = [];
    setAnalyticsSink((e) => events.push(e));
    const created: Blob[] = [];
    URL.createObjectURL = jest.fn((blob: Blob) => {
      created.push(blob);
      return 'blob:trip';
    });
    URL.revokeObjectURL = jest.fn();
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await open(trip({ start: '2026-04-01', end: '2026-04-05' }));
    fireEvent.click(screen.getByRole('button', { name: /Japonya baharı için seçenekler/ }));
    fireEvent.click(screen.getByRole('button', { name: m.trips.calendar }));
    expect(created[0]?.type).toBe('text/calendar');
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(created[0] as Blob);
    });
    expect(text).toContain('DTSTART;VALUE=DATE:20260401');
    expect(click).toHaveBeenCalled();
    expect(events).toEqual([{ name: 'ics_downloaded' }]);
    click.mockRestore();
    setAnalyticsSink(undefined);
  });

  it('deletes the trip with undo', async () => {
    const { repository } = await open(trip());
    fireEvent.click(screen.getByRole('button', { name: /Japonya baharı için seçenekler/ }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.trips.deleteTrip }));
    });
    expect(repository.stored.has('t1')).toBe(false);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.map.undo }));
    });
    expect(repository.stored.has('t1')).toBe(true);
  });
});

describe('memories are written in trips and go with them (2026-12-10)', () => {
  function memoriesRepo(initial: Postcard[] = []) {
    const stored = new Map(initial.map((p) => [p.id, p]));
    const repository: PostcardsRepository & { stored: typeof stored } = {
      stored,
      list: async () => [...stored.values()],
      upsert: async (p: Postcard) => void stored.set(p.id, p),
      remove: async (id: string) => void stored.delete(id),
      isStored: async (id: string) => stored.has(id),
    };
    return repository;
  }
  const at = '2026-03-01T00:00:00.000Z';
  const written: Postcard = {
    id: 'p1',
    countryCode: 'JP',
    text: 'Kyoto',
    tripId: 't1',
    createdAt: at,
    updatedAt: at,
  };

  async function show(t: Trip, postcards: PostcardsRepository) {
    const repository = tripsRepo([t]);
    render(
      <TripPage id={t.id} repository={repository} marks={marksRepo([])} postcards={postcards} />,
    );
    await act(async () => {});
    return repository;
  }

  it('writes a new memory with the trip it belongs to', async () => {
    const postcards = memoriesRepo();
    await show(
      trip({ start: day(-10), end: day(-5), stops: [{ id: 's1', countryCode: 'JP' }] }),
      postcards,
    );
    fireEvent.click(screen.getByRole('button', { name: m.memories.add }));
    const form = screen.getByRole('form', { name: m.memories.formTitle });
    fireEvent.change(within(form).getByRole('textbox', { name: /Yazı/ }), {
      target: { value: 'Fushimi Inari' },
    });
    await act(async () => {
      fireEvent.click(within(form).getByRole('button', { name: m.memories.save }));
    });
    expect([...postcards.stored.values()]).toEqual([
      expect.objectContaining({ text: 'Fushimi Inari', tripId: 't1', countryCode: 'JP' }),
    ]);
  });

  it('asks before deleting a trip with memories, deletes both, and undo brings both back', async () => {
    const postcards = memoriesRepo([written]);
    const repository = await show(trip({ stops: [{ id: 's1', countryCode: 'JP' }] }), postcards);
    fireEvent.click(screen.getByRole('button', { name: /Japonya baharı için seçenekler/ }));
    fireEvent.click(screen.getByRole('button', { name: m.trips.deleteTrip }));
    const dialog = screen.getByRole('dialog', { name: m.trips.deleteWithMemoriesTitle });
    expect(dialog).toHaveTextContent('"Japonya baharı" ve bu seyahatte yazdığın 1 anı silinecek.');
    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: m.trips.deleteWithMemories }));
    });
    expect(repository.stored.has('t1')).toBe(false);
    expect(postcards.stored.has('p1')).toBe(false);
    expect(screen.getByText('"Japonya baharı" ve 1 anı silindi')).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.map.undo }));
    });
    expect(repository.stored.has('t1')).toBe(true);
    expect(postcards.stored.has('p1')).toBe(true);
  });

  it('keeps everything when the question is answered "Vazgeç"', async () => {
    const postcards = memoriesRepo([written]);
    const repository = await show(trip({ stops: [{ id: 's1', countryCode: 'JP' }] }), postcards);
    fireEvent.click(screen.getByRole('button', { name: /Japonya baharı için seçenekler/ }));
    fireEvent.click(screen.getByRole('button', { name: m.trips.deleteTrip }));
    fireEvent.click(screen.getByRole('button', { name: m.trips.cancel }));
    expect(repository.stored.has('t1')).toBe(true);
    expect(postcards.stored.has('p1')).toBe(true);
  });
});

describe('Hazırlık on a trip (Phase 3.5 spec §5.2)', () => {
  async function openAll(all: Trip[], id: string) {
    const repository = tripsRepo(all);
    render(
      <TripPage
        id={id}
        repository={repository}
        marks={marksRepo()}
        postcards={postcardsRepo([])}
      />,
    );
    await act(async () => {});
    return repository;
  }
  const prep = () => screen.getByRole('region', { name: m.prep.title });

  it('starts from the suggested list, ticks items and shows the progress', async () => {
    const repository = await openAll([trip({ id: 'a', start: day(10) })], 'a');
    await act(async () => {
      fireEvent.click(within(prep()).getByRole('button', { name: m.prep.addSuggested }));
    });
    expect(within(prep()).getByText('0/10 hazır')).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(within(prep()).getByRole('checkbox', { name: m.prep.suggested.passport }));
    });
    expect(within(prep()).getByText('1/10 hazır')).toBeInTheDocument();
    expect(repository.upsert).toHaveBeenLastCalledWith(
      expect.objectContaining({
        checklist: expect.arrayContaining([
          expect.objectContaining({ text: m.prep.suggested.passport, done: true }),
        ]),
      }),
    );
    expect(within(prep()).getByText(m.prep.visaNote)).toBeInTheDocument();
  });

  it('adds an own item, deletes it and brings it back with undo', async () => {
    await openAll([trip({ id: 'a', start: day(10) })], 'a');
    fireEvent.click(within(prep()).getByRole('button', { name: m.prep.addItem }));
    fireEvent.change(within(prep()).getByRole('textbox', { name: m.prep.itemLabel }), {
      target: { value: 'Priz adaptörü' },
    });
    await act(async () => {
      fireEvent.click(within(prep()).getByRole('button', { name: m.prep.add }));
    });
    expect(within(prep()).getByRole('checkbox', { name: 'Priz adaptörü' })).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(within(prep()).getByRole('button', { name: 'Priz adaptörü maddesini sil' }));
    });
    expect(
      within(prep()).queryByRole('checkbox', { name: 'Priz adaptörü' }),
    ).not.toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.map.undo }));
    });
    expect(within(prep()).getByRole('checkbox', { name: 'Priz adaptörü' })).toBeInTheDocument();
  });

  it('copies an earlier trip’s list unticked', async () => {
    const earlier = trip({
      id: 'old',
      title: 'Roma',
      start: day(-60),
      end: day(-55),
      checklist: [{ id: 'x', text: 'Pasaport', done: true, category: 'documents' }],
    });
    await openAll([earlier, trip({ id: 'a', start: day(10) })], 'a');
    fireEvent.click(within(prep()).getByRole('button', { name: m.prep.copy }));
    await act(async () => {
      fireEvent.click(within(prep()).getByRole('button', { name: /Roma/ }));
    });
    expect(within(prep()).getByRole('checkbox', { name: 'Pasaport' })).not.toBeChecked();
  });

  it('gives an item a due date and a note, and marks it when the day has passed (2026-12-09)', async () => {
    const repository = await openAll(
      [
        trip({
          id: 'a',
          start: day(10),
          checklist: [
            { id: 'p', text: 'Pasaport', done: false, category: 'documents' },
            { id: 'v', text: 'Vize', done: false, category: 'documents', due: day(-1) },
          ],
        }),
      ],
      'a',
    );
    fireEvent.click(within(prep()).getByRole('button', { name: 'Pasaport maddesini düzenle' }));
    const form = within(prep()).getByRole('form', { name: 'Pasaport maddesini düzenle' });
    fireEvent.change(within(form).getByLabelText(m.prep.dueLabel), { target: { value: day(5) } });
    fireEvent.change(within(form).getByLabelText(m.prep.noteLabel), {
      target: { value: 'Kopyası e-postada' },
    });
    await act(async () => {
      fireEvent.click(within(form).getByRole('button', { name: m.trips.save }));
    });
    expect(repository.upsert).toHaveBeenLastCalledWith(
      expect.objectContaining({
        checklist: expect.arrayContaining([
          expect.objectContaining({ id: 'p', due: day(5), note: 'Kopyası e-postada' }),
        ]),
      }),
    );
    expect(within(prep()).getByText(/^Son gün: .* · Kopyası e-postada$/)).toBeInTheDocument();
    // "Vize" was due yesterday and is not done: shown as late.
    expect(within(prep()).getByText(/^Son gün: /, { selector: '[data-late]' })).toBeInTheDocument();
  });

  it('is not shown on a past trip', async () => {
    await openAll([trip({ id: 'old', start: day(-60), end: day(-55) })], 'old');
    expect(screen.queryByRole('region', { name: m.prep.title })).not.toBeInTheDocument();
  });
});

describe('Rezervasyonlar on a trip (Phase 3.5 spec §5.3)', () => {
  async function openTrip(t: Trip) {
    const repository = tripsRepo([t]);
    render(
      <TripPage
        id={t.id}
        repository={repository}
        marks={marksRepo()}
        postcards={postcardsRepo([])}
      />,
    );
    await act(async () => {});
    return repository;
  }
  const card = () => screen.getByRole('region', { name: m.reservations.title });
  const upcoming = (extra: Partial<Trip> = {}) =>
    trip({
      id: 'a',
      start: day(10),
      end: day(17),
      stops: [{ id: 's1', countryCode: 'JP', place: 'Tokyo' }],
      ...extra,
    });

  it('adds a hotel to a stop and shows its times, address link and cancel deadline', async () => {
    const repository = await openTrip(upcoming());
    fireEvent.click(within(card()).getByRole('button', { name: m.reservations.addButton }));
    const form = within(card()).getByRole('form', { name: m.reservations.add });
    fireEvent.change(within(form).getByRole('textbox', { name: m.reservations.name }), {
      target: { value: 'Park Hotel Tokyo' },
    });
    fireEvent.change(within(form).getByRole('combobox', { name: m.reservations.stop }), {
      target: { value: 's1' },
    });
    fireEvent.change(within(form).getByLabelText(m.reservations.checkIn), {
      target: { value: day(10) },
    });
    fireEvent.change(within(form).getByRole('textbox', { name: m.reservations.address }), {
      target: { value: '1-7-1 Higashi-Shimbashi, Tokyo' },
    });
    fireEvent.change(within(form).getByRole('textbox', { name: m.reservations.confirmation }), {
      target: { value: 'JP-849201' },
    });
    fireEvent.change(within(form).getByLabelText(m.reservations.cancelByLabel), {
      target: { value: day(3) },
    });
    await act(async () => {
      fireEvent.click(within(form).getByRole('button', { name: m.trips.save }));
    });
    expect(repository.upsert).toHaveBeenLastCalledWith(
      expect.objectContaining({
        reservations: [
          expect.objectContaining({
            kind: 'hotel',
            name: 'Park Hotel Tokyo',
            stopId: 's1',
            confirmation: 'JP-849201',
          }),
        ],
      }),
    );
    expect(within(card()).getByText('Park Hotel Tokyo')).toBeInTheDocument();
    expect(within(card()).getByText(/Japonya · Tokyo/)).toBeInTheDocument();
    expect(within(card()).getByRole('link', { name: /Higashi-Shimbashi/ })).toHaveAttribute(
      'href',
      expect.stringContaining('google.com/maps/search/?api=1&query=1-7-1'),
    );
    expect(within(card()).getByText(/Ücretsiz iptal son günü: .*3 gün kaldı/)).toBeInTheDocument();
  });

  it('copies the confirmation code', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    await openTrip(
      upcoming({
        reservations: [{ id: 'r', kind: 'car', name: 'Kiralık araç', confirmation: 'X1' }],
      }),
    );
    await act(async () => {
      fireEvent.click(within(card()).getByRole('button', { name: 'Onay kodunu kopyala: X1' }));
    });
    expect(writeText).toHaveBeenCalledWith('X1');
    expect(within(card()).getByText(m.reservations.copied)).toBeInTheDocument();
  });

  it('edits a reservation, and refuses a check-out before the check-in', async () => {
    const repository = await openTrip(
      upcoming({ reservations: [{ id: 'r', kind: 'hotel', name: 'Otel A', checkIn: day(10) }] }),
    );
    fireEvent.click(within(card()).getByRole('button', { name: 'Otel A için seçenekler' }));
    fireEvent.click(screen.getByRole('button', { name: m.trips.edit }));
    const form = within(card()).getByRole('form', { name: m.reservations.editTitle });
    fireEvent.change(within(form).getByRole('textbox', { name: m.reservations.name }), {
      target: { value: 'Otel B' },
    });
    fireEvent.change(within(form).getByLabelText(m.reservations.checkOut), {
      target: { value: day(9) },
    });
    await act(async () => {
      fireEvent.click(within(form).getByRole('button', { name: m.trips.save }));
    });
    expect(within(card()).getByRole('alert')).toHaveTextContent(m.reservations.invalid);
    fireEvent.change(within(form).getByLabelText(m.reservations.checkOut), {
      target: { value: day(12) },
    });
    await act(async () => {
      fireEvent.click(within(form).getByRole('button', { name: m.trips.save }));
    });
    expect(repository.upsert).toHaveBeenLastCalledWith(
      expect.objectContaining({
        reservations: [expect.objectContaining({ id: 'r', name: 'Otel B', checkOut: day(12) })],
      }),
    );
  });

  it('deletes a reservation and brings it back with undo', async () => {
    await openTrip(upcoming({ reservations: [{ id: 'r', kind: 'rail', name: 'Shinkansen' }] }));
    fireEvent.click(within(card()).getByRole('button', { name: 'Shinkansen için seçenekler' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.trips.remove }));
    });
    expect(within(card()).queryByText('Shinkansen')).not.toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.map.undo }));
    });
    expect(within(card()).getByText('Shinkansen')).toBeInTheDocument();
  });
});

describe('flight details (Phase 3.5 spec §5.6)', () => {
  async function openTrip(t: Trip) {
    const repository = tripsRepo([t]);
    render(
      <TripPage
        id={t.id}
        repository={repository}
        marks={marksRepo()}
        postcards={postcardsRepo([])}
      />,
    );
    await act(async () => {});
    return repository;
  }
  const withFlight = () =>
    trip({
      id: 'a',
      start: day(10),
      flights: [{ id: 'f', from: 'IST', to: 'HND', date: day(10) }],
    });

  it('adds the airline, times, terminal and gate, and shows them on the row', async () => {
    const repository = await openTrip(withFlight());
    fireEvent.click(screen.getByRole('button', { name: /IST → HND için seçenekler/ }));
    fireEvent.click(screen.getByRole('button', { name: m.flight.details }));
    const form = screen.getByRole('form', { name: 'IST → HND ayrıntıları' });
    const set = (name: string, value: string) =>
      fireEvent.change(within(form).getByLabelText(name), { target: { value } });
    set(m.trips.flightNumber, 'tk 52');
    set(m.flight.airline, 'Türk Hava Yolları');
    set(m.flight.departTime, '01:55');
    set(m.flight.arriveTime, '19:15');
    set(m.flight.terminal, '3');
    set(m.flight.gate, 'B12');
    await act(async () => {
      fireEvent.click(within(form).getByRole('button', { name: m.trips.save }));
    });
    expect(repository.upsert).toHaveBeenLastCalledWith(
      expect.objectContaining({
        flights: [
          {
            id: 'f',
            from: 'IST',
            to: 'HND',
            date: day(10),
            flightNumber: 'TK52',
            airline: 'Türk Hava Yolları',
            departTime: '01:55',
            arriveTime: '19:15',
            terminal: '3',
            gate: 'B12',
          },
        ],
      }),
    );
    expect(screen.queryByRole('form', { name: 'IST → HND ayrıntıları' })).not.toBeInTheDocument();
    expect(
      screen.getByText('Türk Hava Yolları · 01:55 → 19:15 · Terminal 3 · Kapı B12'),
    ).toBeInTheDocument();
  });

  it('refuses a flight number the trip would drop, instead of losing the flight', async () => {
    const repository = await openTrip(withFlight());
    fireEvent.click(screen.getByRole('button', { name: /IST → HND için seçenekler/ }));
    fireEvent.click(screen.getByRole('button', { name: m.flight.details }));
    const form = screen.getByRole('form', { name: 'IST → HND ayrıntıları' });
    fireEvent.change(within(form).getByLabelText(m.trips.flightNumber), {
      target: { value: 'TK-52' },
    });
    await act(async () => {
      fireEvent.click(within(form).getByRole('button', { name: m.trips.save }));
    });
    expect(within(form).getByRole('alert')).toHaveTextContent(m.flight.badNumber);
    expect(repository.upsert).not.toHaveBeenCalled();
  });
});
