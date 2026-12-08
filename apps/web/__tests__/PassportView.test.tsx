import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { CountryCode, CountryMark } from '@postcards/core';
import type { MarksRepository } from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { PassportView } from '../components/passport/PassportView';

const m = getMessages('tr');
const mark = (
  countryCode: string,
  status: CountryMark['status'],
  createdAt: string,
  extra: Partial<CountryMark> = {},
): CountryMark => ({ countryCode, status, createdAt, ...extra });

function repo(initial: CountryMark[]) {
  const stored = new Map(initial.map((x) => [x.countryCode, x]));
  const repository: MarksRepository = {
    list: jest.fn(async () => [...stored.values()]),
    upsert: jest.fn(async (x: CountryMark) => void stored.set(x.countryCode, x)),
    remove: jest.fn(async (code: CountryCode) => void stored.delete(code)),
  };
  return repository;
}

async function renderPassport(marks: CountryMark[]) {
  const repository = repo(marks);
  render(<PassportView repository={repository} />);
  await act(async () => {});
  return repository;
}

const stamps = () => within(screen.getByRole('region', { name: new RegExp(m.passport.stamps) }));

describe('Pasaport tab (SPEC.md §5.5)', () => {
  it('shows one stamp per visited or lived country, newest first, with its first-visit year', async () => {
    await renderPassport([
      mark('FR', 'visited', '2024-01-01T00:00:00.000Z', { firstVisitYear: 2015 }),
      mark('JP', 'lived', '2025-01-01T00:00:00.000Z'),
      mark('IS', 'wishlist', '2025-06-01T00:00:00.000Z'),
    ]);
    const list = stamps().getAllByRole('button', { name: /^(Japonya|Fransa|İzlanda)/ });
    // The year is the first-visit year; without one, none is shown (ADR 0025).
    expect(list.map((b) => b.getAttribute('aria-label'))).toEqual(['Japonya', 'Fransa, 2015']);
  });

  it('opens the country detail from a stamp', async () => {
    await renderPassport([mark('JP', 'lived', '2025-01-01T00:00:00.000Z')]);
    fireEvent.click(stamps().getByRole('button', { name: 'Japonya' }));
    expect(screen.getByRole('dialog', { name: 'Japonya' })).toBeInTheDocument();
  });

  it('filters stamps by continent', async () => {
    await renderPassport([
      mark('FR', 'visited', '2024-01-01T00:00:00.000Z'),
      mark('JP', 'visited', '2025-01-01T00:00:00.000Z'),
    ]);
    fireEvent.click(stamps().getByRole('button', { name: `${m.continents.EU} 1` }));
    expect(stamps().getByRole('button', { name: 'Fransa' })).toBeInTheDocument();
    expect(stamps().queryByRole('button', { name: 'Japonya' })).not.toBeInTheDocument();
  });

  it('shows ten stamps first, then all of them on "Tüm damgaları göster"', async () => {
    const codes = ['TR', 'FR', 'DE', 'IT', 'ES', 'PT', 'GR', 'NL', 'BE', 'AT', 'CH', 'JP'];
    await renderPassport(
      codes.map((code, i) => mark(code, 'visited', `2024-01-${String(i + 10)}T00:00:00.000Z`)),
    );
    const all = () => stamps().getAllByRole('button', { name: /^(?!Tümü|Avrupa|Asya)/ });
    const toggle = stamps().getByRole('button', {
      name: m.passport.showAll.replace('{count}', '12'),
    });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(stamps().queryByRole('button', { name: 'Türkiye' })).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(stamps().getByRole('button', { name: 'Türkiye' })).toBeInTheDocument();
    expect(stamps().getByRole('button', { name: m.passport.showLess })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(all().length).toBeGreaterThan(12);
  });

  it('shows wishlist countries as locked stamps, and the native name on earned ones', async () => {
    await renderPassport([
      mark('IT', 'visited', '2024-01-01T00:00:00.000Z', { firstVisitYear: 2019 }),
      mark('IS', 'wishlist', '2025-01-01T00:00:00.000Z'),
    ]);
    const italy = stamps().getByRole('button', { name: 'İtalya, 2019' });
    expect(italy).toHaveTextContent('ITALIA');
    // Album card (2026-12-08 design): the year on the card, the status under it.
    expect(italy).toHaveTextContent('2019');
    expect(italy).toHaveTextContent(/Gittim$/);
    fireEvent.click(stamps().getByRole('button', { name: /^Kilitli/ }));
    expect(stamps().getByText(/1 ülkenin pulu seni bekliyor/)).toBeInTheDocument();
    expect(
      stamps()
        .getByRole('button', { name: /İzlanda/ })
        .querySelector('[data-state]'),
    ).toHaveAttribute('data-state', 'unvisited');
  });

  it('gives Antarctica a polar stamp without counting it as a country', async () => {
    await renderPassport([mark('AQ', 'visited', '2025-01-01T00:00:00.000Z')]);
    expect(screen.getByText(m.passport.polar)).toBeInTheDocument();
    const cover = screen.getByRole('region', { name: m.passport.title });
    expect(within(cover).getByText(m.stats.countries).nextSibling).toHaveTextContent('0');
    // Only the polar stamp: no ordinary postage stamp for Antarctica.
    expect(stamps().queryByRole('button', { name: /^Antarktika/ })).not.toBeInTheDocument();
  });

  it('lists collections with progress, completed ones first, and missing flags', async () => {
    await renderPassport(
      ['TR', 'FR', 'DE', 'IT', 'ES'].map((code, i) =>
        mark(code, 'visited', `2024-0${i + 1}-01T00:00:00.000Z`),
      ),
    );
    const collections = within(screen.getByRole('region', { name: m.passport.collections }));
    // The first item of the collections list is the completed "first 5".
    const first = collections.getAllByRole('list')[0]?.firstElementChild as HTMLElement;
    expect(first).toHaveTextContent(m.collections['first-5']);
    expect(first).toHaveTextContent(/tamamlandı/);
    // The short list shows the latest completed and the two closest; "Tüm koleksiyonlar" the rest.
    expect(collections.queryByText(m.collections.schengen)).not.toBeInTheDocument();
    fireEvent.click(collections.getByRole('button', { name: /Tüm koleksiyonlar/ }));
    const schengen = collections.getByText(m.collections.schengen).closest('li') as HTMLElement;
    expect(schengen).toHaveTextContent('4/29');
    expect(within(schengen).getByText(m.passport.missing)).toBeInTheDocument();
    // Three named chips (2026-12-08 design), then the rest as a count.
    expect(within(schengen).getByText('+22')).toBeInTheDocument();
  });

  it('shows an empty state that leads to the map', async () => {
    await renderPassport([]);
    expect(screen.getByText(m.passport.emptyStamps)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: m.passport.toMap })).toHaveAttribute('href', '/tr');
  });

  it('draws the country outline on its stamp, and the flag for a tiny place', async () => {
    render(
      <PassportView
        outlines={['JP']}
        repository={repo([
          mark('JP', 'visited', '2026-01-01T00:00:00.000Z'),
          mark('MC', 'visited', '2026-01-02T00:00:00.000Z'),
        ])}
      />,
    );
    await act(async () => {});
    const japan = stamps().getByRole('button', { name: /Japonya/ });
    const outline = japan.querySelector<HTMLElement>('[style*="--shape"]');
    expect(outline?.style.getPropertyValue('--shape')).toBe('url(/api/stamp/jp)');
    const monaco = stamps().getByRole('button', { name: /Monako/ });
    expect(monaco.querySelector('[style*="--shape"]')).toBeNull();
  });
});

describe('Favorilerin (Phase 2 spec §5.2)', () => {
  const ratings = (list: { countryCode: string; scores: Record<string, number> }[]) => ({
    list: async () => list.map((r) => ({ ...r, updatedAt: '2026-12-01T00:00:00.000Z' })),
    upsert: async () => {},
    remove: async () => {},
  });

  it('shows the best-rated country per category, linked to its page', async () => {
    render(
      <PassportView
        repository={repo([mark('JP', 'visited', '2025-01-01T00:00:00.000Z')])}
        ratingsRepo={ratings([{ countryCode: 'JP', scores: { shopping: 5, budget: 2 } }])}
      />,
    );
    await act(async () => {});
    const section = screen.getByRole('region', { name: m.favourites.title });
    const link = within(section).getByRole('link', { name: /Alışveriş/ });
    expect(link).toHaveTextContent('Japonya');
    expect(link).toHaveTextContent('5/5');
    expect(link).toHaveAttribute('href', '/tr/explore/jp');
    // A 2 is not a favourite.
    expect(within(section).queryByText(m.ratings.categories.budget)).not.toBeInTheDocument();
  });

  it('is hidden until there is a favourite', async () => {
    render(<PassportView repository={repo([])} ratingsRepo={ratings([])} />);
    await act(async () => {});
    expect(screen.queryByRole('region', { name: m.favourites.title })).not.toBeInTheDocument();
  });
});
