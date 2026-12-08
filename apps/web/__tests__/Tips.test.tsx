import { act, fireEvent, render, screen } from '@testing-library/react';
import type { TravelList } from '@postcards/core';
import { getMessages } from '@postcards/i18n';
import { ListsPanel } from '../components/explore/ListsPanel';
import { TipsPanel } from '../components/explore/TipsPanel';

const m = getMessages('tr');

describe('Postcards picks as "+ item" chips under a list (2026-12-08 design)', () => {
  function setup(initial: TravelList[] = []) {
    let lists = initial;
    const onSave = async (list: TravelList) => {
      lists = lists.some((l) => l.id === list.id)
        ? lists.map((l) => (l.id === list.id ? list : l))
        : [...lists, list];
      view.rerender(
        <ListsPanel code="JP" lists={lists} onSave={onSave} onRemove={async () => true} />,
      );
      return true;
    };
    const view = render(
      <ListsPanel code="JP" lists={lists} onSave={onSave} onRemove={async () => true} />,
    );
    return { current: () => lists };
  }

  it('offers the picks for the open list and adds one with a tap, then hides it', async () => {
    const store = setup();
    expect(screen.getByText(m.lists.suggested)).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Japon güneş kremleri listene ekle' }));
    });
    expect(store.current()).toEqual([
      expect.objectContaining({
        kind: 'buy',
        items: [expect.objectContaining({ name: 'Japon güneş kremleri' })],
      }),
    ]);
    expect(
      screen.queryByRole('button', { name: 'Japon güneş kremleri listene ekle' }),
    ).not.toBeInTheDocument();
  });

  it('shows no picks for a country without them', () => {
    render(
      <ListsPanel code="BT" lists={[]} onSave={async () => true} onRemove={async () => true} />,
    );
    expect(screen.queryByText(m.lists.suggested)).not.toBeInTheDocument();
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

  it('shows Germany’s four tips like the design', () => {
    render(<TipsPanel code="DE" />);
    for (const topic of ['season', 'money', 'transport', 'customs'] as const)
      expect(screen.getByText(m.curated.topics[topic])).toBeInTheDocument();
  });
});
