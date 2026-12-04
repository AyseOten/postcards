import { checkMark, NOTE_MAX_LENGTH, noteLength, parseMark } from './validate';

const now = new Date('2026-12-04T12:00:00Z');
const valid = { countryCode: 'TR', status: 'visited', createdAt: '2026-12-01T10:00:00.000Z' };

describe('checkMark', () => {
  it('accepts a minimal mark', () => {
    expect(checkMark(valid, now)).toEqual({ ok: true, mark: valid });
  });

  it('accepts the optional year and note', () => {
    const result = checkMark({ ...valid, firstVisitYear: 2019, note: 'Kapadokya' }, now);
    expect(result).toEqual({
      ok: true,
      mark: { ...valid, firstVisitYear: 2019, note: 'Kapadokya' },
    });
  });

  it('accepts Antarctica, Northern Cyprus and Kosovo', () => {
    for (const countryCode of ['AQ', 'XN', 'XK']) {
      expect(checkMark({ ...valid, countryCode }, now).ok).toBe(true);
    }
  });

  it('drops unknown fields', () => {
    const result = checkMark({ ...valid, extra: 1, __proto__: { evil: true } }, now);
    expect(result.ok && Object.keys(result.mark).sort()).toEqual(
      ['countryCode', 'createdAt', 'status'].sort(),
    );
  });

  it.each([null, undefined, 'TR', 1, []])('rejects %p as not an object', (input) => {
    expect(checkMark(input, now)).toMatchObject({ ok: false });
  });

  it.each([
    [{ countryCode: 'GL' }, 'unknown-country'],
    [{ countryCode: 'tr' }, 'unknown-country'],
    [{ countryCode: 792 }, 'unknown-country'],
    [{ status: 'been' }, 'invalid-status'],
    [{ createdAt: 'yesterday' }, 'invalid-created-at'],
    [{ createdAt: undefined }, 'invalid-created-at'],
    [{ firstVisitYear: 1899 }, 'invalid-first-visit-year'],
    [{ firstVisitYear: 2027 }, 'invalid-first-visit-year'],
    [{ firstVisitYear: 2019.5 }, 'invalid-first-visit-year'],
    [{ firstVisitYear: '2019' }, 'invalid-first-visit-year'],
    [{ note: 42 }, 'invalid-note'],
  ])('rejects %p with %s', (change, error) => {
    expect(checkMark({ ...valid, ...change }, now)).toEqual({ ok: false, errors: [error] });
  });

  it('accepts the year range 1900 to the current year (ADR 0008)', () => {
    expect(checkMark({ ...valid, firstVisitYear: 1900 }, now).ok).toBe(true);
    expect(checkMark({ ...valid, firstVisitYear: 2026 }, now).ok).toBe(true);
  });

  it('reports every problem at once', () => {
    const result = checkMark({ countryCode: 'XX', status: 'x', createdAt: 'x' }, now);
    expect(result).toEqual({
      ok: false,
      errors: ['unknown-country', 'invalid-status', 'invalid-created-at'],
    });
  });
});

describe('notes (SPEC.md §5.2)', () => {
  it('allows exactly 280 characters', () => {
    expect(checkMark({ ...valid, note: 'a'.repeat(NOTE_MAX_LENGTH) }, now).ok).toBe(true);
    expect(checkMark({ ...valid, note: 'a'.repeat(NOTE_MAX_LENGTH + 1) }, now)).toEqual({
      ok: false,
      errors: ['note-too-long'],
    });
  });

  it('counts an emoji as one character', () => {
    expect(noteLength('🇹🇷')).toBe(2); // a flag is two code points
    expect(noteLength('😀')).toBe(1);
    expect(checkMark({ ...valid, note: '😀'.repeat(NOTE_MAX_LENGTH) }, now).ok).toBe(true);
  });

  it('trims the note and drops an empty one', () => {
    expect(parseMark({ ...valid, note: '  Roma  ' }, now)?.note).toBe('Roma');
    expect(parseMark({ ...valid, note: '   ' }, now)).not.toHaveProperty('note');
  });

  it('keeps Turkish characters as they are', () => {
    expect(parseMark({ ...valid, note: 'Çay, şiş, ığdır, İstanbul' }, now)?.note).toBe(
      'Çay, şiş, ığdır, İstanbul',
    );
  });
});

describe('parseMark', () => {
  it('returns the clean mark or undefined', () => {
    expect(parseMark(valid, now)).toEqual(valid);
    expect(parseMark({ ...valid, status: 'x' }, now)).toBeUndefined();
  });
});
