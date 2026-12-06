import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { getMapViewBox, type CountryCode, type CountryMark } from '@postcards/core';
import type { MarksRepository } from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { MapView } from '../components/map/MapView';
import { buildPlaces } from '../components/map/places';
import { WorldMap } from '../components/map/WorldMap';

const m = getMessages('tr');
const mark = (countryCode: string, status: CountryMark['status'], extra = {}): CountryMark => ({
  countryCode,
  status,
  createdAt: '2026-03-01T00:00:00.000Z',
  ...extra,
});

function repo(initial: CountryMark[] = []) {
  const stored = new Map(initial.map((x) => [x.countryCode, x]));
  const repository: MarksRepository = {
    list: jest.fn(async () => [...stored.values()]),
    upsert: jest.fn(async (x: CountryMark) => void stored.set(x.countryCode, x)),
    remove: jest.fn(async (code: CountryCode) => void stored.delete(code)),
  };
  return repository;
}

async function openDetail(repository: MarksRepository, code: string, name: string) {
  const { container } = render(
    <MapView places={buildPlaces('tr')} world={getMapViewBox()} repository={repository}>
      <WorldMap />
    </MapView>,
  );
  await act(async () => {});
  fireEvent.contextMenu(container.querySelector(`[data-code="${code}"]`) as Element);
  fireEvent.click(
    within(screen.getByRole('dialog', { name })).getByRole('button', { name: m.detail.open }),
  );
  return screen.getByRole('dialog', { name });
}

describe('country detail (SPEC.md §5.2)', () => {
  it('opens from "Detay" in the menu with the status, the stamp and the Schengen label', async () => {
    const detail = await openDetail(
      repo([mark('FR', 'visited', { firstVisitYear: 2018 })]),
      'FR',
      'Fransa',
    );
    expect(detail).toHaveAttribute('aria-modal', 'true');
    expect(within(detail).getByText(m.detail.schengen)).toBeInTheDocument();
    expect(within(detail).getByRole('button', { name: m.status.visited })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(detail).getByRole('region', { name: m.detail.stamp })).toHaveTextContent('2018');
    expect(within(detail).getByRole('combobox', { name: m.detail.year })).toHaveValue('2018');
  });

  it('has no "Detay" for an unmarked country and no Schengen label outside the area', async () => {
    const repository = repo([mark('TR', 'lived')]);
    const { container } = render(
      <MapView places={buildPlaces('tr')} world={getMapViewBox()} repository={repository}>
        <WorldMap />
      </MapView>,
    );
    await act(async () => {});
    fireEvent.contextMenu(container.querySelector('[data-code="JP"]') as Element);
    expect(
      within(screen.getByRole('dialog', { name: 'Japonya' })).queryByRole('button', {
        name: m.detail.open,
      }),
    ).not.toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.contextMenu(container.querySelector('[data-code="TR"]') as Element);
    fireEvent.click(screen.getByRole('button', { name: m.detail.open }));
    expect(screen.queryByText(m.detail.schengen)).not.toBeInTheDocument();
  });

  it('links to the country page with ratings and lists (Phase 2 spec §5.1)', async () => {
    const detail = await openDetail(repo([mark('JP', 'visited')]), 'JP', 'Japonya');
    expect(within(detail).getByRole('link', { name: /Ülke sayfası/ })).toHaveAttribute(
      'href',
      '/tr/explore/jp',
    );
  });

  it('saves the first-visit year at once', async () => {
    const repository = repo([mark('JP', 'visited')]);
    const detail = await openDetail(repository, 'JP', 'Japonya');
    await act(async () => {
      fireEvent.change(within(detail).getByRole('combobox', { name: m.detail.year }), {
        target: { value: '2019' },
      });
    });
    expect(repository.upsert).toHaveBeenLastCalledWith(
      expect.objectContaining({ countryCode: 'JP', firstVisitYear: 2019, status: 'visited' }),
    );
    expect(within(detail).getByRole('status')).toHaveTextContent(m.detail.saved);
  });

  it('saves the note after a pause, and at once when closed with Escape', async () => {
    jest.useFakeTimers();
    try {
      const repository = repo([mark('JP', 'visited')]);
      const detail = await openDetail(repository, 'JP', 'Japonya');
      const note = within(detail).getByRole('textbox', { name: new RegExp(m.detail.note) });
      fireEvent.change(note, { target: { value: 'Kyoto' } });
      expect(repository.upsert).not.toHaveBeenCalled();
      await act(async () => {
        jest.advanceTimersByTime(800);
      });
      expect(repository.upsert).toHaveBeenLastCalledWith(
        expect.objectContaining({ note: 'Kyoto' }),
      );

      fireEvent.change(note, { target: { value: 'Kyoto ve Nara' } });
      await act(async () => {
        fireEvent.keyDown(document, { key: 'Escape' });
      });
      expect(repository.upsert).toHaveBeenLastCalledWith(
        expect.objectContaining({ note: 'Kyoto ve Nara' }),
      );
      expect(screen.queryByRole('dialog', { name: 'Japonya' })).not.toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });

  it('does not save a note over 280 characters and says why', async () => {
    jest.useFakeTimers();
    try {
      const repository = repo([mark('JP', 'visited')]);
      const detail = await openDetail(repository, 'JP', 'Japonya');
      fireEvent.change(within(detail).getByRole('textbox'), { target: { value: 'a'.repeat(281) } });
      await act(async () => {
        jest.advanceTimersByTime(800);
      });
      expect(repository.upsert).not.toHaveBeenCalled();
      expect(within(detail).getByText(/en fazla 280/)).toBeInTheDocument();
      expect(within(detail).getByText('281/280')).toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });

  it('shows no year field and an empty stamp for the wishlist', async () => {
    const detail = await openDetail(repo([mark('IS', 'wishlist')]), 'IS', 'İzlanda');
    expect(within(detail).queryByRole('combobox')).not.toBeInTheDocument();
    expect(within(detail).getByText(m.detail.noStamp)).toBeInTheDocument();
  });

  it('closes when the mark is removed from the detail', async () => {
    const repository = repo([mark('JP', 'lived')]);
    const detail = await openDetail(repository, 'JP', 'Japonya');
    await act(async () => {
      fireEvent.click(within(detail).getByRole('button', { name: m.status.lived }));
    });
    expect(repository.remove).toHaveBeenCalledWith('JP');
    expect(screen.queryByRole('dialog', { name: 'Japonya' })).not.toBeInTheDocument();
  });
});
