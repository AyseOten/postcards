'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  autoTrip,
  getPlaceName,
  isBeenThere,
  nextMark,
  untouchedAutoTrip,
  withDetails,
  type CountryCode,
  type CountryMark,
  type MarkDetails,
  type MarkStatus,
} from '@postcards/core';
import type { MarksRepository, TripsRepository } from '@postcards/data';
import { newId } from '../../lib/id';
import { tripsRepository } from '../../lib/repositories';
import { useLocale } from '../I18nProvider';
import { useDataVersion } from '../../lib/data-changed';

/**
 * The user's marks, loaded from and saved through a MarksRepository.
 * Changes show at once (optimistic) and roll back if saving fails.
 */
export function useMarks(
  repository: MarksRepository,
  /**
   * Where the automatic trips go (2026-12-08): marking a country "Gittim" or "Yaşadım" adds an
   * undated trip for it, and undoing the mark takes an untouched one away. Null turns this off.
   */
  trips: TripsRepository | null = tripsRepository,
) {
  const locale = useLocale();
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

  /** Adds the automatic trip; a failure here never undoes the mark. */
  const addAutoTrip = useCallback(
    async (code: CountryCode) => {
      if (!trips) return;
      try {
        const title = getPlaceName(code)?.[locale] ?? code;
        const trip = autoTrip(
          code,
          await trips.list(),
          { trip: newId(), stop: newId() },
          title,
          new Date(),
        );
        if (trip) await trips.upsert(trip);
      } catch {
        // The trip is a convenience; the mark is what counts.
      }
    },
    [trips, locale],
  );

  /** Takes away the automatic trip if it was never touched (undo, or the mark removed). */
  const removeAutoTrip = useCallback(
    async (code: CountryCode) => {
      if (!trips) return;
      try {
        const trip = untouchedAutoTrip(code, await trips.list());
        if (trip) await trips.remove(trip.id);
      } catch {
        // Leaving a bare trip behind is harmless.
      }
    },
    [trips],
  );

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
      if (isBeenThere(mark) && !(previous && isBeenThere(previous))) await addAutoTrip(code);
      else if (!isBeenThere(mark) && previous && isBeenThere(previous)) await removeAutoTrip(code);
    },
    [repository, update, addAutoTrip, removeAutoTrip],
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
      await removeAutoTrip(code);
    },
    [repository, update, removeAutoTrip],
  );

  /** Undo: puts back the mark as it was before the last change (or no mark). */
  const restore = useCallback(
    async (code: CountryCode, previous: CountryMark | undefined) => {
      if (!previous) return remove(code);
      const before = current.current;
      const undone = before.find((m) => m.countryCode === code);
      update([...before.filter((m) => m.countryCode !== code), previous]);
      setSaveFailed(false);
      try {
        await repository.upsert(previous);
      } catch {
        update(before);
        setSaveFailed(true);
        return;
      }
      if (!isBeenThere(previous) && undone && isBeenThere(undone)) await removeAutoTrip(code);
    },
    [repository, update, remove, removeAutoTrip],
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
