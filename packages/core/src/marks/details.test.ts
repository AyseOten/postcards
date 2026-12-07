import type { CountryMark } from '../types';
import { withDetails } from './details';

const mark: CountryMark = {
  countryCode: 'JP',
  status: 'visited',
  firstVisitYear: 2015,
  note: 'Kyoto',
  createdAt: '2026-01-01T00:00:00.000Z',
};
const now = new Date('2026-12-05T12:00:00.000Z');

describe('withDetails', () => {
  it('sets the year and note, keeping status and createdAt', () => {
    const result = withDetails(mark, { firstVisitYear: 2019, note: '  Osaka  ' }, now);
    expect(result).toEqual({
      ok: true,
      mark: { ...mark, firstVisitYear: 2019, note: 'Osaka' },
    });
  });

  it('clears the year and a blank note', () => {
    const result = withDetails(mark, { note: '   ' }, now);
    expect(result.ok && result.mark).toEqual({
      countryCode: 'JP',
      status: 'visited',
      createdAt: mark.createdAt,
    });
  });

  it('keeps the note when only the year changes (ADR 0023)', () => {
    const result = withDetails(mark, { firstVisitYear: 2018 }, now);
    expect(result.ok && result.mark).toEqual({ ...mark, firstVisitYear: 2018 });
  });

  it('rejects a future year and a note over 280 characters', () => {
    expect(withDetails(mark, { firstVisitYear: 2027 }, now)).toMatchObject({
      ok: false,
      errors: ['invalid-first-visit-year'],
    });
    expect(withDetails(mark, { note: 'a'.repeat(281) }, now)).toMatchObject({
      ok: false,
      errors: ['note-too-long'],
    });
  });

  it('counts an emoji as one character', () => {
    expect(withDetails(mark, { note: '🗻'.repeat(280) }, now).ok).toBe(true);
  });
});
