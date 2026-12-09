import type { ListKind, MarkStatus, RatingCategory } from '@postcards/core';

/**
 * Product events (SPEC.md §5.9). Counts and kinds only: never country codes, nicknames, notes,
 * dates or anything else that identifies a person or their travels.
 */
export type AnalyticsEvent =
  /** A trip's forecast was shown (Phase 3.5 spec §5.7); no place. */
  | { name: 'weather_viewed' }
  /** A document was added to a trip (Phase 3.5 spec §5.7); nothing about the file. */
  | { name: 'document_added' }
  /** Flight details were saved (Phase 3.5 spec §5.7); nothing from the flight itself. */
  | { name: 'flight_details_saved' }
  /** The trip checklist was changed (Phase 3.5 spec §5.7); no item text. */
  | { name: 'checklist_used' }
  /** A reservation was saved (Phase 3.5 spec §5.7); the kind only, never its details. */
  | { name: 'reservation_saved'; kind: 'hotel' | 'car' | 'rail' | 'activity' | 'other' }
  | { name: 'country_marked'; status: MarkStatus; source: 'map' | 'compare' | 'country-page' }
  /** A score was set on a country (Phase 2 spec §5.9). The category only, never the score. */
  | { name: 'country_rated'; category: RatingCategory }
  /** A list link was copied or handed to the share sheet (Phase 2 spec §5.9). Kind only. */
  | { name: 'list_shared'; kind: ListKind; method: 'copy' | 'share' | 'card' }
  /** A valid list link was opened. */
  | { name: 'list_opened'; kind: ListKind }
  /** "Listeme ekle" copied a shared list into the viewer's own. */
  | { name: 'list_copied'; kind: ListKind }
  /** A memory was written (Phase 2 spec §5.8). Nothing about it: no text, names, places or date. */
  | { name: 'memory_added' }
  /** Trips (Phase 3 spec §5.9): counts only, never dates, countries, airports or amounts. */
  | { name: 'trip_created' }
  | { name: 'trip_marked_visited' }
  | { name: 'flight_added' }
  | { name: 'expense_added' }
  | { name: 'ics_downloaded' }
  | { name: 'recap_shared'; method: 'download' | 'share' }
  | { name: 'sign_in_started'; provider: 'google' | 'apple' }
  | { name: 'signed_out' }
  | { name: 'account_deleted' }
  | { name: 'account_invite_opened' }
  | { name: 'collection_completed'; collection: string }
  /** A compare link was created on the Friends tab. */
  | { name: 'compare_created' }
  /** A valid compare link was opened. `hasMarks`: the person opening it already had a map. */
  | { name: 'compare_opened'; hasMarks: boolean }
  /** A reply link was created from a compare page. */
  | { name: 'compare_answered' }
  /** The compare link was copied or handed to the system share sheet. */
  | { name: 'compare_shared'; method: 'copy' | 'share' }
  /** The share card was saved, or handed to the share sheet (SPEC.md §5.6). */
  | {
      name: 'card_downloaded';
      format: 'post' | 'story';
      method: 'download' | 'share';
      source: 'passport' | 'map' | 'celebration';
    };

export type AnalyticsSink = (event: AnalyticsEvent) => void;

let sink: AnalyticsSink | undefined;

/**
 * Connects a provider. Until one is chosen nothing leaves the device; the provider is swapped
 * here only, never in components (SPEC.md §5.9).
 */
export function setAnalyticsSink(next: AnalyticsSink | undefined): void {
  sink = next;
}

/** Records an event. Never throws: measuring must not break the app. */
export function track(event: AnalyticsEvent): void {
  try {
    sink?.(event);
  } catch {
    // A failing provider is ignored.
  }
  if (process.env.NODE_ENV === 'development') console.debug('[track]', event);
}
