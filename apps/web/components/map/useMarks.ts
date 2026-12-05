'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { nextMark, type CountryCode, type CountryMark, type MarkStatus } from '@postcards/core';
import type { MarksRepository } from '@postcards/data';

/**
 * The user's marks, loaded from and saved through a MarksRepository.
 * Changes show at once (optimistic) and roll back if saving fails.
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
  }, [repository, update]);

  const setStatus = useCallback(
    async (code: CountryCode, status: MarkStatus) => {
      const before = current.current;
      const mark = nextMark(
        before.find((m) => m.countryCode === code),
        code,
        status,
      );
      update([...before.filter((m) => m.countryCode !== code), mark]);
      setSaveFailed(false);
      try {
        await repository.upsert(mark);
      } catch {
        update(before);
        setSaveFailed(true);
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
      }
    },
    [repository, update, remove],
  );

  const byCode = useMemo(() => new Map(marks.map((m) => [m.countryCode, m])), [marks]);

  return { marks, byCode, loaded, saveFailed, setStatus, remove, restore };
}
