import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { CountryMark, CountryRating, TravelList } from '@postcards/core';
import type { ListsRepository, MarksRepository, RatingsRepository } from '@postcards/data';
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
  it('shows every country as a card with its photo and name, A to Z', async () => {
    render(
      <ExploreView
        photos={{ JP: { src: 'https://example.org/jp.jpg' } }}
        lists={listsRepo([])}
        ratings={ratingsRepo([])}
      />,
    );
    await act(async () => {});
    const all = screen.getByRole('region', { name: m.explore.all });
    const links = within(all).getAllByRole('link');
    expect(links.length).toBeGreaterThan(190);
    expect(links[0]).toHaveTextContent('Afganistan');
    const japan = within(all).getByRole('link', { name: /Japonya/ });
    expect(japan).toHaveAttribute('href', '/tr/explore/jp');
    expect(japan.querySelector('img')).toHaveAttribute('src', 'https://example.org/jp.jpg');
    // No lists yet: no empty "Listelerim" card.
    expect(screen.queryByRole('region', { name: m.explore.mine })).not.toBeInTheDocument();
  });

  it('finds a country in any language and links to its page', async () => {
    await open();
    fireEvent.change(screen.getByRole('searchbox', { name: m.explore.search }), {
      target: { value: 'japan' },
    });
    const results = screen.getByRole('region', { name: m.explore.results });
    expect(within(results).getByRole('link', { name: /Japonya/ })).toHaveAttribute(
      'href',
      '/tr/explore/jp',
    );
  });

  it('filters by continent', async () => {
    await open();
    fireEvent.click(screen.getByRole('button', { name: m.continents.OC }));
    const all = screen.getByRole('region', { name: m.explore.all });
    expect(within(all).getByRole('link', { name: /Avustralya/ })).toBeInTheDocument();
    expect(within(all).queryByRole('link', { name: /Japonya/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: m.continents.OC })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('says so when nothing matches', async () => {
    await open();
    fireEvent.change(screen.getByRole('searchbox', { name: m.explore.search }), {
      target: { value: 'atlantis' },
    });
    expect(screen.getByText(m.explore.noResults)).toBeInTheDocument();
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

  it('marks a country from its card, shows the status and removes it with a second tap', async () => {
    const stored = new Map<string, CountryMark>([
      ['IT', { countryCode: 'IT', status: 'visited', createdAt: '2026-01-01T00:00:00.000Z' }],
    ]);
    const marks: MarksRepository = {
      list: async () => [...stored.values()],
      upsert: async (mark) => void stored.set(mark.countryCode, mark),
      remove: async (code) => void stored.delete(code),
    } as MarksRepository;
    render(<ExploreView lists={listsRepo([])} ratings={ratingsRepo([])} marks={marks} />);
    await act(async () => {});
    expect(screen.getByRole('button', { name: 'İtalya: Gittim, değiştir' })).toBeInTheDocument();
    // Germany is in Schengen: the card says so.
    expect(screen.getByRole('link', { name: /Almanya/ })).toHaveTextContent('Avrupa · Schengen');

    fireEvent.click(screen.getByRole('button', { name: 'Japonya: durum seç' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.status.wishlist }));
    });
    expect(stored.get('JP')?.status).toBe('wishlist');
    fireEvent.click(screen.getByRole('button', { name: /^Japonya: .*değiştir$/ }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.status.wishlist }));
    });
    expect(stored.has('JP')).toBe(false);
  });
});
