import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { CountryMark } from '@postcards/core';
import { getMessages } from '@postcards/i18n';
import { ShareCard, ShareCardDialog, type CardRenderer } from '../components/passport/ShareCard';
import { setAnalyticsSink, type AnalyticsEvent } from '../lib/analytics';
import { CARD_STAMPS, shareCardModel } from '../lib/share-card/model';

const m = getMessages('tr');
let clock = 0;
const mark = (countryCode: string, status: CountryMark['status'] = 'visited'): CountryMark => ({
  countryCode,
  status,
  createdAt: new Date(Date.UTC(2025, 0, 1, 0, 0, (clock += 1))).toISOString(),
  note: 'gizli not',
  firstVisitYear: 2019,
});

describe('shareCardModel (SPEC.md §5.6)', () => {
  it('shows the title, the three numbers and the newest stamps first', () => {
    const model = shareCardModel(
      [mark('TR'), mark('FR'), mark('JP', 'lived'), mark('IS', 'wishlist'), mark('AQ')],
      m,
      'tr',
      'post',
      'example.org',
    );
    expect(model).toMatchObject({
      width: 1080,
      height: 1350,
      heading: m.passport.title,
      title: m.titles['weekend-explorer'],
      numbers: [
        { value: '3', label: m.stats.countries },
        { value: '%2', label: m.stats.world },
        { value: '3/7', label: m.stats.continents },
      ],
      stamps: ['JP', 'FR', 'TR'],
      stampNames: ['Japonya', 'Fransa', 'Türkiye'],
      moreStamps: 0,
      footer: 'example.org',
    });
  });

  it('never paints the wishlist and never carries notes or years', () => {
    const model = shareCardModel([mark('TR'), mark('IS', 'wishlist')], m, 'tr', 'story', 'x');
    expect(model.painted).toEqual([{ code: 'TR', status: 'visited' }]);
    expect(JSON.stringify(model)).not.toMatch(/gizli|2019|IS/);
    expect(model.height).toBe(1920);
  });

  it(`keeps ${CARD_STAMPS} stamps and counts the rest`, () => {
    const codes = ['TR', 'FR', 'DE', 'IT', 'ES', 'PT', 'GR', 'JP'];
    const model = shareCardModel(
      codes.map((c) => mark(c)),
      m,
      'tr',
      'post',
      'x',
    );
    expect(model.stamps).toEqual(['JP', 'GR', 'PT', 'ES', 'IT', 'DE']);
    expect(model.moreStamps).toBe(2);
  });
});

describe('ShareCard dialog', () => {
  let events: AnalyticsEvent[] = [];
  beforeEach(() => {
    events = [];
    setAnalyticsSink((event) => events.push(event));
    URL.createObjectURL = jest.fn(() => 'blob:card');
    URL.revokeObjectURL = jest.fn();
  });
  afterEach(() => setAnalyticsSink(undefined));

  async function openCard(renderer: CardRenderer) {
    render(<ShareCard marks={[mark('TR'), mark('JP')]} render={renderer} />);
    const opener = screen.getByRole('button', { name: m.share.open });
    await act(async () => {
      fireEvent.click(opener);
    });
    return { opener, dialog: screen.getByRole('dialog', { name: m.share.title }) };
  }

  it('makes a post, then a story, and offers the image to download', async () => {
    const renderer = jest.fn<Promise<Blob>, Parameters<CardRenderer>>(
      async () => new Blob(['png'], { type: 'image/png' }),
    );
    const { dialog } = await openCard(renderer);
    expect(renderer.mock.calls[0]?.[0].format).toBe('post');
    const image = within(dialog).getByRole('img');
    expect(image).toHaveAttribute('src', 'blob:card');
    expect(image).toHaveAccessibleName(/Hafta Sonu Kâşifi, 2 ülke/);

    const download = within(dialog).getByRole('link', { name: m.share.download });
    expect(download).toHaveAttribute('download', 'postcards-post.png');
    fireEvent.click(download);
    expect(events).toEqual([
      { name: 'card_downloaded', format: 'post', method: 'download', source: 'passport' },
    ]);

    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: m.share.story }));
    });
    expect(renderer.mock.calls.at(-1)?.[0].format).toBe('story');
    expect(within(dialog).getByRole('link', { name: m.share.download })).toHaveAttribute(
      'download',
      'postcards-story.png',
    );
  });

  it('says so when the card cannot be made', async () => {
    const { dialog } = await openCard(async () => {
      throw new Error('no canvas');
    });
    expect(within(dialog).getByRole('alert')).toHaveTextContent(m.share.error);
  });

  it('closes with Escape and gives focus back to the button', async () => {
    const { opener } = await openCard(async () => new Blob(['png']));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });
});

describe('ShareCardDialog from a celebration', () => {
  it('puts the moment on the card instead of "Pasaportum" and counts the source', async () => {
    URL.createObjectURL = jest.fn(() => 'blob:card');
    URL.revokeObjectURL = jest.fn();
    const events: AnalyticsEvent[] = [];
    setAnalyticsSink((event) => events.push(event));
    const renderer = jest.fn<Promise<Blob>, Parameters<CardRenderer>>(
      async () => new Blob(['png']),
    );
    render(
      <ShareCardDialog
        marks={[mark('TR')]}
        source="celebration"
        heading="İlk 5 Ülke tamamlandı"
        onClose={() => {}}
        render={renderer}
      />,
    );
    await act(async () => {});
    expect(renderer.mock.calls[0]?.[0].heading).toBe('İlk 5 Ülke tamamlandı');
    fireEvent.click(screen.getByRole('link', { name: m.share.download }));
    expect(events).toEqual([
      { name: 'card_downloaded', format: 'post', method: 'download', source: 'celebration' },
    ]);
    setAnalyticsSink(undefined);
  });
});
