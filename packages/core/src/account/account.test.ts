import { inviteSnoozeUntil, shouldInviteToAccount } from './index';

const now = new Date('2026-12-08T12:00:00.000Z');
const base = { available: true, signedIn: false, countries: 0, trips: 0, now };

describe('the account invitation (Phase 4 spec §5.2)', () => {
  it('waits for the 5th country or the first trip', () => {
    expect(shouldInviteToAccount({ ...base, countries: 4 })).toBe(false);
    expect(shouldInviteToAccount({ ...base, countries: 5 })).toBe(true);
    expect(shouldInviteToAccount({ ...base, trips: 1 })).toBe(true);
  });

  it('never shows when signed in or without a backend', () => {
    expect(shouldInviteToAccount({ ...base, countries: 9, signedIn: true })).toBe(false);
    expect(shouldInviteToAccount({ ...base, countries: 9, available: false })).toBe(false);
  });

  it('stays hidden for 30 days after "Daha sonra", then comes back', () => {
    const until = inviteSnoozeUntil(now);
    expect(until).toBe('2027-01-07T12:00:00.000Z');
    expect(shouldInviteToAccount({ ...base, countries: 5, snoozedUntil: until })).toBe(false);
    const later = new Date('2027-01-08T00:00:00.000Z');
    expect(shouldInviteToAccount({ ...base, countries: 5, snoozedUntil: until, now: later })).toBe(
      true,
    );
  });
});
