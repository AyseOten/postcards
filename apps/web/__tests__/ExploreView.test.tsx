import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { CountryRating, TravelList } from '@postcards/core';
import type { ListsRepository, RatingsRepository } from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { ExploreView } from '../components/explore/ExploreView';

const m = getMessages('tr');

const listsRepo = (lists: TravelList[]): ListsRepository => ({
  list: async () => lists,
  upsert: async () => {},
  remove: async () => {},
});
const ratingsRepo = (ratings: CountryRating[]): RatingsRepository => ({
  list: async () => ratings,
  upsert: async () => {},
  remove: async () => {},
});
const list = (countryCode: string, items: number, updatedAt: string): TravelList => ({
  id: `${countryCode}-buy`,
  countryCode,
  kind: 'buy',
  items: Array.from({ length: items }, (_, i) => ({ id: `${i}`, name: `Madde ${i}`, done: false })),
  createdAt: updatedAt,
  updatedAt,
});

async function open(lists: TravelList[] = [], ratings: CountryRating[] = []) {
  render(<ExploreView lists={listsRepo(lists)} ratings={ratingsRepo(ratings)} />);
  await act(async () => {});
}

describe('Explore tab (Phase 2 spec §5.6)', () => {
  it('finds a country in any language and links to its page', async () => {
    await open();
    fireEvent.change(screen.getByRole('searchbox', { name: m.explore.search }), {
      target: { value: 'japan' },
    });
    const search = screen.getByRole('region', { name: m.explore.search });
    expect(within(search).getByRole('link', { name: /Japonya/ })).toHaveAttribute(
      'href',
      '/tr/explore/jp',
    );
  });

  it('says so when nothing matches', async () => {
    await open();
    fireEvent.change(screen.getByRole('searchbox', { name: m.explore.search }), {
      target: { value: 'atlantis' },
    });
    expect(screen.getByText(m.explore.noResults)).toBeInTheDocument();
  });

  it('suggests countries to start with when there are no lists yet', async () => {
    await open();
    const mine = screen.getByRole('region', { name: m.explore.mine });
    expect(within(mine).getByText(m.explore.mineEmpty)).toBeInTheDocument();
    expect(within(mine).getByRole('link', { name: /İtalya/ })).toHaveAttribute(
      'href',
      '/tr/explore/it',
    );
  });

  it('lists my countries, most recently changed first, with counts', async () => {
    await open(
      [list('JP', 3, '2026-12-01T00:00:00.000Z'), list('IT', 0, '2026-12-06T00:00:00.000Z')],
      [{ countryCode: 'ES', scores: { food: 5 }, updatedAt: '2026-12-05T00:00:00.000Z' }],
    );
    const links = within(screen.getByRole('region', { name: m.explore.mine })).getAllByRole('link');
    // Italy's list is empty, so it is not "mine" yet.
    expect(links.map((a) => a.textContent)).toEqual([
      'İspanya' + m.explore.rated,
      'Japonya1 liste · 3 madde',
    ]);
  });
});
