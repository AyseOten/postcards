import type { TravelList } from '../lists';
import { tripFromRoute } from './from-route';

const now = new Date('2026-12-09T10:00:00.000Z');
const route: TravelList = {
  id: 'r',
  countryCode: 'ES',
  kind: 'route',
  title: 'Endülüs',
  items: [
    { id: 'a', name: 'Sevilla', days: 3, done: false },
    { id: 'b', name: 'Granada', days: 2, done: false },
    { id: 'c', name: 'Córdoba', done: false },
  ],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};
let n = 0;
const ids = { trip: 't', stop: () => `s${++n}` };

describe('tripFromRoute (2026-12-09)', () => {
  it('makes an undated trip with the route’s stops in order and its title', () => {
    const trip = tripFromRoute(route, ids, now);
    expect(trip?.title).toBe('Endülüs');
    expect(trip?.start).toBeUndefined();
    expect(trip?.stops.map((s) => [s.countryCode, s.place, s.arrival])).toEqual([
      ['ES', 'Sevilla', undefined],
      ['ES', 'Granada', undefined],
      ['ES', 'Córdoba', undefined],
    ]);
  });

  it('dates each stop from a start day and its days, one day when none is set', () => {
    const trip = tripFromRoute(route, ids, now, '2027-04-28');
    expect(trip?.stops.map((s) => [s.arrival, s.departure])).toEqual([
      ['2027-04-28', '2027-05-01'],
      ['2027-05-01', '2027-05-03'],
      ['2027-05-03', '2027-05-04'],
    ]);
    expect([trip?.start, trip?.end]).toEqual(['2027-04-28', '2027-05-04']);
  });

  it('makes nothing from an empty route or another kind of list', () => {
    expect(tripFromRoute({ ...route, items: [] }, ids, now)).toBeUndefined();
    expect(tripFromRoute({ ...route, kind: 'buy' }, ids, now)).toBeUndefined();
  });
});
