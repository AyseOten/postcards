import { act, fireEvent, render, screen } from '@testing-library/react';
import { parseListShare, type TravelList } from '@postcards/core';
import type { ListsRepository } from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { ListsPanel } from '../components/explore/ListsPanel';
import { tripsRepository } from '../lib/repositories';

const push = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const m = getMessages('tr');

/** ListsPanel with a working in-memory store, re-rendered after each save like the page. */
function setup(initial: TravelList[] = []) {
  let lists = initial;
  const saved: TravelList[] = [];
  const repository: Pick<ListsRepository, 'upsert'> = {
    upsert: jest.fn(async (list: TravelList) => {
      saved.push(list);
    }),
  };
  const onSave = async (list: TravelList) => {
    await repository.upsert(list);
    lists = lists.some((l) => l.id === list.id)
      ? lists.map((l) => (l.id === list.id ? list : l))
      : [...lists, list];
    view.rerender(panel());
    return true;
  };
  const onRemove = async (id: string) => {
    lists = lists.filter((l) => l.id !== id);
    view.rerender(panel());
    return true;
  };
  const panel = () => <ListsPanel code="BT" lists={lists} onSave={onSave} onRemove={onRemove} />;
  const view = render(panel());
  return { current: () => lists, saved };
}

const buy = (names: string[]): TravelList => ({
  id: 'l1',
  countryCode: 'BT',
  kind: 'buy',
  items: names.map((name, i) => ({ id: `i${i}`, name, done: false })),
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
});

async function type(text: string) {
  const input = screen.getByRole('textbox', { name: /Alınacaklar listesine ekle/ });
  fireEvent.change(input, { target: { value: text } });
  await act(async () => {
    fireEvent.submit(input.closest('form') as HTMLFormElement);
  });
}

/** Item names in screen order, read from their done ticks ("Aldım: Matcha"). */
const names = () =>
  screen
    .getAllByRole('checkbox')
    .map((box) => box.getAttribute('aria-label')?.replace('Aldım: ', ''));

describe('lists on the country page (Phase 2 spec §5.3)', () => {
  it('starts empty and creates the list with the first item', async () => {
    const store = setup();
    expect(screen.getByText(m.lists.empty)).toBeInTheDocument();
    await type('Shiseido güneş kremi');
    expect(store.current()).toEqual([
      expect.objectContaining({
        countryCode: 'BT',
        kind: 'buy',
        items: [expect.objectContaining({ name: 'Shiseido güneş kremi', done: false })],
      }),
    ]);
    expect(screen.getByRole('textbox', { name: /Alınacaklar/ })).toHaveValue('');
  });

  it('shows one list at a time, with counts on the switches', async () => {
    setup([buy(['Matcha', 'Yuzu'])]);
    // Rows with icons and the design's names (2026-12-10).
    expect(screen.getByRole('button', { name: /^Alışveriş & alınacaklar/ })).toHaveTextContent('2');
    fireEvent.click(screen.getByRole('button', { name: m.lists.sections.eat }));
    expect(screen.getByRole('button', { name: m.lists.sections.eat })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText(m.lists.empty)).toBeInTheDocument();
  });

  it('ticks an item as done', async () => {
    const store = setup([buy(['Matcha'])]);
    await act(async () => {
      fireEvent.click(screen.getByRole('checkbox', { name: 'Aldım: Matcha' }));
    });
    expect(store.current()[0]?.items[0]?.done).toBe(true);
  });

  it('moves, edits and deletes from the row options; delete can be undone', async () => {
    const store = setup([buy(['Matcha', 'Yuzu', 'Onigiri'])]);
    fireEvent.click(screen.getByRole('button', { name: 'Yuzu için seçenekler' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.lists.up }));
    });
    expect(names()).toEqual(['Yuzu', 'Matcha', 'Onigiri']);

    fireEvent.click(screen.getByRole('button', { name: 'Matcha için seçenekler' }));
    fireEvent.click(screen.getByRole('button', { name: m.lists.edit }));
    fireEvent.change(screen.getByRole('textbox', { name: m.lists.note }), {
      target: { value: "Don Quijote'de ucuz" },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.lists.save }));
    });
    expect(store.current()[0]?.items[1]).toEqual(
      expect.objectContaining({ name: 'Matcha', note: "Don Quijote'de ucuz" }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Onigiri için seçenekler' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.lists.remove }));
    });
    expect(names()).toEqual(['Yuzu', 'Matcha']);
    expect(screen.getByText('Onigiri silindi')).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.map.undo }));
    });
    expect(store.current()[0]?.items.map((i) => i.name)).toEqual(['Yuzu', 'Matcha', 'Onigiri']);
  });

  it('"Metinden ekle" turns a caption into items, skipping ones already there', async () => {
    const store = setup([buy(['Matcha KitKat'])]);
    fireEvent.click(screen.getByRole('button', { name: m.lists.fromText.open }));
    fireEvent.change(screen.getByRole('textbox', { name: m.lists.fromText.title }), {
      target: { value: '1. Shiseido güneş kremi\n2) Onitsuka Tiger\n• matcha kitkat\n#japonya' },
    });
    // The preview: every line found, each with a tick to leave it out.
    fireEvent.click(screen.getByRole('checkbox', { name: 'Onitsuka Tiger' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '2 maddeyi ekle' }));
    });
    expect(store.current()[0]?.items.map((i) => i.name)).toEqual([
      'Matcha KitKat',
      'Shiseido güneş kremi',
    ]);
    expect(screen.getByText('1 madde eklendi · 1 madde zaten vardı')).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.map.undo }));
    });
    expect(store.current()[0]?.items.map((i) => i.name)).toEqual(['Matcha KitKat']);
  });

  it('stops adding at 50 items and says why', () => {
    setup([buy(Array.from({ length: 50 }, (_, i) => `Madde ${i}`))]);
    expect(screen.getByRole('textbox', { name: /Alınacaklar/ })).toBeDisabled();
    expect(screen.getByText('Bu liste dolu: en fazla 50 madde.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.lists.fromText.open })).not.toBeInTheDocument();
  });
});

const route = (stops: [string, number?][]): TravelList => ({
  id: 'r1',
  countryCode: 'BT',
  kind: 'route',
  title: 'Kansai',
  items: stops.map(([name, days], i) => ({
    id: `s${i}`,
    name,
    ...(days ? { days } : {}),
    done: false,
  })),
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
});

describe('routes (Phase 2 spec §5.3a)', () => {
  it('creates a named route and adds stops with days, adding up the days', async () => {
    const store = setup();
    fireEvent.click(screen.getByRole('button', { name: m.routes.tab }));
    expect(screen.getByText(m.routes.empty)).toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox', { name: m.routes.newTitle }), {
      target: { value: 'Kansai' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Oluştur/ }));
    });
    const article = screen.getByRole('article', { name: 'Kansai' });
    expect(article).toHaveTextContent(m.routes.noStops);

    for (const [name, days] of [
      ['Osaka', '2'],
      ['Kyoto', '3'],
    ] as const) {
      fireEvent.change(screen.getByRole('textbox', { name: 'Kansai rotasına durak ekle' }), {
        target: { value: name },
      });
      fireEvent.change(screen.getByRole('combobox', { name: m.routes.days }), {
        target: { value: days },
      });
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /^\+?\s*Ekle$/ }));
      });
    }
    expect(screen.getByRole('article', { name: 'Kansai' })).toHaveTextContent('2 durak · 5 gün');
    expect(store.current()[0]?.items.map((i) => [i.name, i.days])).toEqual([
      ['Osaka', 2],
      ['Kyoto', 3],
    ]);
  });

  it('turns a route idea into a dated trip and opens it, keeping the idea (2026-12-09)', async () => {
    setup([
      route([
        ['Osaka', 2],
        ['Kyoto', 3],
      ]),
    ]);
    fireEvent.click(screen.getByRole('button', { name: /Rota fikirleri/ }));
    fireEvent.click(screen.getByRole('button', { name: m.routes.toTrip }));
    fireEvent.change(screen.getByLabelText(m.routes.toTripStart), {
      target: { value: '2027-04-01' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.routes.toTripCreate }));
    });
    const [trip] = await tripsRepository.list();
    expect(trip?.stops.map((s) => [s.place, s.arrival, s.departure])).toEqual([
      ['Osaka', '2027-04-01', '2027-04-03'],
      ['Kyoto', '2027-04-03', '2027-04-06'],
    ]);
    expect(push).toHaveBeenCalledWith(`/tr/trips/${trip?.id}`);
    expect(screen.getAllByRole('article').length).toBeGreaterThan(0);
  });

  it('moves and deletes a stop; delete can be undone', async () => {
    const store = setup([
      route([
        ['Osaka', 2],
        ['Nara', 1],
        ['Kyoto', 3],
      ]),
    ]);
    fireEvent.click(screen.getByRole('button', { name: /Rota fikirleri/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Kyoto için seçenekler' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.lists.up }));
    });
    expect(store.current()[0]?.items.map((i) => i.name)).toEqual(['Osaka', 'Kyoto', 'Nara']);
    fireEvent.click(screen.getByRole('button', { name: 'Nara için seçenekler' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.lists.remove }));
    });
    expect(screen.getByRole('article', { name: 'Kansai' })).toHaveTextContent('2 durak · 5 gün');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.map.undo }));
    });
    expect(store.current()[0]?.items.map((i) => i.name)).toEqual(['Osaka', 'Kyoto', 'Nara']);
  });

  it('deletes a whole route, and undo brings it back', async () => {
    const store = setup([route([['Osaka', 2]])]);
    fireEvent.click(screen.getByRole('button', { name: /Rota fikirleri/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Kansai için seçenekler' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.routes.removeRoute }));
    });
    expect(store.current()).toEqual([]);
    expect(screen.getByText('Kansai silindi')).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.map.undo }));
    });
    expect(store.current()).toEqual([expect.objectContaining({ id: 'r1', title: 'Kansai' })]);
  });
});

describe('sharing a list (Phase 2 spec §5.4)', () => {
  it('builds a link that carries the list but not the ticks', async () => {
    setup([buy(['Matcha', 'Yuzu'])]);
    fireEvent.click(screen.getByRole('button', { name: m.share_list.open }));
    expect(screen.getByText(m.share_list.privacy)).toBeInTheDocument();
    fireEvent.change(screen.getByRole('textbox', { name: m.share_list.nickname }), {
      target: { value: 'Ayşe' },
    });
    fireEvent.click(screen.getByRole('button', { name: m.share_list.create }));
    const link = (screen.getByRole('textbox', { name: m.share_list.link }) as HTMLInputElement)
      .value;
    expect(link).toMatch(/^http:\/\/localhost\/l\?v=1&d=[A-Za-z0-9_-]+$/);
    const parsed = parseListShare(Object.fromEntries(new URL(link).searchParams));
    expect(parsed).toEqual({
      ok: true,
      list: {
        nickname: 'Ayşe',
        countryCode: 'BT',
        kind: 'buy',
        items: [{ name: 'Matcha' }, { name: 'Yuzu' }],
      },
    });
  });

  it('has no share button for an empty list', () => {
    setup();
    expect(screen.queryByRole('button', { name: m.share_list.open })).not.toBeInTheDocument();
  });

  it('opens the card dialog from the share panel', async () => {
    setup([buy(['Matcha'])]);
    fireEvent.click(screen.getByRole('button', { name: m.share_list.open }));
    fireEvent.click(screen.getByRole('button', { name: m.list_card.open }));
    const dialog = screen.getByRole('dialog', { name: m.share.title });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText(m.list_card.privacy)).toBeInTheDocument();
    await act(async () => {});
  });
});
