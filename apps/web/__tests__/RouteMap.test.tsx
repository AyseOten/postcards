import { render, screen } from '@testing-library/react';
import type { Trip } from '@postcards/core';
import { RouteMap } from '../components/trips/RouteMap';

const trip = (extra: Partial<Trip>): Trip => ({
  id: 't',
  title: 'Asya',
  stops: [],
  flights: [],
  expenses: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});

describe('the route map on a trip page (Phase 3 spec §5.5)', () => {
  it('names the route, draws each flight and shares a label for nearby airports', () => {
    const { container } = render(
      <RouteMap
        trip={trip({
          stops: [
            { id: 'a', countryCode: 'JP' },
            { id: 'b', countryCode: 'KR', transport: 'flight' },
          ],
          flights: [
            { id: 'f', from: 'IST', to: 'HND' },
            { id: 'g', from: 'NRT', to: 'ICN' },
          ],
        })}
      />,
    );
    expect(
      screen.getByRole('img', { name: 'Rota haritası: Japonya → Güney Kore' }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('path[d^="M"][d*="Q"]')).toHaveLength(2);
    expect(screen.getByText(/HND · NRT|NRT · HND/)).toBeInTheDocument();
  });

  it('draws nothing for a trip without places', () => {
    const { container } = render(<RouteMap trip={trip({})} />);
    expect(container).toBeEmptyDOMElement();
  });
});
