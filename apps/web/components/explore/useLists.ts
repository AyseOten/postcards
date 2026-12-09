'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { TravelList } from '@postcards/core';
import type { ListsRepository } from '@postcards/data';
import { useDataVersion } from '../../lib/data-changed';

/**
 * The user's lists and routes, loaded from and saved through a ListsRepository. A change shows
 * at once (optimistic) and rolls back if saving fails, like `useMarks`.
 */
export function useLists(repository: ListsRepository) {
  const [lists, setLists] = useState<TravelList[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const current = useRef<TravelList[]>([]);

  const update = useCallback((next: TravelList[]) => {
    current.current = next;
    setLists(next);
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

  /** Saves a new or changed list. Returns false, and shows the old state, if saving failed. */
  const save = useCallback(
    async (list: TravelList): Promise<boolean> => {
      const before = current.current;
      const exists = before.some((l) => l.id === list.id);
      update(exists ? before.map((l) => (l.id === list.id ? list : l)) : [...before, list]);
      setSaveFailed(false);
      try {
        await repository.upsert(list);
        return true;
      } catch {
        update(before);
        setSaveFailed(true);
        return false;
      }
    },
    [repository, update],
  );

  /** Deletes a list or route. Returns false, and keeps it, if deleting failed. */
  const remove = useCallback(
    async (id: string): Promise<boolean> => {
      const before = current.current;
      update(before.filter((l) => l.id !== id));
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

  return { lists, loaded, saveFailed, save, remove };
}
