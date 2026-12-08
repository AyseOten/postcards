/**
 * When to invite a guest to make an account (Phase 4 spec §5.2): a soft card, never a wall, after
 * the 5th country marked as been there and after the first trip. "Daha sonra" hides it for 30 days.
 * Never shown when signed in or when the app has no backend.
 */
export const INVITE_AFTER_COUNTRIES = 5;
export const INVITE_SNOOZE_DAYS = 30;

export function shouldInviteToAccount(input: {
  available: boolean;
  signedIn: boolean;
  /** Countries marked visited or lived. */
  countries: number;
  trips: number;
  snoozedUntil?: string;
  now: Date;
}): boolean {
  if (!input.available || input.signedIn) return false;
  if (input.countries < INVITE_AFTER_COUNTRIES && input.trips < 1) return false;
  const until = input.snoozedUntil ? Date.parse(input.snoozedUntil) : Number.NaN;
  return Number.isNaN(until) || until <= input.now.getTime();
}

/** The "Daha sonra" date: 30 days from now. */
export function inviteSnoozeUntil(now: Date): string {
  return new Date(now.getTime() + INVITE_SNOOZE_DAYS * 24 * 60 * 60 * 1000).toISOString();
}
