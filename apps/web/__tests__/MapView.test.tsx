import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { getMapViewBox, type CountryCode, type CountryMark } from '@postcards/core';
import type { MarksRepository, PreferencesRepository } from '@postcards/data';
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

async function renderMap(repository: MarksRepository, preferences?: PreferencesRepository) {
  const utils = render(
    <MapView
      places={buildPlaces('tr')}
      world={getMapViewBox()}
      repository={repository}
      {...(preferences ? { preferences } : {})}
    >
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

/** The floating status menu, named after the place. */
const menu = (name: string) => screen.queryByRole('dialog', { name });

/**
 * Taps a place, then a status in its menu. Since the first phone test, a tap only opens the
 * menu; nothing is marked until a status is chosen (SPEC.md §5.1).
 */
async function tapAndChoose(
  target: Element,
  place: string,
  status: string = m.status.visited,
  point: { clientX?: number; clientY?: number } = {},
) {
  await act(async () => {
    fireEvent.click(target, point);
  });
  await act(async () => {
    fireEvent.click(within(menu(place) as HTMLElement).getByRole('button', { name: status }));
  });
}

describe('WorldMap', () => {
  it('draws 170 markable shapes, 29 dots and 6 grey areas', async () => {
    const { container } = await renderMap(fakeRepository().repository);
    expect(container.querySelectorAll('path[data-kind="markable"]')).toHaveLength(170);
    expect(container.querySelectorAll('circle[data-dot]')).toHaveLength(29);
    expect(container.querySelectorAll('path[data-kind="territory"]')).toHaveLength(5);
    expect(container.querySelectorAll('path[data-kind="disputed"]')).toHaveLength(1);
  });

  it('names places for screen readers, without a hover tooltip', async () => {
    const { container } = await renderMap(fakeRepository().repository);
    expect(shape(container, 'JP')).toHaveAccessibleName('Japonya');
    expect(shape(container, 'XN')).toHaveAccessibleName('Kuzey Kıbrıs Türk Cumhuriyeti');
    expect(shape(container, 'MT')).toHaveAccessibleName('Malta');
    expect(container.querySelector('svg[data-map="flat"] title')).toBeNull();
  });
});

describe('MapView (SPEC.md §5.1)', () => {
  it('on an empty map: the summary, a first-step card and zoom buttons', async () => {
    await renderMap(fakeRepository().repository);
    const summary = screen.getByRole('region', { name: m.stats.label });
    expect(within(summary).getByText(m.stats.countries).nextSibling).toHaveTextContent('0');
    // The traveler title is in the Passport, not repeated here (2026-12-07).
    expect(within(summary).queryByText(m.titles.ready)).not.toBeInTheDocument();
    expect(screen.getByText(m.map.emptyTitle)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: m.map.legend })).not.toBeInTheDocument();
    expect(screen.queryByText(m.map.hintMouse)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: m.map.zoomIn })).toBeEnabled();
    expect(screen.getByRole('button', { name: m.map.zoomOut })).toBeDisabled();
    expect(screen.getByRole('button', { name: m.map.zoomReset })).toBeDisabled();
  });

  it('with marks: the legend on the map, "Kartını paylaş" below it and updated numbers', async () => {
    const { container } = await renderMap(
      fakeRepository([
        { countryCode: 'FR', status: 'visited', createdAt: '2026-01-01T00:00:00.000Z' },
        { countryCode: 'JP', status: 'lived', createdAt: '2026-01-02T00:00:00.000Z' },
      ]).repository,
    );
    expect(screen.queryByText(m.map.emptyTitle)).not.toBeInTheDocument();
    const legend = screen.getByRole('list', { name: m.map.legend });
    expect(container.querySelector('svg[role="group"]')?.parentElement).toContainElement(legend);
    // Under the map, "Kartını paylaş" takes the hint's place once a country is visited.
    expect(screen.queryByText(m.map.hintMouse)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: m.share.open })).toBeInTheDocument();
    const summary = screen.getByRole('region', { name: m.stats.label });
    expect(within(summary).getByText(m.stats.countries).nextSibling).toHaveTextContent('2');
    expect(within(summary).getByText(m.stats.continents).nextSibling).toHaveTextContent('2/7');
  });

  it('keeps the hint under the map while only wishlist countries are marked', async () => {
    await renderMap(
      fakeRepository([
        { countryCode: 'IS', status: 'wishlist', createdAt: '2026-01-01T00:00:00.000Z' },
      ]).repository,
    );
    expect(screen.getByText(m.map.hintMouse)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.share.open })).not.toBeInTheDocument();
  });

  it('shows countries first visited this year: by first-visit year, else by the year marked', async () => {
    const year = new Date().getFullYear();
    await renderMap(
      fakeRepository([
        {
          countryCode: 'FR',
          status: 'visited',
          firstVisitYear: year,
          createdAt: `${year - 2}-01-02T00:00:00.000Z`,
        },
        { countryCode: 'JP', status: 'lived', createdAt: `${year}-05-01T00:00:00.000Z` },
        { countryCode: 'IS', status: 'wishlist', createdAt: `${year}-02-01T00:00:00.000Z` },
      ]).repository,
    );
    const card = screen.getByRole('region', { name: m.year.title });
    expect(within(card).getByText(m.year.newCountries).nextSibling).toHaveTextContent('+2');
    expect(within(card).getByText('Fransa')).toBeInTheDocument();
    // Japan has no first-visit year but was marked this year: it counts, and the card says why.
    expect(within(card).getByText('Japonya')).toBeInTheDocument();
    expect(within(card).getByText(/Yılını seçmediğin 1 ülke/)).toBeInTheDocument();
  });

  it('the list filter also filters the map and its legend', async () => {
    const { container } = await renderMap(
      fakeRepository([
        { countryCode: 'FR', status: 'visited', createdAt: '2026-01-01T00:00:00.000Z' },
        { countryCode: 'JP', status: 'lived', createdAt: '2026-01-03T00:00:00.000Z' },
      ]).repository,
    );
    expect(styles(container)).toContain('[data-code="FR"]');
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${m.status.lived}`) }));
    expect(styles(container)).not.toContain('[data-code="FR"]');
    expect(styles(container)).toContain('[data-code="JP"]');
    const legend = screen.getByRole('list', { name: m.map.legend });
    expect(within(legend).queryByText(m.status.visited)).not.toBeInTheDocument();
    expect(within(legend).getByText(m.status.lived)).toBeInTheDocument();
  });

  it('"Sadece gördüklerim" hides the wishlist and paints visited and lived in one color', async () => {
    const { container } = await renderMap(
      fakeRepository([
        { countryCode: 'FR', status: 'visited', createdAt: '2026-01-01T00:00:00.000Z' },
        { countryCode: 'IS', status: 'wishlist', createdAt: '2026-01-02T00:00:00.000Z' },
        { countryCode: 'JP', status: 'lived', createdAt: '2026-01-03T00:00:00.000Z' },
      ]).repository,
    );
    expect(styles(container)).toContain('[data-code="IS"]');
    const toggle = screen.getByRole('switch', { name: m.map.beenOnly });
    expect(toggle).not.toBeChecked();
    fireEvent.click(toggle);
    expect(toggle).toBeChecked();
    expect(styles(container)).not.toContain('[data-code="IS"]');
    expect(styles(container)).toContain('[data-code="FR"]');
    // Lived is painted in the same color as visited.
    expect(styles(container)).toContain(
      'path[data-code="JP"],[data-code="JP"]>circle[data-dot]{fill:var(--status-visited-map-fill)',
    );
    const legend = screen.getByRole('list', { name: m.map.legend });
    expect(within(legend).queryByText(m.status.wishlistShort)).not.toBeInTheDocument();
    expect(within(legend).getByText(m.map.beenLegend)).toBeInTheDocument();
    // The list still shows the wishlist.
    expect(screen.getByRole('button', { name: `${m.status.wishlistShort} 1` })).toBeInTheDocument();
  });

  it('presses a postmark where the country was tapped, once a status is chosen', async () => {
    const size = jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      right: 400,
      bottom: 300,
      width: 400,
      height: 300,
    } as DOMRect);
    const { container } = await renderMap(fakeRepository().repository);
    const postmark = () => container.querySelector('[data-status="visited"][aria-hidden="true"]');
    await act(async () => {
      fireEvent.click(shape(container, 'BR'), { clientX: 120, clientY: 80 });
    });
    expect(postmark()).toBeNull();
    await act(async () => {
      fireEvent.click(
        within(menu('Brezilya') as HTMLElement).getByRole('button', { name: m.status.visited }),
      );
    });
    expect(postmark()).not.toBeNull();
    size.mockRestore();
  });

  it('switches to the globe and marks a country on it from the menu', async () => {
    // Reduced motion: the globe opens over Türkiye at once instead of spinning in.
    window.matchMedia = jest.fn().mockReturnValue({ matches: true }) as never;
    const size = jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: 400, height: 300 } as DOMRect);
    const { repository } = fakeRepository();
    const { container } = await renderMap(repository);
    expect(screen.getByRole('button', { name: m.map.viewFlat })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    fireEvent.click(screen.getByRole('button', { name: m.map.viewGlobe }));
    const globe = await screen.findByRole('group', { name: m.map.globeLabel });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    const turkey = globe.querySelector('[data-code="TR"]');
    expect(turkey).not.toBeNull();
    expect(globe.querySelector('[data-code="AR"]')).toBeNull(); // the far side is not drawn
    await tapAndChoose(turkey as Element, 'Türkiye');
    expect(repository.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ countryCode: 'TR', status: 'visited' }),
    );
    // The flat map stays in the page, hidden, and comes back.
    fireEvent.click(screen.getByRole('button', { name: m.map.viewFlat }));
    expect(container.querySelector('svg[data-map="flat"]')).not.toBeNull();
    expect(screen.queryByRole('group', { name: m.map.globeLabel })).not.toBeInTheDocument();
    size.mockRestore();
  });

  it('remembers the globe for the next visit', async () => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: true }) as never;
    const preferences = {
      getTheme: jest.fn(async () => 'system' as const),
      setTheme: jest.fn(async () => {}),
      getMapView: jest.fn(async () => 'globe' as const),
      setMapView: jest.fn(async () => {}),
      getCelebrated: jest.fn(async () => new Set<string>()),
      addCelebrated: jest.fn(async () => {}),
      getHomeCurrency: async () => undefined,
      setHomeCurrency: async () => {},
      getInviteSnoozedUntil: async () => undefined,
      setInviteSnoozedUntil: async () => {},
    getLanguage: async () => undefined,
    setLanguage: async () => {},
    };
    render(
      <MapView
        places={buildPlaces('tr')}
        world={getMapViewBox()}
        repository={fakeRepository().repository}
        preferences={preferences}
      >
        <WorldMap />
      </MapView>,
    );
    await act(async () => {});
    expect(screen.getByRole('button', { name: m.map.viewGlobe })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    fireEvent.click(screen.getByRole('button', { name: m.map.viewFlat }));
    expect(preferences.setMapView).toHaveBeenCalledWith('flat');
  });

  it('a search on the globe goes to the flat map, without changing the saved view, and back when cleared', async () => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: true }) as never;
    jest.useFakeTimers();
    try {
      const preferences = {
        getTheme: jest.fn(async () => 'system' as const),
        setTheme: jest.fn(async () => {}),
        getMapView: jest.fn(async () => 'globe' as const),
        setMapView: jest.fn(async () => {}),
        getCelebrated: jest.fn(async () => new Set<string>()),
        addCelebrated: jest.fn(async () => {}),
        getHomeCurrency: async () => undefined,
        setHomeCurrency: async () => {},
        getInviteSnoozedUntil: async () => undefined,
        setInviteSnoozedUntil: async () => {},
    getLanguage: async () => undefined,
    setLanguage: async () => {},
      };
      render(
        <MapView
          places={buildPlaces('tr')}
          world={getMapViewBox()}
          repository={fakeRepository().repository}
          preferences={preferences}
        >
          <WorldMap />
        </MapView>,
      );
      await act(async () => {});
      fireEvent.change(screen.getByRole('searchbox', { name: m.list.search }), {
        target: { value: 'mald' },
      });
      await act(async () => {
        jest.advanceTimersByTime(600);
      });
      expect(screen.getByRole('button', { name: m.map.viewFlat })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(preferences.setMapView).not.toHaveBeenCalled();
      // The search box emptied: back to the globe, as before the search (2026-12-10).
      fireEvent.change(screen.getByRole('searchbox', { name: m.list.search }), {
        target: { value: '' },
      });
      await act(async () => {
        jest.advanceTimersByTime(600);
      });
      expect(screen.getByRole('button', { name: m.map.viewGlobe })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    } finally {
      jest.useRealTimers();
    }
  });

  it('draws the globe outline and grid behind the countries', async () => {
    const { container } = await renderMap(fakeRepository().repository);
    const svg = container.querySelector('svg[role="group"]') as SVGSVGElement;
    expect(svg.firstElementChild).toHaveAttribute('data-sphere');
    expect(svg.querySelector('[data-graticule]')).not.toBeNull();
  });

  it('opens the menu on an unmarked country with nothing selected; a status marks it', async () => {
    const { repository } = fakeRepository();
    const { container } = await renderMap(repository);

    await act(async () => {
      fireEvent.click(shape(container, 'JP'));
    });
    // Nothing is marked yet, and no status is selected (the first phone test).
    expect(repository.upsert).not.toHaveBeenCalled();
    expect(
      within(menu('Japonya') as HTMLElement).queryByRole('button', { pressed: true }),
    ).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(
        within(menu('Japonya') as HTMLElement).getByRole('button', { name: m.status.visited }),
      );
    });
    expect(repository.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ countryCode: 'JP', status: 'visited' }),
    );
    expect(menu('Japonya')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Japonya · Gittim');
    expect(styles(container)).toContain(
      'path[data-code="JP"],[data-code="JP"]>circle[data-dot]{fill:var(--status-visited-map-fill)',
    );
    // The count is in the list filter; the legend shows only colors.
    expect(screen.getByRole('button', { name: `${m.status.visited} 1` })).toBeInTheDocument();
    // The new mark pops onto the map.
    expect(styles(container)).toContain('animation:postcards-stamp');
  });

  it('marks a small country through its dot', async () => {
    const { repository } = fakeRepository();
    const { container } = await renderMap(repository);
    await tapAndChoose(
      shape(container, 'MT').querySelector('circle[data-hit]') as Element,
      'Malta',
    );
    expect(repository.upsert).toHaveBeenCalledWith(expect.objectContaining({ countryCode: 'MT' }));
  });

  it('opens the menu on a marked country; another status changes it', async () => {
    const { repository } = fakeRepository([
      { countryCode: 'TR', status: 'visited', createdAt: '2026-01-01T00:00:00.000Z' },
    ]);
    const { container } = await renderMap(repository);

    fireEvent.click(shape(container, 'TR'));
    const dialog = menu('Türkiye');
    expect(dialog).toBeInTheDocument();
    expect(
      within(dialog as HTMLElement).getByRole('button', { name: m.status.visited }),
    ).toHaveAttribute('aria-pressed', 'true');
    await act(async () => {
      fireEvent.click(within(dialog as HTMLElement).getByRole('button', { name: m.status.lived }));
    });
    expect(repository.upsert).toHaveBeenLastCalledWith(
      expect.objectContaining({ countryCode: 'TR', status: 'lived' }),
    );
    expect(menu('Türkiye')).not.toBeInTheDocument();
  });

  it('removes a mark by tapping its status again in the menu', async () => {
    const { repository } = fakeRepository([
      { countryCode: 'TR', status: 'visited', createdAt: '2026-01-01T00:00:00.000Z' },
    ]);
    const { container } = await renderMap(repository);

    fireEvent.click(shape(container, 'TR'));
    await act(async () => {
      fireEvent.click(
        within(menu('Türkiye') as HTMLElement).getByRole('button', { name: m.status.visited }),
      );
    });
    expect(repository.remove).toHaveBeenCalledWith('TR');
    expect(screen.getByRole('status')).toHaveTextContent('Türkiye kaldırıldı');
  });

  it('opens the menu with a right click, without marking', async () => {
    const { repository } = fakeRepository();
    const { container } = await renderMap(repository);
    fireEvent.contextMenu(shape(container, 'IS'));
    expect(menu('İzlanda')).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(
        within(menu('İzlanda') as HTMLElement).getByRole('button', {
          name: m.status.wishlistShort,
        }),
      );
    });
    expect(repository.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ countryCode: 'IS', status: 'wishlist' }),
    );
  });

  it('opens the menu with a long press on touch, and the following click does not mark', async () => {
    jest.useFakeTimers();
    try {
      const { repository } = fakeRepository();
      const { container } = await renderMap(repository);
      const peru = shape(container, 'PE');
      fireEvent.pointerDown(peru, { pointerId: 1, pointerType: 'touch', clientX: 10, clientY: 10 });
      act(() => {
        jest.advanceTimersByTime(600);
      });
      fireEvent.pointerUp(peru, { pointerId: 1, pointerType: 'touch' });
      fireEvent.click(peru);
      expect(menu('Peru')).toBeInTheDocument();
      expect(repository.upsert).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('does not mark after a drag', async () => {
    const { repository } = fakeRepository();
    const { container } = await renderMap(repository);
    const brazil = shape(container, 'BR');
    fireEvent.pointerDown(brazil, { pointerId: 1, pointerType: 'mouse', clientX: 10, clientY: 10 });
    fireEvent.pointerMove(brazil, { pointerId: 1, pointerType: 'mouse', clientX: 60, clientY: 40 });
    fireEvent.pointerUp(brazil, { pointerId: 1, pointerType: 'mouse' });
    fireEvent.click(brazil);
    expect(repository.upsert).not.toHaveBeenCalled();
  });

  it('closes the menu with Escape', async () => {
    const { container } = await renderMap(
      fakeRepository([
        { countryCode: 'TR', status: 'lived', createdAt: '2026-01-01T00:00:00.000Z' },
      ]).repository,
    );
    fireEvent.click(shape(container, 'TR'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(menu('Türkiye')).not.toBeInTheDocument();
  });

  it('zooms only the map with the buttons', async () => {
    const { container } = await renderMap(fakeRepository().repository);
    const svg = container.querySelector('svg[role="group"]') as SVGSVGElement;
    expect(svg.getAttribute('viewBox')).toBe('0 0 1000 520');
    fireEvent.click(screen.getByRole('button', { name: m.map.zoomIn }));
    expect(svg.getAttribute('viewBox')).not.toBe('0 0 1000 520');
    expect(screen.getByRole('button', { name: m.map.zoomReset })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: m.map.zoomReset }));
    expect(svg.getAttribute('viewBox')).toBe('0 0 1000 520');
    expect(screen.getByRole('button', { name: m.map.zoomReset })).toBeDisabled();
  });

  it('shows stored marks on load', async () => {
    const stored: CountryMark = {
      countryCode: 'TR',
      status: 'lived',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    const { container } = await renderMap(fakeRepository([stored]).repository);
    expect(styles(container)).toContain('fill:var(--status-lived-map-fill)');
    expect(screen.getByRole('button', { name: `${m.status.lived} 1` })).toBeInTheDocument();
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
      fireEvent.click(
        within(menu('Türkiye') as HTMLElement).getByRole('button', { name: m.status.lived }),
      );
    });
    expect(styles(container)).toContain('--status-lived-map-fill');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.map.undo }));
    });
    expect(repository.upsert).toHaveBeenLastCalledWith(stored);
    expect(styles(container)).toContain('--status-visited-map-fill');
  });

  it('"Değiştir" in the toast opens the menu again', async () => {
    const { container } = await renderMap(fakeRepository().repository);
    await tapAndChoose(shape(container, 'JP'), 'Japonya');
    expect(menu('Japonya')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: m.map.change }));
    expect(menu('Japonya')).toBeInTheDocument();
  });

  it('hides the undo toast after 5 seconds', async () => {
    jest.useFakeTimers();
    try {
      const { container } = await renderMap(fakeRepository().repository);
      await tapAndChoose(shape(container, 'JP'), 'Japonya');
      expect(screen.getByRole('button', { name: m.map.undo })).toBeInTheDocument();
      act(() => {
        jest.advanceTimersByTime(5000);
      });
      expect(screen.queryByRole('button', { name: m.map.undo })).not.toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });

  it('explains that a territory cannot be marked (ADR 0005)', async () => {
    const { repository } = fakeRepository();
    const { container } = await renderMap(repository);
    fireEvent.click(shape(container, 'GL'));
    expect(repository.upsert).not.toHaveBeenCalled();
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
    await tapAndChoose(shape(container, 'JP'), 'Japonya');
    expect(screen.getByRole('status')).toHaveTextContent(m.map.saveError);
    expect(styles(container)).not.toContain('--status-visited-map-fill');
  });
});

describe('Celebrations (SPEC.md §5.10)', () => {
  /** Fresh preferences per test, so a moment celebrated in one test is not "seen" in the next. */
  function freshPreferences(): PreferencesRepository {
    const celebrated = new Set<string>();
    return {
      getTheme: async () => 'system',
      setTheme: async () => {},
      getMapView: async () => 'flat',
      setMapView: async () => {},
      getCelebrated: async () => new Set(celebrated),
      addCelebrated: async (keys) => keys.forEach((key) => celebrated.add(key)),
      getHomeCurrency: async () => undefined,
      setHomeCurrency: async () => {},
      getInviteSnoozedUntil: async () => undefined,
      setInviteSnoozedUntil: async () => {},
    getLanguage: async () => undefined,
    setLanguage: async () => {},
    };
  }

  const celebration = () => screen.queryByRole('dialog', { name: /oldun!|kıta|Ülke/ });

  it('celebrates the first country once a status is chosen, and adds the count to the toast', async () => {
    const { container } = await renderMap(fakeRepository().repository, freshPreferences());
    await act(async () => {
      fireEvent.click(shape(container, 'JP'));
    });
    // Only the menu is open: nothing is marked or celebrated yet.
    expect(celebration()).not.toBeInTheDocument();
    await act(async () => {
      fireEvent.click(
        within(menu('Japonya') as HTMLElement).getByRole('button', { name: m.status.visited }),
      );
    });
    expect(screen.getByRole('status')).toHaveTextContent('Japonya · Gittim · 1. ülke!');
    const dialog = screen.getByRole('dialog', { name: 'Hafta Sonu Kâşifi oldun!' });
    expect(dialog).toHaveAccessibleDescription(m.celebrate.title);
    // The new continent is listed with it.
    expect(within(dialog).getByText(m.continents.AS)).toBeInTheDocument();
    // Sharing is the first choice; "Devam" closes.
    expect(within(dialog).getByRole('button', { name: m.celebrate.share })).toHaveFocus();

    fireEvent.click(within(dialog).getByRole('button', { name: m.celebrate.continue }));
    expect(celebration()).not.toBeInTheDocument();
  });

  it('does not celebrate a wish', async () => {
    const { container } = await renderMap(fakeRepository().repository, freshPreferences());
    await act(async () => {
      fireEvent.click(shape(container, 'JP'));
    });
    await act(async () => {
      fireEvent.click(
        within(menu('Japonya') as HTMLElement).getByRole('button', {
          name: m.status.wishlistShort,
        }),
      );
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Japonya · Gitmek istiyorum');
    expect(screen.getByRole('status')).not.toHaveTextContent('ülke!');
  });

  it('never celebrates on load and shows each moment only once', async () => {
    const five = ['TR', 'FR', 'DE', 'IT'].map((code, i) => ({
      countryCode: code,
      status: 'visited' as const,
      createdAt: `2024-0${i + 1}-01T00:00:00.000Z`,
    }));
    const { container } = await renderMap(fakeRepository(five).repository, freshPreferences());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const markSpain = () => tapAndChoose(shape(container, 'ES'), 'İspanya');
    await markSpain();
    const dialog = screen.getByRole('dialog', { name: m.collections['first-5'] });
    expect(within(dialog).getByText(m.titles['passport-collector'])).toBeInTheDocument();
    act(() => {
      fireEvent.keyDown(window, { key: 'Escape' });
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Remove Spain from the list stamps, then mark it again: no second celebration.
    await act(async () => {
      fireEvent.contextMenu(shape(container, 'ES'));
    });
    await act(async () => {
      fireEvent.click(
        within(menu('İspanya') as HTMLElement).getByRole('button', { name: m.status.visited }),
      );
    });
    await markSpain();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Country names on the map (SPEC.md §5.1)', () => {
  it('hides names at the start view and shows those that fit as the map is zoomed in', async () => {
    const width = jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(400);
    try {
      const { container } = await renderMap(fakeRepository().repository);
      const label = (code: string) =>
        [...container.querySelectorAll('g[data-labels] text')].find(
          (text) => text.textContent === code,
        ) as SVGTextElement;
      const russia = label('Rusya');
      const malta = label('Malta');
      expect(russia.closest('[aria-hidden="true"]')).not.toBeNull();
      expect(russia).not.toHaveAttribute('data-show');

      fireEvent.click(screen.getByRole('button', { name: m.map.zoomIn }));
      fireEvent.click(screen.getByRole('button', { name: m.map.zoomIn }));
      expect(russia).toHaveAttribute('data-show');
      // A dot country needs much more zoom before its name fits.
      expect(malta).not.toHaveAttribute('data-show');

      fireEvent.click(screen.getByRole('button', { name: m.map.zoomReset }));
      expect(russia).not.toHaveAttribute('data-show');
    } finally {
      width.mockRestore();
    }
  });
});

describe('Closing the menu with a tap on the map (bug from the first tester)', () => {
  it('only closes the menu; the country under that tap is not marked', async () => {
    const { repository } = fakeRepository();
    const { container } = await renderMap(repository);
    await tapAndChoose(shape(container, 'JP'), 'Japonya');
    // A marked country: the tap opens its menu.
    await act(async () => {
      fireEvent.click(shape(container, 'JP'));
    });
    expect(menu('Japonya')).toBeInTheDocument();
    // The menu listens for outside taps after a tick, so the opening tap does not close it.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    await act(async () => {
      fireEvent.pointerDown(shape(container, 'FR'), { pointerId: 2, pointerType: 'touch' });
      fireEvent.pointerUp(shape(container, 'FR'), { pointerId: 2, pointerType: 'touch' });
      fireEvent.click(shape(container, 'FR'));
    });
    expect(menu('Japonya')).not.toBeInTheDocument();
    expect(menu('Fransa')).not.toBeInTheDocument();
    expect(repository.upsert).toHaveBeenCalledTimes(1);
    expect(repository.upsert).not.toHaveBeenCalledWith(
      expect.objectContaining({ countryCode: 'FR' }),
    );

    // The next tap works as usual: it opens the menu for France.
    await act(async () => {
      fireEvent.pointerDown(shape(container, 'FR'), { pointerId: 3, pointerType: 'touch' });
      fireEvent.pointerUp(shape(container, 'FR'), { pointerId: 3, pointerType: 'touch' });
      fireEvent.click(shape(container, 'FR'));
    });
    expect(menu('Fransa')).toBeInTheDocument();
  });
});

describe('Country names on the globe (SPEC.md §5.1)', () => {
  it('shows no names at first and the names that fit once zoomed in', async () => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: true }) as never;
    const size = jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: 400, height: 300 } as DOMRect);
    try {
      await renderMap(fakeRepository().repository);
      fireEvent.click(screen.getByRole('button', { name: m.map.viewGlobe }));
      const globe = await screen.findByRole('group', { name: m.map.globeLabel });
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
      });
      const names = () =>
        [...globe.querySelectorAll('g[data-labels] text')].map((t) => t.textContent);
      expect(names()).toEqual([]);

      for (let i = 0; i < 3; i += 1) {
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: m.map.zoomIn }));
          // The globe redraws on the next animation frame.
          await new Promise((resolve) => setTimeout(resolve, 50));
        });
      }
      expect(names()).toContain('Türkiye');
      // Names are decorative: every place already has its name as an aria-label.
      expect(globe.querySelector('g[data-labels]')).toHaveAttribute('aria-hidden', 'true');
    } finally {
      size.mockRestore();
    }
  });
});

describe('Sharing from a celebration (SPEC.md §5.6, §5.10)', () => {
  it('opens the share card with the moment as its heading', async () => {
    URL.createObjectURL = jest.fn(() => 'blob:card');
    URL.revokeObjectURL = jest.fn();
    const four = ['TR', 'FR', 'DE', 'IT'].map((code, i) => ({
      countryCode: code,
      status: 'visited' as const,
      createdAt: `2024-0${i + 1}-01T00:00:00.000Z`,
    }));
    const celebrated = new Set<string>();
    const preferences: PreferencesRepository = {
      getTheme: async () => 'system',
      setTheme: async () => {},
      getMapView: async () => 'flat',
      setMapView: async () => {},
      getCelebrated: async () => new Set(celebrated),
      addCelebrated: async (keys) => keys.forEach((key) => celebrated.add(key)),
      getHomeCurrency: async () => undefined,
      setHomeCurrency: async () => {},
      getInviteSnoozedUntil: async () => undefined,
      setInviteSnoozedUntil: async () => {},
    getLanguage: async () => undefined,
    setLanguage: async () => {},
    };
    const { container } = await renderMap(fakeRepository(four).repository, preferences);
    await tapAndChoose(shape(container, 'ES'), 'İspanya');
    const celebration = screen.getByRole('dialog', { name: m.collections['first-5'] });
    await act(async () => {
      fireEvent.click(within(celebration).getByRole('button', { name: m.celebrate.share }));
    });
    expect(
      screen.queryByRole('dialog', { name: m.collections['first-5'] }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: m.share.title })).toBeInTheDocument();
  });
});

describe('Sharing any time from the summary card (SPEC.md §5.6)', () => {
  it('offers "Kartını paylaş" once there is a country, and opens the share card', async () => {
    URL.createObjectURL = jest.fn(() => 'blob:card');
    URL.revokeObjectURL = jest.fn();
    await renderMap(fakeRepository().repository);
    expect(screen.queryByRole('button', { name: m.share.open })).not.toBeInTheDocument();

    cleanup();
    const one = [
      { countryCode: 'TR', status: 'visited' as const, createdAt: '2024-01-01T00:00:00.000Z' },
    ];
    await renderMap(fakeRepository(one).repository);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.share.open }));
    });
    expect(screen.getByRole('dialog', { name: m.share.title })).toBeInTheDocument();
  });
});
