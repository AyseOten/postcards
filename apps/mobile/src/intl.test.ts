import { formatDateRange, formatShortRange } from '@postcards/app';

/**
 * The phone's engine (Hermes) lacks Intl.DateTimeFormat.formatRange; saving a trip's dates
 * crashed the page (2026-12-10). Jest runs in Node, which has it, so it is removed here.
 */
describe('date ranges without formatRange (the phone)', () => {
  const original = Intl.DateTimeFormat.prototype.formatRange;
  beforeAll(() => {
    // @ts-expect-error: removed on purpose, as on the phone
    delete Intl.DateTimeFormat.prototype.formatRange;
  });
  afterAll(() => {
    Intl.DateTimeFormat.prototype.formatRange = original;
  });

  it('still writes a range', () => {
    expect(formatDateRange('tr', '2026-12-11', '2026-12-13')).toBe('11 Ara – 13 Ara 2026');
    expect(formatDateRange('tr', '2026-12-11')).toBe('11 Ara 2026');
  });
});

describe('formatShortRange (stop tabs, 2026-12-10)', () => {
  it('writes one month once, and both months across them', () => {
    expect(formatShortRange('tr', '2026-05-07', '2026-05-12')).toBe('7–12 May');
    expect(formatShortRange('tr', '2026-05-28', '2026-06-03')).toBe('28 May – 3 Haz');
    expect(formatShortRange('tr', '2026-05-07')).toBe('7 May');
    expect(formatShortRange('tr')).toBeUndefined();
  });
});
