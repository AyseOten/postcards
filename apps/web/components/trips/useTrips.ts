'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { firstVisitYearsFromTrips, localDay, withDetails, type Trip } from '@postcards/core';
import type { MarksRepository, TripsRepository } from '@postcards/data';
import { marksRepository } from '../../lib/repositories';
import { useDataVersion } from '../../lib/data-changed';

/**
 * The user's trips (Phase 3 spec §4), loaded from and saved through a TripsRepository. Changes
 * show at once and roll back if saving fails, like `useLists`.
 */
export function useTrips(
  repository: TripsRepository,
  /**
   * First-visit years follow the trips (2026-12-08): after a save, a marked country's year moves
   * to its earliest dated trip. Null turns this off.
   */
  marks: MarksRepository | null = marksRepository,
) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const current = useRef<Trip[]>([]);

  const update = useCallback((next: Trip[]) => {
    current.current = next;
    setTrips(next);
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

  const save = useCallback(
    async (trip: Trip): Promise<boolean> => {
      const before = current.current;
      update([...before.filter((t) => t.id !== trip.id), trip]);
      setSaveFailed(false);
      try {
        await repository.upsert(trip);
        if (marks)
          await syncYears([...current.current.filter((t) => t.id !== trip.id), trip], marks);
        return true;
      } catch {
        update(before);
        setSaveFailed(true);
        return false;
      }
    },
    [repository, update, marks],
  );

  const remove = useCallback(
    async (id: string): Promise<boolean> => {
      const before = current.current;
      update(before.filter((t) => t.id !== id));
      setSaveFailed(false);
      try {
        await repository.remove(id);
        return true;
      } catch {
        update(before);
        setSaveFailed(true);
        return false;
      }
    },
    [repository, update],
  );

  return { trips, loaded, saveFailed, save, remove };
}

/** Moves first-visit years to the trips' (see `firstVisitYearsFromTrips`); never fails a save. */
async function syncYears(trips: readonly Trip[], repository: MarksRepository): Promise<void> {
  try {
    const marks = await repository.list();
    const changes = firstVisitYearsFromTrips(trips, marks, localDay(new Date()));
    for (const { countryCode, year } of changes) {
      const mark = marks.find((m) => m.countryCode === countryCode);
      if (!mark) continue;
      const result = withDetails(mark, { firstVisitYear: year });
      if (result.ok) await repository.upsert(result.mark);
    }
  } catch {
    // The year is a convenience; the trip is saved either way.
  }
}
