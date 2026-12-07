import { render } from '@testing-library/react';
import { listMarkable } from '@postcards/core';
import { STAMP_INKS } from '@postcards/tokens';
import { PostageStamp, stampInk } from '../components/passport/PostageStamp';

const stamp = (props: Partial<Parameters<typeof PostageStamp>[0]> = {}) =>
  render(<PostageStamp code="JP" name="Japonya" {...props} />).container.firstElementChild;

describe('passport stamp (Phase 1 spec §5.5, ADR 0025)', () => {
  it('draws the outline from the stamp route, the name, and the first-visit year on the postmark', () => {
    const el = stamp({ year: 2019 });
    expect(
      el?.querySelector<HTMLElement>('[style*="--shape"]')?.style.getPropertyValue('--shape'),
    ).toBe('url(/api/stamp/jp)');
    expect(el).toHaveTextContent('Japonya');
    expect(el).toHaveTextContent('2019');
  });

  it('shows the country code on the postmark when there is no first-visit year', () => {
    expect(stamp()).toHaveTextContent('JP');
  });

  it('shows the code instead of an outline for a place drawn as a dot', () => {
    const el = stamp({ code: 'MC', name: 'Monako', outline: false });
    expect(el?.querySelector('[style*="--shape"]')).toBeNull();
    expect(el).toHaveTextContent('MC');
  });

  it('is faded and without a postmark before a visit', () => {
    const el = stamp({ state: 'unvisited', year: 2019 });
    expect(el).toHaveAttribute('data-state', 'unvisited');
    expect(el).not.toHaveTextContent('2019');
  });

  it('gives a rare country a gold edge, only once visited', () => {
    expect(stamp({ code: 'TV', name: 'Tuvalu' })).toHaveAttribute('data-rare');
    expect(stamp({ code: 'TV', name: 'Tuvalu', state: 'unvisited' })).not.toHaveAttribute(
      'data-rare',
    );
    expect(stamp()).not.toHaveAttribute('data-rare');
  });

  it('picks the ink from the country code: always the same, every ink in use', () => {
    expect(stampInk('JP')).toBe(stampInk('JP'));
    const used = new Set(listMarkable().map((c) => stampInk(c.code)));
    expect([...used].sort()).toEqual([...STAMP_INKS].sort());
  });
});
