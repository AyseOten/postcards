'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  tapScore,
  type CountryCode,
  type CountryRating,
  type RatingCategory,
  type RatingScore,
} from '@postcards/core';
import type { RatingsRepository } from '@postcards/data';
import { useDataVersion } from '../../lib/data-changed';

/**
 * The user's ratings, loaded from and saved through a RatingsRepository. A tap shows at once
 * (optimistic) and rolls back if saving fails, like `useMarks`.
 */
export function useRatings(repository: RatingsRepository) {
  const [ratings, setRatings] = useState<CountryRating[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const current = useRef<CountryRating[]>([]);

  const update = useCallback((next: CountryRating[]) => {
    current.current = next;
    setRatings(next);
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

  /** A tap on a score: sets it, or clears it when it is the current score (§5.2). */
  const tap = useCallback(
    async (code: CountryCode, category: RatingCategory, score: RatingScore): Promise<boolean> => {
      const before = current.current;
      const existing = before.find((r) => r.countryCode === code);
      const next = tapScore(existing, code, category, score, new Date());
      const others = before.filter((r) => r.countryCode !== code);
      update(next ? [...others, next] : others);
      setSaveFailed(false);
      try {
        if (next) await repository.upsert(next);
        else await repository.remove(code);
        return true;
      } catch {
        update(before);
        setSaveFailed(true);
        return false;
      }
    },
    [repository, update],
  );

  return { ratings, loaded, saveFailed, tap };
}
