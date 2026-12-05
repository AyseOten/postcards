import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { CountryCode, CountryMark } from '@postcards/core';
import type { MarksRepository } from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { MapView } from '../components/map/MapView';
import { buildPlaces } from '../components/map/places';
import { WorldMap } from '../components/map/WorldMap';

const m = getMessages('tr');

function fakeRepository(initial: CountryMark[] = [], failing = false) {
  const stored = new Map(initial.map((mark) => [mark.countryCode, mark]));
  const repository: MarksRepository = {
    list: jest.fn(async () => [...stored.values()]),
    upsert: jest.fn(async (mark: CountryMark) => {
      if (failing) throw new Error('blocked');
      stored.set(mark.countryCode, mark);
    }),
    remove: jest.fn(async (code: CountryCode) => {
      stored.delete(code);
    }),
  };
  return { repository, stored };
}

async function renderMap(repository: MarksRepository) {
  const utils = render(
    <MapView places={buildPlaces('tr')} repository={repository}>
      <WorldMap />
    </MapView>,
  );
  await act(async () => {}); // let stored marks load
  return utils;
}

const shape = (container: HTMLElement, code: string) =>
  container.querySelector(`[data-code="${code}"]`) as Element;

const styles = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('style'))
    .map((s) => s.textContent)
    .join('\n');

/** The status card: a region named after a place (the country list is a region too). */
const card = () =>
  screen.queryByRole('region', { name: /^(Japonya|Türkiye|Grönland|Batı Sahara)$/ });

const legendCount = (label: string) =>
  within(screen.getByRole('list', { name: m.map.legend })).getByText(label).nextSibling
    ?.textContent;

describe('WorldMap', () => {
  it('draws 170 markable shapes, 29 dots and 6 grey areas', async () => {
    const { container } = await renderMap(fakeRepository().repository);
    expect(container.querySelectorAll('path[data-kind="markable"]')).toHaveLength(170);
    expect(container.querySelectorAll('circle[data-dot]')).toHaveLength(29);
    expect(container.querySelectorAll('path[data-kind="territory"]')).toHaveLength(5);
    expect(container.querySelectorAll('path[data-kind="disputed"]')).toHaveLength(1);
  });

  it('names places for screen readers and tooltips', async () => {
    const { container } = await renderMap(fakeRepository().repository);
    expect(shape(container, 'JP').querySelector('title')?.textContent).toBe('Japonya');
    expect(shape(container, 'XN').querySelector('title')?.textContent).toBe(
      'Kuzey Kıbrıs Türk Cumhuriyeti',
    );
  });
});

describe('MapView (SPEC.md §5.1)', () => {
  it('shows the legend above the map and a tap hint on it', async () => {
    const { container } = await renderMap(fakeRepository().repository);
    const legend = screen.getByRole('list', { name: m.map.legend });
    const map = container.querySelector('svg');
    expect(map).not.toBeNull();
    if (map) {
      expect(legend.compareDocumentPosition(map) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(screen.getByText(m.map.tapHint)).toBeInTheDocument();
  });

  it('opens the status panel when a country is tapped', async () => {
    const { container } = await renderMap(fakeRepository().repository);
    fireEvent.click(shape(container, 'JP'));

    const panel = screen.getByRole('region', { name: 'Japonya' });
    for (const label of [m.status.visited, m.status.lived, m.status.wishlistShort]) {
      expect(within(panel).getByRole('button', { name: label })).toHaveAttribute(
        'aria-pressed',
        'false',
      );
    }
    expect(within(panel).getAllByRole('button', { pressed: false })).toHaveLength(3);
  });

  it('marks a country: saves it, colors it and updates the legend', async () => {
    const { repository } = fakeRepository();
    const { container } = await renderMap(repository);

    fireEvent.click(shape(container, 'JP'));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.status.visited }));
    });

    expect(repository.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ countryCode: 'JP', status: 'visited' }),
    );
    // One tap is enough: the card closes and an undo toast says what happened.
    expect(card()).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Japonya · Gittim');
    expect(styles(container)).toContain(
      'path[data-code="JP"],[data-code="JP"]>circle[data-dot]{fill:var(--status-visited-map-fill)',
    );
    expect(legendCount(m.status.visited)).toBe('1');
  });

  it('marks a small country through its dot', async () => {
    const { repository } = fakeRepository();
    const { container } = await renderMap(repository);

    fireEvent.click(shape(container, 'MT').querySelector('circle[data-hit]') as Element);
    expect(screen.getByRole('region', { name: 'Malta' })).toBeInTheDocument();
  });

  it('shows stored marks on load', async () => {
    const stored: CountryMark = {
      countryCode: 'TR',
      status: 'lived',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    const { container } = await renderMap(fakeRepository([stored]).repository);
    expect(styles(container)).toContain('fill:var(--status-lived-map-fill)');
    expect(legendCount(m.status.lived)).toBe('1');
  });

  it('removes a mark by tapping its status again', async () => {
    const stored: CountryMark = {
      countryCode: 'TR',
      status: 'visited',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    const { repository } = fakeRepository([stored]);
    const { container } = await renderMap(repository);

    fireEvent.click(shape(container, 'TR'));
    const selected = screen.getByRole('button', { name: m.status.visited });
    expect(selected).toHaveAttribute('aria-pressed', 'true');
    await act(async () => {
      fireEvent.click(selected);
    });

    expect(repository.remove).toHaveBeenCalledWith('TR');
    expect(styles(container)).not.toContain('--status-visited-map-fill');
    expect(card()).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Türkiye kaldırıldı');
  });

  it('undoes a change, keeping the earlier mark with its note', async () => {
    const stored: CountryMark = {
      countryCode: 'TR',
      status: 'visited',
      note: 'İstanbul',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    const { repository } = fakeRepository([stored]);
    const { container } = await renderMap(repository);

    fireEvent.click(shape(container, 'TR'));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.status.lived }));
    });
    expect(styles(container)).toContain('--status-lived-map-fill');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.map.undo }));
    });
    expect(repository.upsert).toHaveBeenLastCalledWith(stored);
    expect(styles(container)).toContain('--status-visited-map-fill');
    expect(screen.queryByRole('button', { name: m.map.undo })).not.toBeInTheDocument();
  });

  it('undo after adding removes the new mark', async () => {
    const { repository } = fakeRepository();
    const { container } = await renderMap(repository);

    fireEvent.click(shape(container, 'JP'));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.status.wishlistShort }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.map.undo }));
    });
    expect(repository.remove).toHaveBeenCalledWith('JP');
    expect(styles(container)).not.toContain('--status-wishlist-map-fill');
  });

  it('hides the undo toast after 5 seconds', async () => {
    jest.useFakeTimers();
    try {
      const { container } = await renderMap(fakeRepository().repository);
      fireEvent.click(shape(container, 'JP'));
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: m.status.visited }));
      });
      expect(screen.getByRole('button', { name: m.map.undo })).toBeInTheDocument();
      act(() => {
        jest.advanceTimersByTime(5000);
      });
      expect(screen.queryByRole('button', { name: m.map.undo })).not.toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });

  it('closes the panel with Escape and with the close button', async () => {
    const { container } = await renderMap(fakeRepository().repository);

    fireEvent.click(shape(container, 'JP'));
    fireEvent.keyDown(screen.getByRole('region', { name: 'Japonya' }), { key: 'Escape' });
    expect(card()).not.toBeInTheDocument();

    fireEvent.click(shape(container, 'JP'));
    fireEvent.click(screen.getByRole('button', { name: m.map.close }));
    expect(card()).not.toBeInTheDocument();
  });

  it('explains that a territory cannot be marked (ADR 0005)', async () => {
    const { container } = await renderMap(fakeRepository().repository);
    fireEvent.click(shape(container, 'GL'));

    expect(card()).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Grönland · Danimarka toprağı · işaretlenemez',
    );
  });

  it('explains that Western Sahara is disputed', async () => {
    const { container } = await renderMap(fakeRepository().repository);
    fireEvent.click(shape(container, 'EH'));
    expect(screen.getByRole('status')).toHaveTextContent(
      'Batı Sahara · tartışmalı bölge · işaretlenemez',
    );
  });

  it('rolls back and shows an error when saving fails', async () => {
    const { container } = await renderMap(fakeRepository([], true).repository);

    fireEvent.click(shape(container, 'JP'));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.status.visited }));
    });

    expect(screen.getByRole('status')).toHaveTextContent(m.map.saveError);
    expect(styles(container)).not.toContain('--status-visited-map-fill');
  });
});
