'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Postcard } from '@postcards/core';
import type { PostcardsRepository } from '@postcards/data';
import { useDataVersion } from '../../lib/data-changed';

/**
 * The user's memories ("Anıların", Phase 2 spec §5.8), loaded from and saved through a
 * PostcardsRepository. Changes show at once and roll back if saving fails, like `useRatings`.
 */
export function useMemories(repository: PostcardsRepository) {
  const [memories, setMemories] = useState<Postcard[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const current = useRef<Postcard[]>([]);

  const update = useCallback((next: Postcard[]) => {
    current.current = next;
    setMemories(next);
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

  /** Adds or replaces a memory. False when it could not be saved (full storage, 50 memories). */
  const save = useCallback(
    async (postcard: Postcard): Promise<boolean> => {
      const before = current.current;
      update([...before.filter((p) => p.id !== postcard.id), postcard]);
      setSaveFailed(false);
      try {
        await repository.upsert(postcard);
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
      update(before.filter((p) => p.id !== id));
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

  return { memories, loaded, saveFailed, save, remove };
}
