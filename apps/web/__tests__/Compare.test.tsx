import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { getMapViewBox, type CountryCode, type CountryMark } from '@postcards/core';
import type { MarksRepository } from '@postcards/data';
import { format, getMessages } from '@postcards/i18n';
import ComparePage from '../app/[lang]/friends/compare/page';
import { CompareCreate } from '../components/compare/CompareCreate';
import { CompareView } from '../components/compare/CompareView';
import { buildPlaces } from '../components/map/places';
import { WorldMap } from '../components/map/WorldMap';
import { setAnalyticsSink, type AnalyticsEvent } from '../lib/analytics';

const m = getMessages('tr');
let clock = 0;
const mark = (countryCode: string, status: CountryMark['status'] = 'visited'): CountryMark => ({
  countryCode,
  status,
  createdAt: new Date(Date.UTC(2025, 0, 1, 0, 0, (clock += 1))).toISOString(),
  note: 'gizli not',
  firstVisitYear: 2019,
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

let events: AnalyticsEvent[] = [];
beforeEach(() => {
  events = [];
  setAnalyticsSink((event) => events.push(event));
});
afterEach(() => setAnalyticsSink(undefined));

describe('Friends tab: create a compare link (SPEC.md §5.12)', () => {
  async function renderCreate(marks: CountryMark[]) {
    render(<CompareCreate repository={repo(marks)} />);
    await act(async () => {});
  }

  it('shows my own map summary on top, as the friend will see it', async () => {
    await renderCreate([mark('JP'), mark('TR')]);
    const mine = screen.getByRole('region', { name: m.compare.yourMap });
    const summary = within(mine).getByRole('region', { name: m.stats.label });
    expect(within(summary).getByText(m.stats.countries).nextSibling).toHaveTextContent('2');
  });

  it('shows postcards of my latest countries on the hero', async () => {
    render(
      <CompareCreate
        repository={repo([mark('JP'), mark('TR')])}
        photos={{ JP: { src: 'https://example.org/jp.jpg' } }}
      />,
    );
    await act(async () => {});
    const hero = screen.getByRole('region', { name: m.compare.title });
    expect(hero.querySelector('img[src="https://example.org/jp.jpg"]')).not.toBeNull();
    expect(within(hero).getByText('Japonya')).toBeInTheDocument();
  });

  it('explains the three steps beside the form', async () => {
    await renderCreate([mark('JP')]);
    const steps = screen.getByRole('region', { name: m.compare.steps.title });
    expect(
      within(steps)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([
      expect.stringContaining(m.compare.steps.create),
      expect.stringContaining(m.compare.steps.send),
      expect.stringContaining(m.compare.steps.compare),
    ]);
  });

  it('asks for a few marks first when the map is empty', async () => {
    await renderCreate([]);
    expect(screen.getByText(m.compare.needMarks)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: m.compare.toMap })).toHaveAttribute('href', '/tr');
  });

  it('shows the privacy note and builds a link with codes only', async () => {
    await renderCreate([mark('TR', 'lived'), mark('JP'), mark('IS', 'wishlist')]);
    expect(screen.getByText(m.compare.privacy)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(m.compare.nickname), { target: { value: 'Ayşe' } });
    fireEvent.click(screen.getByRole('button', { name: m.compare.create }));

    const link = screen.getByLabelText(m.compare.link) as HTMLInputElement;
    expect(link.value).toBe('http://localhost/friends/compare?v=1&n=Ay%C5%9Fe&c=JP,TR&w=IS');
    expect(link.value).not.toMatch(/gizli|2019|2025/);
    expect(events).toEqual([{ name: 'compare_created' }]);
  });

  it('keeps the nickname to 20 characters', async () => {
    await renderCreate([mark('JP')]);
    const input = screen.getByLabelText(m.compare.nickname) as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'ğ'.repeat(30) } });
    expect(input.value).toBe('ğ'.repeat(20));
  });

  it('copies the link and says so', async () => {
    const writeText = jest.fn(async () => {});
    Object.assign(navigator, { clipboard: { writeText } });
    await renderCreate([mark('JP')]);
    fireEvent.click(screen.getByRole('button', { name: m.compare.create }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.compare.copy }));
    });
    expect(writeText).toHaveBeenCalledWith('http://localhost/friends/compare?v=1&c=JP');
    expect(screen.getByText(m.compare.copied)).toBeInTheDocument();
    expect(events).toContainEqual({ name: 'compare_shared', method: 'copy' });
  });
});

describe('Compare page (SPEC.md §5.12)', () => {
  const them = { nickname: 'Ayşe', been: ['TR', 'JP', 'PE', 'AQ'], wishlist: ['IS', 'NO'] };

  async function renderCompare(marks: CountryMark[]) {
    const repository = repo(marks);
    const utils = render(
      <CompareView
        them={them}
        places={buildPlaces('tr')}
        world={getMapViewBox()}
        repository={repository}
      >
        <WorldMap />
      </CompareView>,
    );
    await act(async () => {});
    return { ...utils, repository };
  }

  const css = (container: HTMLElement) =>
    Array.from(container.querySelectorAll('style'))
      .map((s) => s.textContent)
      .join('\n');

  it('greets a newcomer with the friend’s count, without Antarctica, and changes nothing', async () => {
    const { container, repository } = await renderCompare([]);
    expect(
      screen.getByRole('heading', { name: 'Ayşe 3 ülke gezdi. Sen kaç tane?' }),
    ).toBeInTheDocument();
    expect(css(container)).toContain(
      'path[data-code="JP"],[data-code="JP"]>circle[data-dot]{fill:var(--compare-them-map-fill)',
    );
    expect(repository.upsert).not.toHaveBeenCalled();
    expect(events).toEqual([{ name: 'compare_opened', hasMarks: false }]);
  });

  it('puts the two of you side by side with the match, shared stamps and continents', async () => {
    await renderCompare([mark('TR'), mark('FR'), mark('IS', 'wishlist')]);
    const pair = screen.getByRole('region', { name: m.compare.sideBySide });
    expect(pair).toHaveTextContent(m.compare.you);
    expect(pair).toHaveTextContent('Ayşe');
    // Both have been to Türkiye; five places between the two maps (with Antarctica): %20.
    expect(pair).toHaveTextContent('%20 uyum · 1 ortak ülke');
    expect(screen.getByText(format(m.compare.sharedStamps, { count: 1 }))).toBeInTheDocument();

    const continents = screen.getByRole('table', { name: m.compare.continentsTitle });
    const europe = within(continents).getByRole('row', { name: /Avrupa/ });
    const [me, them] = within(europe).getAllByRole('cell');
    expect(me?.textContent).toMatch(/^%\d+$/);
    fireEvent.click(screen.getByRole('button', { name: m.compare.unitCount }));
    // France only: Türkiye counts in Asia in the country data.
    expect(me).toHaveTextContent('1');
    expect(them).toHaveTextContent(/\d/);
  });

  it('draws a dream route from my home to each shared wish, only with a home and points', async () => {
    const points = { TR: { x: 500, y: 200 }, IS: { x: 400, y: 100 }, NO: { x: 450, y: 110 } };
    const view = (marks: CountryMark[]) =>
      render(
        <CompareView
          them={them}
          places={buildPlaces('tr')}
          world={getMapViewBox()}
          points={points}
          repository={repo(marks)}
        >
          <WorldMap />
        </CompareView>,
      );
    const lived = view([mark('TR', 'lived'), mark('IS', 'wishlist')]);
    await act(async () => {});
    // Iceland is wanted by both; Norway only by Ayşe.
    expect(lived.container.querySelectorAll('svg[data-map-overlay] path')).toHaveLength(1);
    lived.unmount();

    const visitor = view([mark('TR'), mark('IS', 'wishlist')]);
    await act(async () => {});
    expect(visitor.container.querySelector('svg[data-map-overlay]')).toBeNull();
  });

  it('shows only one group on the map when its filter is chosen', async () => {
    const { container } = await renderCompare([mark('TR'), mark('FR')]);
    const filters = screen.getByRole('group', { name: m.compare.mapFilter });
    fireEvent.click(within(filters).getByRole('button', { name: /^İkiniz de \d+$/ }));
    expect(css(container)).toContain('compare-both-map-fill');
    expect(css(container)).not.toContain('compare-them-map-fill');
  });

  it('splits both maps into four groups with counts and lists the places to go together', async () => {
    const { container } = await renderCompare([
      mark('TR'),
      mark('FR'),
      mark('IS', 'wishlist'),
      mark('PE', 'wishlist'),
    ]);
    expect(screen.getByRole('heading', { name: 'Ayşe ile haritanız' })).toBeInTheDocument();
    const legend = screen.getByRole('list', { name: m.compare.legend });
    expect(legend).toHaveTextContent(`${m.compare.both} 1`);
    expect(legend).toHaveTextContent(`${m.compare.me} 1`);
    expect(legend).toHaveTextContent('Sadece Ayşe 3');
    expect(legend).toHaveTextContent(`${m.compare.together} 1`);

    const together = screen.getByRole('region', { name: 'Birlikte gidebileceğiniz 1 ülke' });
    expect(within(together).getByText('İzlanda')).toBeInTheDocument();
    expect(css(container)).toContain(
      '[data-code="IS"]>circle[data-dot]{fill:var(--compare-together-map-fill)',
    );
  });

  it('marks the viewer’s own country from the menu and counts it', async () => {
    const { container, repository } = await renderCompare([]);
    await act(async () => {
      fireEvent.click(container.querySelector('[data-code="JP"]') as Element);
    });
    // A tap only opens the menu (SPEC.md §5.1).
    expect(repository.upsert).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(
        within(screen.getByRole('dialog', { name: 'Japonya' })).getByRole('button', {
          name: m.status.visited,
        }),
      );
    });
    expect(repository.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ countryCode: 'JP', status: 'visited' }),
    );
    expect(screen.getByRole('heading', { name: 'Ayşe ile haritanız' })).toBeInTheDocument();
    expect(css(container)).toContain(
      '[data-code="JP"]>circle[data-dot]{fill:var(--compare-both-map-fill)',
    );
    expect(events).toEqual([
      { name: 'compare_opened', hasMarks: false },
      { name: 'country_marked', status: 'visited', source: 'compare' },
    ]);
  });

  it('offers a reply link made from the viewer’s own map', async () => {
    await renderCompare([mark('FR')]);
    const reply = screen.getByRole('region', { name: m.compare.reply });
    fireEvent.click(within(reply).getByRole('button', { name: m.compare.reply }));
    expect((within(reply).getByLabelText(m.compare.link) as HTMLInputElement).value).toBe(
      'http://localhost/friends/compare?v=1&c=FR',
    );
    expect(events).toContainEqual({ name: 'compare_answered' });
  });

  it('shows a friendly message for a broken link', async () => {
    render(
      await ComparePage({
        params: Promise.resolve({ lang: 'tr' }),
        searchParams: Promise.resolve({ c: 'JP' }),
      }),
    );
    expect(screen.getByRole('heading', { name: m.compare.broken })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: m.compare.ownMap })).toHaveAttribute('href', '/tr');
  });
});

describe('Compare page menu', () => {
  it('closes the menu with a tap on the map without marking that country', async () => {
    const repository = {
      list: jest.fn(async () => []),
      upsert: jest.fn(async () => {}),
      remove: jest.fn(async () => {}),
    };
    const { container } = render(
      <CompareView
        them={{ nickname: 'Can', been: ['TR'], wishlist: [] }}
        places={buildPlaces('tr')}
        world={getMapViewBox()}
        repository={repository}
      >
        <WorldMap />
      </CompareView>,
    );
    await act(async () => {});
    const at = (code: string) => container.querySelector(`[data-code="${code}"]`) as Element;
    await act(async () => {
      fireEvent.click(at('JP'));
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    await act(async () => {
      fireEvent.pointerDown(at('FR'), { pointerId: 2, pointerType: 'touch' });
      fireEvent.pointerUp(at('FR'), { pointerId: 2, pointerType: 'touch' });
      fireEvent.click(at('FR'));
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(repository.upsert).not.toHaveBeenCalled();
  });
});
