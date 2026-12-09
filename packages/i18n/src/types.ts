import type { tr } from './tr';

/** Literal strings become string; lists (legal texts' sections, 2026-12-09) become read-only lists. */
type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly Widen<U>[]
    : { -readonly [K in keyof T]: Widen<T[K]> };

/** Shape of every locale's messages, derived from the Turkish strings. */
export type Messages = Widen<typeof tr>;
