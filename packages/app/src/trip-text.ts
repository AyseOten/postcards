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
  if (!end || end === start) return fmt.format(date(start));
  // formatRange ("3–7 Nis 2026") is missing in the phone's engine (Hermes; 2026-12-10: saving
  // dates crashed the trip page): then the start without its year, a dash, and the end.
  // eslint-disable-next-line no-restricted-syntax -- checked here, with a fallback below
  if (typeof fmt.formatRange === 'function') {
    try {
      // eslint-disable-next-line no-restricted-syntax -- only where the engine has it
      return fmt.formatRange(date(start), date(end));
    } catch {
      // Fall through to the plain range.
    }
  }
  const short = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  return `${short.format(date(start))} – ${fmt.format(date(end))}`;
}

/** "12 gün kaldı", "Yarın başlıyor", "Şu an seyahattesin" or nothing, for a trip and a day. */
export function tripCountdown(messages: Messages, trip: Trip, today: string): string | undefined {
  const { start } = tripSpan(trip);
  const status = tripStatus(trip, today);
  const until = start ? daysBetween(today, start) : undefined;
  if (status === 'ongoing') return messages.trips.ongoing;
  if (status === 'upcoming' && until !== undefined)
    return until === 1
      ? messages.trips.tomorrow
      : format(messages.trips.countdown, { count: until });
  if (status !== 'past' && until === 0) return messages.trips.today;
  return undefined;
}
