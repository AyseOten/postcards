import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type {
  CommunityScore,
  CountryCode,
  CountryMark,
  CountryRating,
  Postcard,
} from '@postcards/core';
import type {
  CommunityRatingsRepository,
  MarksRepository,
  PostcardsRepository,
  RatingsRepository,
} from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { CountryPage } from '../components/explore/CountryPage';

const push = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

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

const communityRepo = (scores: CommunityScore[] | undefined): CommunityRatingsRepository => ({
  forCountry: jest.fn(async () => scores),
});

async function open(
  marks: CountryMark[],
  ratings: CountryRating[] = [],
  community: CommunityScore[] | undefined = undefined,
) {
  const repos = { marks: marksRepo(marks), ratings: ratingsRepo(ratings) };
  render(
    <CountryPage
      code="JP"
      name="Japonya"
      marks={repos.marks}
      ratings={repos.ratings}
      community={communityRepo(community)}
    />,
  );
  await act(async () => {});
  return repos;
}

const group = (name: RegExp) => screen.getByRole('radiogroup', { name });

describe('country page (Phase 2 spec §5.1)', () => {
  it('shows the country, its continent and the three statuses', async () => {
    await open([mark('JP', 'visited')]);
    expect(screen.getByRole('heading', { level: 1, name: 'Japonya' })).toBeInTheDocument();
    const crumbs = screen.getByRole('navigation', { name: m.countryPage.crumbs });
    expect(crumbs).toHaveTextContent(`${m.explore.title}/${m.continents.AS}/Japonya`);
    expect(within(crumbs).getByRole('link', { name: m.explore.title })).toHaveAttribute(
      'href',
      '/tr/explore',
    );
    // The back link of the 2026-12-07 fix stays first.
    expect(within(crumbs).getByRole('link', { name: m.countryPage.back })).toHaveAttribute(
      'href',
      '/tr/explore',
    );
    expect(
      within(screen.getByRole('region', { name: 'Japonya' })).getByText(m.continents.AS),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: m.status.visited })).toHaveAttribute(
      'aria-pressed',
      'true',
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

describe('first-visit year (2026-12-08 design)', () => {
  it('is not asked on the country page; the map card, "Bu yıl" and trips set it', async () => {
    await open([mark('JP', 'visited')]);
    expect(screen.queryByRole('combobox', { name: m.detail.year })).not.toBeInTheDocument();
  });
});

describe('community ratings (Phase 2 spec §6)', () => {
  it("shows everyone's average under a category that has enough raters", async () => {
    await open([mark('JP', 'visited')], [], [{ category: 'food', average: 4.8, raters: 1240 }]);
    expect(screen.getByText('Herkes 4,8 · 1.240 kişi')).toBeInTheDocument();
    expect(screen.queryByText(m.ratings.communityNone)).not.toBeInTheDocument();
  });

  it('shows it on a wishlist country too, where the user cannot rate yet', async () => {
    await open([mark('JP', 'wishlist')], [], [{ category: 'food', average: 4, raters: 20 }]);
    expect(screen.getByText('Herkes 4,0 · 20 kişi')).toBeInTheDocument();
  });

  it('says there are not enough ratings yet when no category has 20', async () => {
    await open([mark('JP', 'visited')], [], []);
    expect(screen.getByText(m.ratings.communityNone)).toBeInTheDocument();
  });

  it('shows no community line while offline', async () => {
    await open([mark('JP', 'visited')], [], undefined);
    expect(screen.queryByText(m.ratings.communityNone)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Herkes /)).not.toBeInTheDocument();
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

describe('photo, "Kısaca" and tips (ADR 0022, Phase 2 spec §5.1, §5.7a)', () => {
  const photo = {
    url: 'https://thumb.wikimedia.org/x.jpg',
    page: 'https://commons.wikimedia.org/wiki/File:x.jpg',
    author: 'JurriaanH',
    licence: 'CC BY-SA 3.0',
    width: 1920,
    height: 1280,
  };

  it('shows the photo credit, the currency, the visa for a Turkish passport and the tips', async () => {
    render(
      <CountryPage
        code="JP"
        name="Japonya"
        marks={marksRepo()}
        ratings={ratingsRepo()}
        facts={{ currencies: ['JPY'], photo }}
      />,
    );
    await act(async () => {});
    expect(
      screen.getByRole('link', { name: 'Fotoğraf: JurriaanH · CC BY-SA 3.0' }),
    ).toHaveAttribute('href', 'https://commons.wikimedia.org/wiki/File:x.jpg');
    // The heading sits in a row with "Son kontrol"; the facts are its parent's parent.
    const facts = screen.getByRole('heading', { name: m.facts.title }).parentElement
      ?.parentElement as HTMLElement;
    expect(within(facts).getByText(/JPY/)).toBeInTheDocument();
    expect(within(facts).getByText(m.facts.visa)).toBeInTheDocument();
    expect(within(facts).getByText('90 güne kadar vize gerekmez')).toBeInTheDocument();
    expect(within(facts).getByRole('link', { name: /Resmî kaynak/ })).toHaveAttribute(
      'href',
      'https://www.mofa.go.jp/j_info/visit/visa/short/novisa.html',
    );
    // The visa note is in "Kısaca", not again in the tips below it.
    expect(screen.getByRole('heading', { name: m.curated.tipsTitle })).toBeInTheDocument();
    expect(screen.getByText(/Bahşiş verilmez/)).toBeInTheDocument();
    expect(screen.queryByText(/Türk pasaportuyla turistik/)).not.toBeInTheDocument();
  });

  it('links to the foreign ministry where Postcards has no visa note', async () => {
    // Peru: no visa note and no tips in the Postcards content.
    render(<CountryPage code="PE" name="Peru" marks={marksRepo()} ratings={ratingsRepo()} />);
    await act(async () => {});
    expect(screen.getByRole('link', { name: /Dışişleri’nden bak/ })).toHaveAttribute(
      'href',
      'https://www.konsolosluk.gov.tr/',
    );
    expect(screen.queryByRole('heading', { name: m.curated.tipsTitle })).not.toBeInTheDocument();
  });

  it('shows the daily rate in the home currency, Schengen visa numbers and the visa cascade', async () => {
    const saved = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ date: '2026-12-05', perEuro: { TRY: 41.2345 } }),
    }) as unknown as typeof fetch;
    try {
      render(
        <CountryPage
          code="GR"
          name="Yunanistan"
          marks={marksRepo()}
          ratings={ratingsRepo()}
          facts={{ currencies: ['EUR'] }}
        />,
      );
      await act(async () => {});
      const facts = screen.getByRole('heading', { name: m.facts.title }).parentElement
        ?.parentElement as HTMLElement;
      expect(within(facts).getByText(/€1 = ₺41,23/)).toBeInTheDocument();
      expect(within(facts).getByText('Günlük kur · 5 Ara')).toBeInTheDocument();
      expect(within(facts).getByText('Schengen vizesi · Türkiye, 2024')).toBeInTheDocument();
      expect(within(facts).getByText('%74 çok girişli · %11 ret')).toBeInTheDocument();
      expect(within(facts).getByRole('link', { name: /296\.377 başvuru/ })).toHaveAttribute(
        'href',
        expect.stringContaining('home-affairs.ec.europa.eu'),
      );
      expect(within(facts).getByText(m.facts.cascade)).toBeInTheDocument();
    } finally {
      global.fetch = saved;
    }
  });

  it('shows no photo when there is none', async () => {
    await open([]);
    expect(screen.queryByRole('figure')).not.toBeInTheDocument();
  });
});

describe('memories on the country page (2026-12-10)', () => {
  const at = '2026-12-01T00:00:00.000Z';
  const postcards = (list: Postcard[]): PostcardsRepository => ({
    list: jest.fn(async () => list),
    upsert: jest.fn(async () => undefined),
    remove: jest.fn(async () => undefined),
    isStored: jest.fn(async () => true),
  });

  it('shows a memory of a country not marked yet (written on an upcoming trip)', async () => {
    const memory: Postcard = {
      id: 'p1',
      countryCode: 'JP',
      date: '2026-12',
      text: 'Shibuya Sky gün batımı',
      createdAt: at,
      updatedAt: at,
    };
    render(
      <CountryPage
        code="JP"
        name="Japonya"
        marks={marksRepo([])}
        ratings={ratingsRepo()}
        postcards={postcards([memory])}
      />,
    );
    await act(async () => {});
    expect(screen.getByRole('heading', { name: m.memories.title })).toBeInTheDocument();
    expect(screen.getByText('Shibuya Sky gün batımı')).toBeInTheDocument();
  });

  it('still hides the empty memories panel for a country you have not been to', async () => {
    render(
      <CountryPage
        code="JP"
        name="Japonya"
        marks={marksRepo([])}
        ratings={ratingsRepo()}
        postcards={postcards([])}
      />,
    );
    await act(async () => {});
    expect(screen.queryByRole('heading', { name: m.memories.title })).toBeNull();
  });
});
