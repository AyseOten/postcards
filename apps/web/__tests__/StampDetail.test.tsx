import { act, render, screen } from '@testing-library/react';
import type { CountryMark, Postcard, Trip } from '@postcards/core';
import type { MarksRepository, PostcardsRepository, TripsRepository } from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { StampDetail } from '../components/passport/StampDetail';

const push = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const m = getMessages('tr');
const at = '2026-01-01T00:00:00.000Z';

function repos(
  marks: CountryMark[],
  trips: Partial<Trip>[] = [],
  memories: Partial<Postcard>[] = [],
) {
  return {
    marks: {
      list: async () => marks,
      upsert: jest.fn(),
      remove: jest.fn(),
    } as unknown as MarksRepository,
    trips: { list: async () => trips as Trip[] } as unknown as TripsRepository,
    memories: { list: async () => memories as Postcard[] } as unknown as PostcardsRepository,
  };
}

async function open(code: string, r: ReturnType<typeof repos>) {
  render(<StampDetail code={code} outlines={[code]} {...r} />);
  await act(async () => {});
}

describe('stamp detail (Stitch design, 2026-12-09)', () => {
  it('shows the stamp’s status, year, trips and memories, and links to the country page', async () => {
    await open(
      'PT',
      repos(
        [
          { countryCode: 'PT', status: 'visited', firstVisitYear: 2024, createdAt: at },
          { countryCode: 'DE', status: 'visited', createdAt: '2026-01-02T00:00:00.000Z' },
        ],
        [{ id: 't', stops: [{ id: 's', countryCode: 'PT' }] }],
        [
          { id: 'a', countryCode: 'PT' },
          { id: 'b', countryCode: 'PT' },
        ],
      ),
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Portekiz' })).toBeInTheDocument();
    expect(screen.getByText('Gittim · 2024')).toBeInTheDocument();
    expect(screen.getByText(m.stampDetail.trips).nextSibling).toHaveTextContent('1');
    expect(screen.getByText(m.stampDetail.memories).nextSibling).toHaveTextContent('2');
    expect(screen.getByRole('link', { name: m.stampDetail.countryPage })).toHaveAttribute(
      'href',
      '/tr/explore/pt',
    );
    expect(screen.getByText('2 / 2 pul')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Almanya' })).toHaveAttribute(
      'href',
      '/tr/passport/de',
    );
  });

  it('shows a wished-for country as a locked stamp with what unlocks it', async () => {
    await open('IS', repos([{ countryCode: 'IS', status: 'wishlist', createdAt: at }]));
    expect(screen.getByText(m.stampDetail.locked)).toBeInTheDocument();
    expect(screen.getByText(m.stampDetail.lockedNote)).toBeInTheDocument();
  });
});
