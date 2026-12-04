import { checkMark, type CountryCode, type CountryMark } from '@postcards/core';
import type { MarksRepository } from './marks-repository';
import { browserLocalStorage, type KeyValueStorage } from './storage';

/** localStorage key for marks (SPEC.md §5.7). Bump the version if the stored shape changes. */
export const MARKS_STORAGE_KEY = 'postcards.marks.v1';

export class InvalidMarkError extends Error {
  constructor(readonly errors: readonly string[]) {
    super(`Invalid mark: ${errors.join(', ')}`);
    this.name = 'InvalidMarkError';
  }
}

/**
 * Reads stored marks: valid ones are kept, invalid ones skipped, one per country (newest).
 * Nothing is deleted here; storage is only rewritten when the user changes a mark (ADR 0008).
 */
export function parseStoredMarks(raw: string | null | undefined, now?: Date): CountryMark[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const byCode = new Map<CountryCode, CountryMark>();
  for (const item of data) {
    const result = checkMark(item, now);
    if (!result.ok) continue;
    const existing = byCode.get(result.mark.countryCode);
    if (!existing || result.mark.createdAt > existing.createdAt) {
      byCode.set(result.mark.countryCode, result.mark);
    }
  }
  return [...byCode.values()];
}

const byCreatedAt = (a: CountryMark, b: CountryMark) =>
  a.createdAt === b.createdAt
    ? a.countryCode.localeCompare(b.countryCode)
    : a.createdAt < b.createdAt
      ? -1
      : 1;

/**
 * Marks in localStorage (SPEC.md §5.7, ADR 0008).
 * - Every storage access is in try/catch. If storage is missing, blocked or full, marks live in
 *   memory and the app keeps working for the session.
 * - Marks are loaded once per instance; each change is written through to storage.
 * - No sync between tabs in v0.1: the last write wins.
 */
export class LocalMarksRepository implements MarksRepository {
  private marks: Map<CountryCode, CountryMark> | undefined;

  constructor(
    private readonly getStorage: () => KeyValueStorage | undefined = browserLocalStorage,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async list(): Promise<CountryMark[]> {
    return [...this.load().values()].sort(byCreatedAt).map((mark) => ({ ...mark }));
  }

  /** Validates the mark, then inserts it or replaces the mark for the same country. */
  async upsert(mark: CountryMark): Promise<void> {
    const result = checkMark(mark, this.now());
    if (!result.ok) throw new InvalidMarkError(result.errors);
    const marks = this.load();
    marks.set(result.mark.countryCode, result.mark);
    this.save(marks);
  }

  async remove(code: CountryCode): Promise<void> {
    const marks = this.load();
    if (marks.delete(code)) this.save(marks);
  }

  private load(): Map<CountryCode, CountryMark> {
    if (!this.marks) {
      let raw: string | null | undefined;
      try {
        raw = this.getStorage()?.getItem(MARKS_STORAGE_KEY);
      } catch {
        raw = undefined; // blocked storage: start empty for this session
      }
      this.marks = new Map(parseStoredMarks(raw, this.now()).map((m) => [m.countryCode, m]));
    }
    return this.marks;
  }

  private save(marks: Map<CountryCode, CountryMark>): void {
    try {
      this.getStorage()?.setItem(
        MARKS_STORAGE_KEY,
        JSON.stringify([...marks.values()].sort(byCreatedAt)),
      );
    } catch {
      // Storage blocked or full: the in-memory marks still apply for this session.
    }
  }
}
