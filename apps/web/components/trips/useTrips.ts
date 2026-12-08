'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Trip } from '@postcards/core';
import type { TripsRepository } from '@postcards/data';

/**
 * The user's trips (Phase 3 spec §4), loaded from and saved through a TripsRepository. Changes
 * show at once and roll back if saving fails, like `useLists`.
 */
export function useTrips(repository: TripsRepository) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const current = useRef<Trip[]>([]);

  const update = useCallback((next: Trip[]) => {
    current.current = next;
    setTrips(next);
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

  const save = useCallback(
    async (trip: Trip): Promise<boolean> => {
      const before = current.current;
      update([...before.filter((t) => t.id !== trip.id), trip]);
      setSaveFailed(false);
      try {
        await repository.upsert(trip);
        return true;
      } catch {
        update(before);
        setSaveFailed(true);
        return false;
      }
    },
    [repository, update],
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
