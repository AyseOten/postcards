import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { TravelList } from '@postcards/core';
import { getMessages } from '@postcards/i18n';
import { CuratedPanel } from '../components/explore/CuratedPanel';
import { TipsPanel } from '../components/explore/TipsPanel';

const m = getMessages('tr');

function setup(initial: TravelList[] = []) {
  let lists = initial;
  const onSave = async (list: TravelList) => {
    lists = lists.some((l) => l.id === list.id)
      ? lists.map((l) => (l.id === list.id ? list : l))
      : [...lists, list];
    view.rerender(<CuratedPanel code="JP" lists={lists} onSave={onSave} />);
    return true;
  };
  const view = render(<CuratedPanel code="JP" lists={lists} onSave={onSave} />);
  return { current: () => lists };
}

describe('Postcards picks (Phase 2 spec §5.7)', () => {
  it('shows the curated lists with when they were last checked', () => {
    setup();
    expect(screen.getByRole('heading', { name: m.curated.title })).toBeInTheDocument();
    const buy = screen.getByRole('group', { name: 'Alınacaklar' });
    expect(within(buy).getByText('Japon güneş kremleri')).toBeInTheDocument();
    expect(within(buy).getByText(/Son kontrol: Aralık 2026/)).toBeInTheDocument();
  });

  it('adds one pick to my list, then marks it as in my list', async () => {
    const store = setup();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Japon güneş kremleri listene ekle' }));
    });
    expect(store.current()).toEqual([
      expect.objectContaining({
        kind: 'buy',
        items: [
          expect.objectContaining({
            name: 'Japon güneş kremleri',
            note: 'Biore, Anessa, Skin Aqua; eczanelerde',
          }),
        ],
      }),
    ]);
    expect(
      within(screen.getByRole('group', { name: 'Alınacaklar' })).getByText(m.curated.inList),
    ).toBeInTheDocument();
  });

  it('"Hepsini ekle" adds only what is missing', async () => {
    const store = setup([
      {
        id: 'mine',
        countryCode: 'JP',
        kind: 'eat',
        items: [{ id: 'r', name: 'ramen', done: true }],
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
    ]);
    const eat = screen.getByRole('group', { name: 'Yenecekler' });
    await act(async () => {
      fireEvent.click(within(eat).getByRole('button', { name: m.curated.addAll }));
    });
    const names = store.current()[0]?.items.map((i) => i.name);
    expect(names?.[0]).toBe('ramen');
    expect(names).toHaveLength(5);
    expect(within(eat).getByText('4 öneri listene eklendi')).toBeInTheDocument();
  });

  it('shows nothing for a country without picks', () => {
    const { container } = render(<CuratedPanel code="BT" lists={[]} onSave={async () => true} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('Good to know (Phase 2 spec §5.7a)', () => {
  it('shows tips with their topic, leaving the visa note to "Kısaca"', () => {
    render(<TipsPanel code="JP" />);
    expect(screen.getByRole('heading', { name: m.curated.tipsTitle })).toBeInTheDocument();
    expect(screen.getByText(m.curated.topics.season)).toBeInTheDocument();
    expect(screen.getByText(/Bahşiş verilmez/)).toBeInTheDocument();
    expect(screen.queryByText(/Türk pasaportuyla/)).not.toBeInTheDocument();
    expect(screen.getByText(/Seyahatten önce resmî kaynaktan kontrol et/)).toBeInTheDocument();
  });

  it('shows Singapore’s rules and fines', () => {
    render(<TipsPanel code="SG" />);
    expect(screen.getByText(m.curated.topics.laws)).toBeInTheDocument();
    expect(screen.getByText(/Sakız satmak/)).toBeInTheDocument();
  });

  it('shows the Vatican dress code', () => {
    render(<TipsPanel code="VA" />);
    expect(screen.getByText(/omuzlar ve dizler kapalı/)).toBeInTheDocument();
  });
});
