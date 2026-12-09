import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { getMapViewBox, type CountryCode, type CountryMark } from '@postcards/core';
import type { MarksRepository } from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { MapView } from '../components/map/MapView';
import { buildPlaces } from '../components/map/places';
import { WorldMap } from '../components/map/WorldMap';

const m = getMessages('tr');
const mark = (countryCode: string, status: CountryMark['status']): CountryMark => ({
  countryCode,
  status,
  createdAt: '2026-01-01T00:00:00.000Z',
});

function repo(initial: CountryMark[] = []): MarksRepository {
  const stored = new Map(initial.map((x) => [x.countryCode, x]));
  return {
    list: jest.fn(async () => [...stored.values()]),
    upsert: jest.fn(async (x: CountryMark) => void stored.set(x.countryCode, x)),
    remove: jest.fn(async (code: CountryCode) => void stored.delete(code)),
  };
}

async function renderMap(initial: CountryMark[] = []) {
  render(
    <MapView places={buildPlaces('tr')} world={getMapViewBox()} repository={repo(initial)}>
      <WorldMap />
    </MapView>,
  );
  await act(async () => {});
}

const list = () => screen.getByRole('region', { name: m.list.title });

describe('country list (SPEC.md §5.3)', () => {
  it('on phones is a sheet "Kıtalar · 2/7", open at first, that closes and opens (2026-12-09)', async () => {
    await renderMap([mark('FR', 'visited'), mark('JP', 'lived'), mark('IS', 'wishlist')]);
    const toggle = within(list()).getByRole('button', { name: 'Kıtalar · 2/7' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('groups by continent with progress; continents open and close', async () => {
    await renderMap([mark('FR', 'visited'), mark('DE', 'lived')]);
    const europe = within(list()).getByRole('button', { name: /Avrupa\s*2\/\d+/ });
    expect(europe).toHaveAttribute('aria-expanded', 'false');
    expect(within(list()).queryByRole('button', { name: /Fransa/ })).not.toBeInTheDocument();

    fireEvent.click(europe);
    expect(europe).toHaveAttribute('aria-expanded', 'true');
    expect(
      within(list()).getByRole('button', { name: 'Fransa: Gittim', pressed: true }),
    ).toBeInTheDocument();

    fireEvent.click(europe);
    expect(within(list()).queryByRole('button', { name: /Fransa/ })).not.toBeInTheDocument();
  });

  it('filters by status, with counts', async () => {
    await renderMap([mark('FR', 'visited'), mark('IS', 'wishlist')]);
    fireEvent.click(within(list()).getByRole('button', { name: `${m.status.wishlistShort} 1` }));
    const places = within(list()).getAllByRole('button', {
      name: /^(.. )?(İzlanda|Fransa|Japonya)$/,
    });
    expect(places).toHaveLength(1);
    expect(places[0]).toHaveTextContent('İzlanda');
  });

  it('searches in Turkish and English, ignoring case', async () => {
    await renderMap();
    fireEvent.change(screen.getByRole('searchbox', { name: m.list.search }), {
      target: { value: 'JAPAN' },
    });
    expect(within(list()).getByRole('button', { name: /^(.. )?Japonya$/ })).toBeInTheDocument();

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzzz' } });
    expect(within(list()).getByText(m.list.noResults)).toBeInTheDocument();
  });

  it('opens the card from the list and marks without touching the map', async () => {
    await renderMap();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'malta' } });
    fireEvent.click(within(list()).getByRole('button', { name: /^(.. )?Malta$/ }));
    expect(screen.getByRole('dialog', { name: 'Malta' })).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(
        within(screen.getByRole('dialog', { name: 'Malta' })).getByRole('button', {
          name: m.status.visited,
        }),
      );
    });
    expect(
      within(list()).getByRole('button', { name: 'Malta: Gittim', pressed: true }),
    ).toBeInTheDocument();
  });

  it('"/" focuses the search and Escape closes the menu', async () => {
    await renderMap();
    fireEvent.keyDown(document.body, { key: '/' });
    expect(screen.getByRole('searchbox')).toHaveFocus();

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'peru' } });
    fireEvent.click(within(list()).getByRole('button', { name: /^(.. )?Peru$/ }));
    expect(screen.getByRole('dialog', { name: 'Peru' })).toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Peru' })).not.toBeInTheDocument();
  });

  it('marks with one tap on a stamp in the list and removes with a second tap', async () => {
    await renderMap();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'japonya' } });
    const wishlist = within(list()).getByRole('button', { name: 'Japonya: Gitmek istiyorum' });
    expect(wishlist).toHaveAttribute('aria-pressed', 'false');
    await act(async () => {
      fireEvent.click(wishlist);
    });
    expect(wishlist).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Japonya · Gitmek istiyorum');
    await act(async () => {
      fireEvent.click(wishlist);
    });
    expect(wishlist).toHaveAttribute('aria-pressed', 'false');
  });
});
