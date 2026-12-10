'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  nextMark,
  withDetails,
  type CountryCode,
  type CountryMark,
  type MarkDetails,
  type MarkStatus,
} from '@postcards/core';
import type { MarksRepository } from '@postcards/data';
import { useDataVersion } from './data-changed';

/**
 * The user's marks, loaded from and saved through a MarksRepository.
 * Changes show at once (optimistic) and roll back if saving fails. Marking adds no trip
 * (ADR 0032, revised 2026-12-10): Seyahatler suggests the country instead.
 */
export function useMarks(repository: MarksRepository) {
  const [marks, setMarks] = useState<CountryMark[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const current = useRef<CountryMark[]>([]);

  const update = useCallback((next: CountryMark[]) => {
    current.current = next;
    setMarks(next);
  }, []);

  // Read again when the sync brought changes from another device.
  const version = useDataVersion();
  useEffect(() => {
    let active = true;
    repository.list().then((stored) => {
      if (!active) return;
      update(stored);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [repository, update, version]);

  const setStatus = useCallback(
    async (code: CountryCode, status: MarkStatus) => {
      const before = current.current;
      const previous = before.find((m) => m.countryCode === code);
      const mark = nextMark(previous, code, status);
      update([...before.filter((m) => m.countryCode !== code), mark]);
      setSaveFailed(false);
      try {
        await repository.upsert(mark);
      } catch {
        update(before);
        setSaveFailed(true);
        return;
      }
    },
    [repository, update],
  );

  const remove = useCallback(
    async (code: CountryCode) => {
      const before = current.current;
      update(before.filter((m) => m.countryCode !== code));
      setSaveFailed(false);
      try {
        await repository.remove(code);
      } catch {
        update(before);
        setSaveFailed(true);
        return;
      }
    },
    [repository, update],
  );

  /** Undo: puts back the mark as it was before the last change (or no mark). */
  const restore = useCallback(
    async (code: CountryCode, previous: CountryMark | undefined) => {
      if (!previous) return remove(code);
      const before = current.current;
      update([...before.filter((m) => m.countryCode !== code), previous]);
      setSaveFailed(false);
      try {
        await repository.upsert(previous);
      } catch {
        update(before);
        setSaveFailed(true);
        return;
      }
    },
    [repository, update, remove],
  );

  /**
   * Saves a first-visit year and note (SPEC.md §5.2). Returns false, and changes nothing, when
   * the country is not marked or the details are not valid (e.g. a note over 280 characters).
   */
  const saveDetails = useCallback(
    async (code: CountryCode, details: MarkDetails): Promise<boolean> => {
      const before = current.current;
      const existing = before.find((m) => m.countryCode === code);
      if (!existing) return false;
      const result = withDetails(existing, details);
      if (!result.ok) return false;
      update(before.map((m) => (m.countryCode === code ? result.mark : m)));
      setSaveFailed(false);
      try {
        await repository.upsert(result.mark);
        return true;
      } catch {
        update(before);
        setSaveFailed(true);
        return false;
      }
    },
    [repository, update],
  );

  const byCode = useMemo(() => new Map(marks.map((m) => [m.countryCode, m])), [marks]);

  return { marks, byCode, loaded, saveFailed, setStatus, remove, restore, saveDetails };
}
