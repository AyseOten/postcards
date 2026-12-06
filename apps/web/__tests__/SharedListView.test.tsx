import { act, fireEvent, render, screen } from '@testing-library/react';
import type { SharedList, TravelList } from '@postcards/core';
import type { ListsRepository } from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { SharedListView } from '../components/explore/SharedListView';

const m = getMessages('tr');

function repo(initial: TravelList[] = []) {
  const stored = new Map(initial.map((l) => [l.id, l]));
  const repository: ListsRepository & { all: () => TravelList[] } = {
    all: () => [...stored.values()],
    list: async () => [...stored.values()],
    upsert: async (list) => void stored.set(list.id, list),
    remove: async (id) => void stored.delete(id),
  };
  return repository;
}

const shared: SharedList = {
  nickname: 'Ayşe',
  countryCode: 'JP',
  kind: 'buy',
  items: [{ name: 'Shiseido güneş kremi', note: "Don Quijote'de ucuz" }, { name: 'Matcha KitKat' }],
};

async function open(list: SharedList, repository = repo()) {
  render(<SharedListView shared={list} repository={repository} />);
  await act(async () => {});
  return repository;
}

describe('a shared list (Phase 2 spec §5.4)', () => {
  it('shows who shared it, the country, the list and its items, and changes nothing', async () => {
    const repository = await open(shared);
    expect(screen.getByText('Ayşe paylaştı')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Japonya · Alınacaklar' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Matcha KitKat')).toBeInTheDocument();
    expect(repository.all()).toEqual([]);
  });

  it('"Listeme ekle" copies the items, skipping ones I already have, and can be undone', async () => {
    const mine: TravelList = {
      id: 'mine',
      countryCode: 'JP',
      kind: 'buy',
      items: [{ id: 'x', name: 'matcha kitkat', done: true }],
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };
    const repository = await open(shared, repo([mine]));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Listeme ekle/ }));
    });
    expect(repository.all()[0]?.items.map((i) => [i.name, i.done])).toEqual([
      ['matcha kitkat', true],
      ['Shiseido güneş kremi', false],
    ]);
    expect(screen.getByText('1 madde listene eklendi')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: m.shared_list.openMine })).toHaveAttribute(
      'href',
      '/tr/explore/jp',
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.map.undo }));
    });
    expect(repository.all()[0]?.items.map((i) => i.name)).toEqual(['matcha kitkat']);
  });

  it('says so when every item is already in my list', async () => {
    const mine: TravelList = {
      id: 'mine',
      countryCode: 'JP',
      kind: 'buy',
      items: [
        { id: 'a', name: 'Shiseido güneş kremi', done: false },
        { id: 'b', name: 'Matcha KitKat', done: false },
      ],
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };
    await open(shared, repo([mine]));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Listeme ekle/ }));
    });
    expect(screen.getByText(m.shared_list.allThere)).toBeInTheDocument();
  });

  it('copies a shared route as a new route of mine', async () => {
    const repository = await open({
      nickname: '',
      countryCode: 'ES',
      kind: 'route',
      title: 'Endülüs',
      items: [
        { name: 'Madrid', days: 2 },
        { name: 'Sevilla', days: 3 },
      ],
    });
    expect(screen.getByText(m.shared_list.byFriend)).toBeInTheDocument();
    expect(screen.getByText('2 durak · 5 gün')).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Listeme ekle/ }));
    });
    expect(repository.all()).toEqual([
      expect.objectContaining({
        kind: 'route',
        title: 'Endülüs',
        items: [
          expect.objectContaining({ name: 'Madrid', days: 2 }),
          expect.objectContaining({ name: 'Sevilla', days: 3 }),
        ],
      }),
    ]);
    expect(screen.getByText(m.shared_list.addedRoute)).toBeInTheDocument();
  });
});
