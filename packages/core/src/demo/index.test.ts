import { checkTrip } from '../trips';
import { checkPostcard } from '../postcards';
import { checkList } from '../lists';
import { DEMO_TRIP_ID, demoJapanLists, demoJapanTrip } from '.';

describe('the demo Japan trip (owner, 2026-12-11)', () => {
  it('is a valid trip starting tomorrow, with valid memories', () => {
    const now = new Date('2026-12-11T10:00:00Z');
    const { trip, memories } = demoJapanTrip(now);
    expect(trip.id).toBe(DEMO_TRIP_ID);
    expect(trip.start).toBe('2026-12-12');
    expect(checkTrip(trip).ok).toBe(true);
    for (const memory of memories) expect(checkPostcard(memory).ok).toBe(true);
    for (const list of demoJapanLists(now)) expect(checkList(list).ok).toBe(true);
  });
});
