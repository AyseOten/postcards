import type { TravelList } from '../lists';
import {
  isTripDate,
  newTrip,
  STOP_PLACE_MAX_LENGTH,
  TRIP_TITLE_MAX_LENGTH,
  type Trip,
} from './index';

/** "YYYY-MM-DD" plus a number of days. */
function addDays(day: string, days: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, (d ?? 1) + days)).toISOString().slice(0, 10);
}

const clip = (text: string, max: number) => [...text.trim()].slice(0, max).join('');

/**
 * A trip from a route idea (2026-12-09, product owner): the route's stops in order, its title as
 * the trip's. Without a start date the trip is undated, and dates, flights and spending are added
 * on the trip page. With a start date, each stop gets arrival and departure from its days (one
 * day when none is set), and the trip spans them. The route idea itself stays as it is.
 */
export function tripFromRoute(
  route: TravelList,
  ids: { trip: string; stop: () => string },
  now: Date,
  start?: string,
): Trip | undefined {
  if (route.kind !== 'route' || route.items.length === 0) return undefined;
  const dated = start !== undefined && isTripDate(start);
  let day = start ?? '';
  const stops = route.items.map((item) => {
    const stop = {
      id: ids.stop(),
      countryCode: route.countryCode,
      place: clip(item.name, STOP_PLACE_MAX_LENGTH),
    };
    if (!dated) return stop;
    const arrival = day;
    day = addDays(day, item.days ?? 1);
    return { ...stop, arrival, departure: day };
  });
  const result = newTrip(
    ids.trip,
    {
      title: clip(route.title ?? '', TRIP_TITLE_MAX_LENGTH) || route.countryCode,
      stops,
      ...(dated ? { start, end: day } : {}),
    },
    now,
  );
  return result.ok ? result.trip : undefined;
}
