import {
  canKeepMemories,
  checkPostcard,
  checkPostcardFields,
  cleanMemoryText,
  editPostcard,
  newPostcard,
  noteMemoryId,
  parseCompanions,
  POSTCARD_COMPANION_MAX_LENGTH,
  POSTCARD_COMPANIONS_MAX,
  POSTCARD_PLACES_MAX_LENGTH,
  POSTCARD_TEXT_MAX_LENGTH,
  postcardFromNote,
  postcardsForCountry,
  sortPostcards,
  type Postcard,
} from './index';

const now = new Date('2026-12-07T10:00:00Z');

const card = (fields: Partial<Postcard> & { id: string }): Postcard => ({
  countryCode: 'JP',
  text: 'Güzeldi',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...fields,
});

describe('memories (Phase 2 spec §5.8, ADR 0023)', () => {
  describe('cleanMemoryText', () => {
    it('keeps line breaks like a diary, but at most one empty line in a row', () => {
      expect(cleanMemoryText('  Kyoto\r\n\r\n\r\n\r\nNara  \n  ')).toBe('Kyoto\n\nNara');
    });

    it('turns tabs and other control characters into single spaces', () => {
      expect(cleanMemoryText('a\tb\u0007c   d')).toBe('a b c d');
    });
  });

  describe('parseCompanions', () => {
    it('splits names on commas, semicolons and lines, drops blanks and repeats', () => {
      expect(parseCompanions('Elif,  Can ;\nelif, , Ayşe')).toEqual(['Elif', 'Can', 'Ayşe']);
    });

    it('accepts a list of names too', () => {
      expect(parseCompanions([' Elif ', 'Can'])).toEqual(['Elif', 'Can']);
    });

    it('treats İ and i as the same letter in Turkish', () => {
      expect(parseCompanions('İpek, ipek')).toEqual(['İpek']);
    });
  });

  describe('checkPostcardFields', () => {
    it('needs some text', () => {
      expect(checkPostcardFields({ text: '  \n ' })).toEqual({ ok: false, errors: ['empty-text'] });
    });

    it('allows 2,000 characters, counting an emoji as one', () => {
      expect(checkPostcardFields({ text: '🌸'.repeat(POSTCARD_TEXT_MAX_LENGTH) }).ok).toBe(true);
      expect(checkPostcardFields({ text: 'a'.repeat(POSTCARD_TEXT_MAX_LENGTH + 1) })).toEqual({
        ok: false,
        errors: ['text-too-long'],
      });
    });

    it('takes a year or a month, from 1900 to today', () => {
      expect(checkPostcardFields({ text: 'x', date: '2024' }, now).ok).toBe(true);
      expect(checkPostcardFields({ text: 'x', date: '2026-12' }, now).ok).toBe(true);
      for (const date of ['24', '2024-4', '2024-13', '1899', '2024/04']) {
        expect(checkPostcardFields({ text: 'x', date }, now)).toEqual({
          ok: false,
          errors: ['invalid-date'],
        });
      }
      for (const date of ['2027', '2027-01']) {
        expect(checkPostcardFields({ text: 'x', date }, now)).toEqual({
          ok: false,
          errors: ['future-date'],
        });
      }
    });

    it('allows up to 10 companions of up to 30 characters', () => {
      const names = Array.from({ length: POSTCARD_COMPANIONS_MAX }, (_, i) => `Kişi ${i}`);
      expect(checkPostcardFields({ text: 'x', companions: names }).ok).toBe(true);
      expect(checkPostcardFields({ text: 'x', companions: [...names, 'Bir fazla'] })).toEqual({
        ok: false,
        errors: ['too-many-companions'],
      });
      expect(
        checkPostcardFields({
          text: 'x',
          companions: 'a'.repeat(POSTCARD_COMPANION_MAX_LENGTH + 1),
        }),
      ).toEqual({ ok: false, errors: ['companion-too-long'] });
    });

    it('allows a places line of up to 120 characters', () => {
      expect(
        checkPostcardFields({ text: 'x', places: 'a'.repeat(POSTCARD_PLACES_MAX_LENGTH + 1) }),
      ).toEqual({ ok: false, errors: ['places-too-long'] });
    });

    it('leaves blank optional fields out', () => {
      expect(
        checkPostcardFields({ text: ' Güzeldi ', date: ' ', companions: ' , ', places: '  ' }),
      ).toEqual({ ok: true, fields: { text: 'Güzeldi' } });
    });
  });

  describe('newPostcard and editPostcard', () => {
    it('makes a memory with clean fields and both timestamps', () => {
      expect(
        newPostcard(
          'p1',
          'JP',
          { text: 'Kyoto çok güzeldi', date: '2024-04', companions: 'Elif, Can', places: 'Kyoto' },
          now,
        ),
      ).toEqual({
        ok: true,
        postcard: {
          id: 'p1',
          countryCode: 'JP',
          date: '2024-04',
          text: 'Kyoto çok güzeldi',
          companions: ['Elif', 'Can'],
          places: 'Kyoto',
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        },
      });
    });

    it('rejects a memory dated in the future', () => {
      expect(newPostcard('p1', 'JP', { text: 'x', date: '2030' }, now)).toEqual({
        ok: false,
        errors: ['future-date'],
      });
    });

    it('keeps id, country and createdAt when editing, and can clear optional fields', () => {
      const before = card({ id: 'p1', date: '2024', companions: ['Elif'], places: 'Kyoto' });
      const result = editPostcard(before, { text: 'Yeni yazı' }, now);
      expect(result).toEqual({
        ok: true,
        postcard: {
          id: 'p1',
          countryCode: 'JP',
          text: 'Yeni yazı',
          createdAt: before.createdAt,
          updatedAt: now.toISOString(),
        },
      });
    });
  });

  describe('checkPostcard', () => {
    it('accepts a stored memory and drops unknown fields', () => {
      const stored = { ...card({ id: 'p1', date: '2024' }), extra: 1 };
      expect(checkPostcard(stored)).toEqual({
        ok: true,
        postcard: card({ id: 'p1', date: '2024' }),
      });
    });

    it('does not hide a stored memory dated after the device clock', () => {
      expect(checkPostcard(card({ id: 'p1', date: '2999' })).ok).toBe(true);
    });

    it('rejects broken records', () => {
      expect(checkPostcard(null)).toEqual({ ok: false, errors: ['not-an-object'] });
      expect(
        checkPostcard({ id: '', countryCode: 'ZZ', text: '', createdAt: 'x', updatedAt: 'y' }),
      ).toEqual({
        ok: false,
        errors: [
          'invalid-id',
          'unknown-country',
          'invalid-created-at',
          'invalid-updated-at',
          'empty-text',
        ],
      });
      expect(checkPostcard({ ...card({ id: 'p1' }), companions: 'Elif' })).toEqual({
        ok: false,
        errors: ['invalid-companions'],
      });
    });
  });

  describe('sorting', () => {
    it('shows the newest date first, a month after its bare year, then undated by writing time', () => {
      const sorted = sortPostcards([
        card({ id: 'a', date: '2019' }),
        card({ id: 'b', createdAt: '2026-02-01T00:00:00.000Z' }),
        card({ id: 'c', date: '2024-04' }),
        card({ id: 'd', date: '2024' }),
        card({ id: 'e', createdAt: '2026-03-01T00:00:00.000Z' }),
      ]);
      expect(sorted.map((p) => p.id)).toEqual(['c', 'd', 'a', 'e', 'b']);
    });

    it("returns one country's memories", () => {
      const all = [card({ id: 'a' }), card({ id: 'b', countryCode: 'IT' })];
      expect(postcardsForCountry(all, 'IT').map((p) => p.id)).toEqual(['b']);
    });
  });

  it('keeps memories only for a visited or lived country', () => {
    expect(canKeepMemories({ status: 'visited' })).toBe(true);
    expect(canKeepMemories({ status: 'lived' })).toBe(true);
    expect(canKeepMemories({ status: 'wishlist' })).toBe(false);
    expect(canKeepMemories(undefined)).toBe(false);
  });

  describe('postcardFromNote (the old country note becomes a memory)', () => {
    const mark = {
      countryCode: 'JP',
      status: 'visited' as const,
      createdAt: '2025-05-01T00:00:00.000Z',
    };

    it('uses the note as text, the first-visit year as date and a fixed id', () => {
      expect(
        postcardFromNote({ ...mark, firstVisitYear: 2019, note: ' Tokyo, Elif ile ' }),
      ).toEqual({
        id: noteMemoryId('JP'),
        countryCode: 'JP',
        date: '2019',
        text: 'Tokyo, Elif ile',
        createdAt: mark.createdAt,
        updatedAt: mark.createdAt,
      });
    });

    it('has no date without a first-visit year, and nothing without a note', () => {
      expect(postcardFromNote({ ...mark, note: 'x' })?.date).toBeUndefined();
      expect(postcardFromNote(mark)).toBeUndefined();
      expect(postcardFromNote({ ...mark, note: '  ' })).toBeUndefined();
    });
  });
});

describe('the trip a memory is written in (2026-12-10)', () => {
  const now = new Date('2026-12-10T10:00:00.000Z');

  it('keeps the trip on a new memory and through edits, and checks stored ones', () => {
    const made = newPostcard('p1', 'JP', { text: 'Kyoto' }, now, 'trip-1');
    expect(made.ok && made.postcard.tripId).toBe('trip-1');
    if (!made.ok) return;
    const edited = editPostcard(made.postcard, { text: 'Nara' }, now);
    expect(edited.ok && edited.postcard.tripId).toBe('trip-1');
    expect(newPostcard('p2', 'JP', { text: 'Kyoto' }, now).ok).toBe(true);
    const at = now.toISOString();
    const stored = { id: 'p3', countryCode: 'JP', text: 'x', createdAt: at, updatedAt: at };
    expect(checkPostcard({ ...stored, tripId: '' }).ok).toBe(false);
    expect(checkPostcard({ ...stored, tripId: 7 }).ok).toBe(false);
    expect(checkPostcard({ ...stored, tripId: 'x'.repeat(65) }).ok).toBe(false);
  });
});
