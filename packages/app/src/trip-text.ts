import { daysBetween, tripSpan, tripStatus, type Trip } from '@postcards/core';
import { format, type Locale, type Messages } from '@postcards/i18n';

/** "3 Nis 2026" or "3–7 Nis 2026" for a trip's dates, in the user's language. */
export function formatDateRange(locale: Locale, start?: string, end?: string): string | undefined {
  if (!start) return undefined;
  const date = (d: string) => new Date(`${d}T00:00:00Z`);
  const fmt = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return !end || end === start ? fmt.format(date(start)) : fmt.formatRange(date(start), date(end));
}

/** "12 gün kaldı", "Yarın başlıyor", "Şu an seyahattesin" or nothing, for a trip and a day. */
export function tripCountdown(messages: Messages, trip: Trip, today: string): string | undefined {
  const { start } = tripSpan(trip);
  const status = tripStatus(trip, today);
  const until = start ? daysBetween(today, start) : undefined;
  if (status === 'ongoing') return messages.trips.ongoing;
  if (status === 'upcoming' && until !== undefined)
    return until === 1 ? messages.trips.tomorrow : format(messages.trips.countdown, { count: until });
  if (status !== 'past' && until === 0) return messages.trips.today;
  return undefined;
}
