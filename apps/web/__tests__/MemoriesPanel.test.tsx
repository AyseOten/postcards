import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { CountryCode, CountryMark, Postcard, Trip } from '@postcards/core';
import type {
  MarksRepository,
  PostcardsRepository,
  RatingsRepository,
  TripsRepository,
} from '@postcards/data';
import { format, getMessages } from '@postcards/i18n';
import { CountryPage } from '../components/explore/CountryPage';
import { setAnalyticsSink, type AnalyticsEvent } from '../lib/analytics';

const m = getMessages('tr');
const mark = (status: CountryMark['status'], extra = {}): CountryMark => ({
  countryCode: 'JP',
  status,
  createdAt: '2026-03-01T00:00:00.000Z',
  ...extra,
});
const memory = (extra: Partial<Postcard> = {}): Postcard => ({
  id: 'm1',
  countryCode: 'JP',
  date: '2024-04',
  text: 'Kyoto’da tapınaklar',
  createdAt: '2026-03-01T00:00:00.000Z',
  updatedAt: '2026-03-01T00:00:00.000Z',
  ...extra,
});

function marksRepo(initial: CountryMark[]) {
  const stored = new Map(initial.map((x) => [x.countryCode, x]));
  const repository: MarksRepository = {
    list: jest.fn(async () => [...stored.values()]),
    upsert: jest.fn(async (x: CountryMark) => void stored.set(x.countryCode, x)),
    remove: jest.fn(async (code: CountryCode) => void stored.delete(code)),
  };
  return repository;
}

const ratingsRepo: RatingsRepository = {
  list: async () => [],
  upsert: async () => {},
  remove: async () => {},
};

function postcardsRepo(initial: Postcard[] = []) {
  const stored = new Map(initial.map((p) => [p.id, p]));
  const repository: PostcardsRepository & { stored: typeof stored } = {
    stored,
    list: jest.fn(async () => [...stored.values()]),
    upsert: jest.fn(async (p: Postcard) => void stored.set(p.id, p)),
    remove: jest.fn(async (id: string) => void stored.delete(id)),
    isStored: async (id: string) => stored.has(id),
  };
  return repository;
}

const tripOf = (id: string, title: string, extra: Partial<Trip> = {}): Trip => ({
  id,
  title,
  stops: [{ id: `${id}-s`, countryCode: 'JP' }],
  flights: [],
  expenses: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});

function tripsRepo(list: Trip[] = []): TripsRepository {
  return {
    list: async () => list,
    upsert: async () => {},
    remove: async () => {},
  } as unknown as TripsRepository;
}

async function open(marks: CountryMark[], postcards = postcardsRepo(), trips = tripsRepo()) {
  const markRepository = marksRepo(marks);
  render(
    <CountryPage
      code="JP"
      name="Japonya"
      marks={markRepository}
      ratings={ratingsRepo}
      postcards={postcards}
      trips={trips}
    />,
  );
  await act(async () => {});
  return { postcards, marks: markRepository };
}

const card = () => screen.getByRole('region', { name: m.memories.title });

describe('memories (Phase 2 spec §5.8)', () => {
  const events: AnalyticsEvent[] = [];
  beforeEach(() => {
    events.length = 0;
    setAnalyticsSink((event) => events.push(event));
  });
  afterEach(() => setAnalyticsSink(undefined));

  it('shows no empty memories card for a wishlist country', async () => {
    await open([mark('wishlist')]);
    expect(screen.queryByRole('region', { name: m.memories.title })).not.toBeInTheDocument();
  });

  it('shows the memories a country already has, even when it is not marked as been (2026-12-10)', async () => {
    // A memory written on an upcoming trip, or kept after unmarking, stays visible (owner: one
    // list of memories, seen from the country and from the trip).
    await open([mark('wishlist')], postcardsRepo([memory()]));
    expect(within(card()).getByText('Kyoto’da tapınaklar')).toBeInTheDocument();
  });

  it('writes a memory, starting from the first-visit year, and counts it without its content', async () => {
    const { postcards } = await open([mark('visited', { firstVisitYear: 2019 })]);
    expect(within(card()).getByText(m.memories.empty)).toBeInTheDocument();

    fireEvent.click(within(card()).getByRole('button', { name: m.memories.add }));
    const form = within(card()).getByRole('form', { name: m.memories.formTitle });
    expect(within(form).getByRole('combobox', { name: m.memories.year })).toHaveValue('2019');
    fireEvent.change(within(form).getByRole('textbox', { name: /Yazı/ }), {
      target: { value: 'Tapınaklar, matcha.\nÇok güzeldi.' },
    });
    fireEvent.change(within(form).getByRole('textbox', { name: /Kimlerle/ }), {
      target: { value: 'Elif, Can, elif' },
    });
    fireEvent.change(within(form).getByRole('textbox', { name: /Nereler/ }), {
      target: { value: 'Kyoto, Nara' },
    });
    await act(async () => {
      fireEvent.click(within(form).getByRole('button', { name: m.memories.save }));
    });

    expect(postcards.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        countryCode: 'JP',
        date: '2019',
        text: 'Tapınaklar, matcha.\nÇok güzeldi.',
        companions: ['Elif', 'Can'],
        places: 'Kyoto, Nara',
      }),
    );
    expect(within(card()).queryByRole('form')).not.toBeInTheDocument();
    expect(within(card()).getByText('Elif, Can')).toBeInTheDocument();
    expect(within(card()).getByText('2019')).toBeInTheDocument();
    expect(events).toEqual([{ name: 'memory_added' }]);
  });

  it('lists memories newest first, with the month written out', async () => {
    await open(
      [mark('lived')],
      postcardsRepo([memory(), memory({ id: 'm2', date: '2025', text: 'İkinci gidiş' })]),
    );
    const items = within(card()).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('2025');
    expect(items[1]).toHaveTextContent('Nisan 2024');
  });

  it('edits a memory, and deletes it with undo', async () => {
    const { postcards } = await open([mark('visited')], postcardsRepo([memory()]));
    const options = new RegExp(m.memories.actions.replace('{memory}', 'Nisan 2024'));

    fireEvent.click(within(card()).getByRole('button', { name: options }));
    fireEvent.click(within(card()).getByRole('button', { name: m.memories.edit }));
    const form = within(card()).getByRole('form', { name: m.memories.editTitle });
    expect(within(form).getByRole('combobox', { name: m.memories.month })).toHaveValue('04');
    fireEvent.change(within(form).getByRole('textbox', { name: /Yazı/ }), {
      target: { value: 'Fushimi Inari' },
    });
    await act(async () => {
      fireEvent.click(within(form).getByRole('button', { name: m.memories.save }));
    });
    expect(postcards.stored.get('m1')).toMatchObject({ id: 'm1', text: 'Fushimi Inari' });

    fireEvent.click(within(card()).getByRole('button', { name: options }));
    await act(async () => {
      fireEvent.click(within(card()).getByRole('button', { name: m.memories.remove }));
    });
    expect(postcards.remove).toHaveBeenCalledWith('m1');
    expect(within(card()).queryByText('Fushimi Inari')).not.toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.map.undo }));
    });
    expect(within(card()).getByText('Fushimi Inari')).toBeInTheDocument();
    expect(events).toEqual([]);
  });

  it('shortens a long memory until "Devamını oku"', async () => {
    const text = Array.from({ length: 9 }, (_, i) => `Gün ${i + 1}`).join('\n');
    await open([mark('visited')], postcardsRepo([memory({ text })]));
    const more = within(card()).getByRole('button', { name: m.memories.more });
    expect(more).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(more);
    expect(within(card()).getByRole('button', { name: m.memories.less })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('does not save a text over 2,000 characters, and says why', async () => {
    const { postcards } = await open([mark('visited')]);
    fireEvent.click(within(card()).getByRole('button', { name: m.memories.add }));
    const form = within(card()).getByRole('form', { name: m.memories.formTitle });
    fireEvent.change(within(form).getByRole('textbox', { name: /Yazı/ }), {
      target: { value: 'a'.repeat(2001) },
    });
    expect(within(form).getByRole('button', { name: m.memories.save })).toBeDisabled();
    expect(within(form).getByRole('alert')).toHaveTextContent(/2000/);
    expect(postcards.upsert).not.toHaveBeenCalled();
  });

  it('says so when a memory cannot be saved', async () => {
    const postcards = postcardsRepo();
    postcards.upsert = jest.fn(async () => {
      throw new Error('QuotaExceededError');
    });
    await open([mark('visited')], postcards);
    fireEvent.click(within(card()).getByRole('button', { name: m.memories.add }));
    const form = within(card()).getByRole('form', { name: m.memories.formTitle });
    fireEvent.change(within(form).getByRole('textbox', { name: /Yazı/ }), {
      target: { value: 'Kyoto' },
    });
    await act(async () => {
      fireEvent.click(within(form).getByRole('button', { name: m.memories.save }));
    });
    expect(within(card()).getByText(m.memories.saveFailed)).toBeInTheDocument();
    expect(within(card()).getByRole('form')).toBeInTheDocument();
    expect(events).toEqual([]);
  });
});

describe('memories are written in trips (2026-12-10)', () => {
  it('"Anı ekle" opens the one trip of the country with its memory form', async () => {
    await open([mark('visited')], postcardsRepo(), tripsRepo([tripOf('t1', 'Japonya')]));
    expect(within(card()).getByRole('link', { name: m.memories.add })).toHaveAttribute(
      'href',
      '/tr/trips/t1?memory=new#trip-memories',
    );
  });

  it('asks which trip when there are several, leaving out upcoming ones', async () => {
    await open(
      [mark('visited')],
      postcardsRepo(),
      tripsRepo([
        tripOf('t1', 'Japonya'),
        tripOf('t2', 'Sakura 2024', { start: '2024-04-01', end: '2024-04-10' }),
        tripOf('t3', 'Kış 2099', { start: '2099-01-01' }),
      ]),
    );
    fireEvent.click(within(card()).getByRole('button', { name: m.memories.add }));
    const which = screen.getByRole('navigation', { name: m.memories.whichTrip });
    expect(within(which).getByRole('link', { name: 'Sakura 2024' })).toHaveAttribute(
      'href',
      '/tr/trips/t2?memory=new#trip-memories',
    );
    expect(within(which).getByRole('link', { name: 'Japonya' })).toBeInTheDocument();
    expect(within(which).queryByRole('link', { name: 'Kış 2099' })).toBeNull();
  });

  it('shows under each memory the trip it belongs to', async () => {
    await open(
      [mark('visited')],
      postcardsRepo([memory({ date: '2024-04' })]),
      tripsRepo([
        tripOf('t1', 'Japonya'),
        tripOf('t2', 'Sakura 2024', { start: '2024-04-01', end: '2024-04-10' }),
      ]),
    );
    expect(
      within(card()).getByRole('link', {
        name: format(m.memories.fromTrip, { trip: 'Sakura 2024' }),
      }),
    ).toHaveAttribute('href', '/tr/trips/t2');
  });
});
