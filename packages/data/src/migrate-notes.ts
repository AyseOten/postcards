import { noteMemoryId, postcardFromNote } from '@postcards/core';
import type { MarksRepository } from './marks-repository';
import type { PostcardsRepository } from './postcards-repository';

/**
 * Moves every country note into a memory, then removes the note from the mark (ADR 0023).
 * - The memory is written first and the note is removed only once the memory is really in
 *   storage, so a full or blocked storage leaves the note in place for next time.
 * - Its id is fixed per country: a second run never adds a second memory, and a memory the user
 *   has already edited is not overwritten.
 * Returns the number of notes moved. Safe to call on every load.
 */
export async function migrateNotesToPostcards(
  marks: MarksRepository,
  postcards: PostcardsRepository,
): Promise<number> {
  const withNotes = (await marks.list()).filter((mark) => mark.note?.trim());
  if (withNotes.length === 0) return 0;
  const existing = new Set((await postcards.list()).map((p) => p.id));
  let moved = 0;
  for (const mark of withNotes) {
    const postcard = postcardFromNote(mark);
    try {
      const id = noteMemoryId(mark.countryCode);
      if (postcard && !existing.has(id)) await postcards.upsert(postcard);
      // Only drop the note once its memory is really stored (storage can be full or blocked).
      if (postcard && !(await postcards.isStored(id))) continue;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the note is what we drop
      const { note, ...rest } = mark;
      await marks.upsert(rest);
      moved += 1;
    } catch {
      // Storage full or blocked, or the country already has 50 memories: keep the note.
    }
  }
  return moved;
}

/**
 * The marks and memories repositories, with the notes moved once before the first read of
 * either (ADR 0023). Both pages that show them load through these, so a note never shows on a
 * mark while its memory is missing. A failed move is retried on the next app load.
 */
export function withNotesMigrated(
  marks: MarksRepository,
  postcards: PostcardsRepository,
): { marks: MarksRepository; postcards: PostcardsRepository } {
  let done: Promise<unknown> | undefined;
  const ready = () => (done ??= migrateNotesToPostcards(marks, postcards).catch(() => 0));
  return {
    marks: {
      list: async () => {
        await ready();
        return marks.list();
      },
      upsert: (mark) => marks.upsert(mark),
      remove: (code) => marks.remove(code),
    },
    postcards: {
      list: async () => {
        await ready();
        return postcards.list();
      },
      upsert: (postcard) => postcards.upsert(postcard),
      remove: (id) => postcards.remove(id),
      isStored: (id) => postcards.isStored(id),
    },
  };
}
