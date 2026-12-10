'use client';

import { useEffect, useState } from 'react';

/**
 * "Data changed under you" (Phase 4 sync, 2026-12-09): the sync writes records that another
 * device made; the hooks that read a collection on mount read it again when this fires, so an
 * open page shows them without a reload. A plain listener set, so it runs the same in the
 * browser and on the phone (React Native has no DOM events).
 */
const listeners = new Set<() => void>();

export function notifyDataChanged(): void {
  for (const listener of [...listeners]) listener();
}

/** A number that grows each time the data changed; add it to a load effect's dependencies. */
export function useDataVersion(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    listeners.add(bump);
    return () => {
      listeners.delete(bump);
    };
  }, []);
  return version;
}
