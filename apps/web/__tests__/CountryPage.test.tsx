import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { CountryCode, CountryMark, CountryRating } from '@postcards/core';
import type { MarksRepository, RatingsRepository } from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { CountryPage } from '../components/explore/CountryPage';

const m = getMessages('tr');
const mark = (countryCode: string, status: CountryMark['status']): CountryMark => ({
  countryCode,
  status,
  createdAt: '2026-03-01T00:00:00.000Z',
});

function marksRepo(initial: CountryMark[] = []) {
  const stored = new Map(initial.map((x) => [x.countryCode, x]));
  const repository: MarksRepository = {
    list: jest.fn(async () => [...stored.values()]),
    upsert: jest.fn(async (x: CountryMark) => void stored.set(x.countryCode, x)),
    remove: jest.fn(async (code: CountryCode) => void stored.delete(code)),
  };
  return repository;
}

function ratingsRepo(initial: CountryRating[] = []) {
  const stored = new Map(initial.map((x) => [x.countryCode, x]));
  const repository: RatingsRepository & { stored: typeof stored } = {
    stored,
    list: jest.fn(async () => [...stored.values()]),
    upsert: jest.fn(async (x: CountryRating) => void stored.set(x.countryCode, x)),
    remove: jest.fn(async (code: CountryCode) => void stored.delete(code)),
  };
  return repository;
}

async function open(marks: CountryMark[], ratings: CountryRating[] = []) {
  const repos = { marks: marksRepo(marks), ratings: ratingsRepo(ratings) };
  render(<CountryPage code="JP" name="Japonya" marks={repos.marks} ratings={repos.ratings} />);
  await act(async () => {});
  return repos;
}

const group = (name: RegExp) => screen.getByRole('radiogroup', { name });

describe('country page (Phase 2 spec §5.1)', () => {
  it('shows the country, its continent and the three statuses', async () => {
    await open([mark('JP', 'visited')]);
    expect(screen.getByRole('heading', { level: 1, name: 'Japonya' })).toBeInTheDocument();
    expect(screen.getByText(m.continents.AS)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: m.status.visited })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('link', { name: m.countryPage.back })).toHaveAttribute(
      'href',
      '/tr/explore',
    );
  });

  it('marks the country from the page', async () => {
    const repos = await open([]);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.status.lived }));
    });
    expect(repos.marks.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ countryCode: 'JP', status: 'lived' }),
    );
  });
});

describe('ratings (Phase 2 spec §5.2)', () => {
  it('cannot rate a wishlist or unmarked country, and says why', async () => {
    await open([mark('JP', 'wishlist')]);
    expect(screen.getByText(m.ratings.locked)).toBeInTheDocument();
    for (const radio of within(group(/^Alışveriş/)).getAllByRole('radio')) {
      expect(radio).toBeDisabled();
    }
  });

  it('a tap sets a score and saves it', async () => {
    const repos = await open([mark('JP', 'visited')]);
    await act(async () => {
      fireEvent.click(within(group(/^Alışveriş/)).getByRole('radio', { name: '5 puan' }));
    });
    expect(repos.ratings.stored.get('JP')?.scores).toEqual({ shopping: 5 });
    expect(group(/^Alışveriş, 5 üzerinden 5$/)).toBeInTheDocument();
    expect(within(group(/^Alışveriş/)).getByRole('radio', { name: '5 puan' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(
      within(screen.getByRole('region', { name: m.ratings.title })).getByRole('status'),
    ).toHaveTextContent(m.ratings.saved);
  });

  it('tapping the current score clears it', async () => {
    const repos = await open(
      [mark('JP', 'visited')],
      [{ countryCode: 'JP', scores: { shopping: 4 }, updatedAt: '2026-12-01T00:00:00.000Z' }],
    );
    await act(async () => {
      fireEvent.click(within(group(/^Alışveriş/)).getByRole('radio', { name: '4 puan' }));
    });
    expect(repos.ratings.remove).toHaveBeenCalledWith('JP');
    expect(group(/^Alışveriş, puan verilmedi$/)).toBeInTheDocument();
  });

  it('arrow keys change the score, like any radio group', async () => {
    const repos = await open([mark('JP', 'lived')]);
    const food = group(/^Yemek/);
    await act(async () => {
      fireEvent.keyDown(food, { key: 'ArrowRight' });
    });
    await act(async () => {
      fireEvent.keyDown(food, { key: 'ArrowRight' });
    });
    expect(repos.ratings.stored.get('JP')?.scores).toEqual({ food: 2 });
    expect(within(food).getByRole('radio', { name: '2 puan' })).toHaveFocus();
  });

  it('shows four categories first; the other five open with "5 başlık daha"', async () => {
    await open([mark('JP', 'visited')]);
    expect(screen.getAllByRole('radiogroup')).toHaveLength(4);
    fireEvent.click(screen.getByRole('button', { name: '5 başlık daha' }));
    expect(screen.getAllByRole('radiogroup')).toHaveLength(9);
    expect(group(/^Güvenlik/)).toBeInTheDocument();
  });

  it('a hidden category with a score is always shown', async () => {
    await open(
      [mark('JP', 'visited')],
      [{ countryCode: 'JP', scores: { safety: 5 }, updatedAt: '2026-12-01T00:00:00.000Z' }],
    );
    expect(screen.getAllByRole('radiogroup')).toHaveLength(9);
    expect(screen.queryByRole('button', { name: '5 başlık daha' })).not.toBeInTheDocument();
  });

  it('hides the ratings of a country that is no longer visited, without deleting them', async () => {
    const repos = await open(
      [mark('JP', 'wishlist')],
      [{ countryCode: 'JP', scores: { shopping: 5 }, updatedAt: '2026-12-01T00:00:00.000Z' }],
    );
    expect(group(/^Alışveriş, puan verilmedi$/)).toBeInTheDocument();
    expect(repos.ratings.remove).not.toHaveBeenCalled();
  });
});

describe('photo and facts (ADR 0022)', () => {
  it('shows the photo credit and the short fact sheet', async () => {
    render(
      <CountryPage
        code="JP"
        name="Japonya"
        marks={marksRepo()}
        ratings={ratingsRepo()}
        facts={{
          capital: { tr: 'Tokyo', en: 'Tokyo' },
          population: 123_802_000,
          currencies: ['JPY'],
          drives: 'left',
          callingCode: '+81',
          photo: {
            url: 'https://thumb.wikimedia.org/x.jpg',
            page: 'https://commons.wikimedia.org/wiki/File:x.jpg',
            author: 'JurriaanH',
            licence: 'CC BY-SA 3.0',
            width: 1920,
            height: 1280,
          },
        }}
      />,
    );
    await act(async () => {});
    expect(
      screen.getByRole('link', { name: 'Fotoğraf: JurriaanH · CC BY-SA 3.0' }),
    ).toHaveAttribute('href', 'https://commons.wikimedia.org/wiki/File:x.jpg');
    const facts = screen.getByRole('heading', { name: m.facts.title }).parentElement as HTMLElement;
    expect(within(facts).getByText('Tokyo')).toBeInTheDocument();
    expect(within(facts).getByText(m.facts.left)).toBeInTheDocument();
    expect(within(facts).getByText('+81')).toBeInTheDocument();
    expect(within(facts).getByText(/JPY/)).toBeInTheDocument();
    expect(within(facts).getByText(/123,8/)).toBeInTheDocument();
  });

  it('shows no photo and no fact sheet when there is nothing to show', async () => {
    await open([]);
    expect(screen.queryByRole('figure')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: m.facts.title })).not.toBeInTheDocument();
  });
});
