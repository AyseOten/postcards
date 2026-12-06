'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getCelebrations, type Celebration, type CountryMark } from '@postcards/core';
import type { PreferencesRepository } from '@postcards/data';
import { track as trackEvent } from '../../lib/analytics';

interface Refs {
  /** Marks before the first change of the current interaction (e.g. first tap + menu). */
  baseline: { current: readonly CountryMark[] | undefined };
  celebrated: { current: Set<string> };
}

/** Compares the baseline with `current`; returns the moments to show and forgets the baseline. */
function settleWith(
  refs: Refs,
  current: readonly CountryMark[],
  preferences: PreferencesRepository,
): Celebration[] {
  const base = refs.baseline.current;
  refs.baseline.current = undefined;
  if (!base) return [];
  const { moments } = getCelebrations(base, current, refs.celebrated.current);
  if (moments.length) {
    const keys = moments.map((m) => m.key);
    for (const key of keys) refs.celebrated.current.add(key);
    void preferences.addCelebrated(keys);
    for (const moment of moments) {
      if (moment.kind === 'collection') {
        trackEvent({ name: 'collection_completed', collection: moment.id });
      }
    }
  }
  return moments;
}

function settleLatest(
  refs: Refs,
  latest: { current: readonly CountryMark[] },
  preferences: PreferencesRepository,
): Celebration[] {
  return settleWith(refs, latest.current, preferences);
}

/**
 * Celebrations after the user's own marks (SPEC.md §5.10). The map calls `track` on every
 * change; the moment is decided when the interaction settles (the menu closes), so a first tap
 * that is switched to İstiyorum in the menu never celebrates. Loading never calls `track`, so
 * it never celebrates. Shown moments are remembered through preferences and not shown again.
 */
export function useCelebrations(marks: readonly CountryMark[], preferences: PreferencesRepository) {
  const [moments, setMoments] = useState<readonly Celebration[]>([]);
  const baseline = useRef<readonly CountryMark[] | undefined>(undefined);
  const celebrated = useRef(new Set<string>());
  const latest = useRef(marks);
  useEffect(() => {
    latest.current = marks;
  });

  useEffect(() => {
    let active = true;
    preferences.getCelebrated().then((keys) => {
      if (active) for (const key of keys) celebrated.current.add(key);
    });
    return () => {
      active = false;
    };
  }, [preferences]);

  /**
   * Records a change. Returns the new country count when the interaction added a country
   * (for "24. ülke!" in the toast). With `settled`, the moments are decided at once.
   */
  function track(before: readonly CountryMark[], after: readonly CountryMark[], settled: boolean) {
    baseline.current ??= before;
    const { newCountry } = getCelebrations(baseline.current, after);
    if (settled) {
      const found = settleWith({ baseline, celebrated }, after, preferences);
      if (found.length) setMoments(found);
    }
    return newCountry;
  }

  /** The interaction ended without another change (e.g. the menu was closed). Stable. */
  const settle = useCallback(() => {
    const found = settleLatest({ baseline, celebrated }, latest, preferences);
    if (found.length) setMoments(found);
  }, [preferences]);

  const close = useCallback(() => setMoments([]), []);

  return { moments, track, settle, close };
}
