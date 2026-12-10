import * as Calendar from 'expo-calendar/legacy';
import type { TripCalendarEvent } from '@postcards/core';

/** A calendar day at local midnight: all-day events are placed by their day, not by a time. */
const localDay = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y ?? 0, (m ?? 1) - 1, d ?? 1);
};

/**
 * "Takvime ekle" on the phone (Phase 3 spec §5.7, as on the web): each event opens the phone's
 * own "new event" screen, filled in, so the user sees it and saves it; the app never reads the
 * calendar. The trip comes first, then each dated flight; closing one stops the rest. Returns how
 * many were saved.
 */
export async function addToCalendar(events: readonly TripCalendarEvent[]): Promise<number> {
  let saved = 0;
  for (const event of events) {
    const result = await Calendar.createEventInCalendarAsync({
      title: event.title,
      startDate: localDay(event.start),
      endDate: localDay(event.end),
      allDay: true,
      ...(event.notes ? { notes: event.notes } : {}),
    });
    // iOS says "saved"; Android only knows its screen closed ("done").
    if (result.action !== 'saved' && result.action !== 'done') break;
    saved += 1;
  }
  return saved;
}
