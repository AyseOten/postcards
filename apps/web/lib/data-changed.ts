'use client';

import { useEffect, useState } from 'react';

/**
 * "Data changed under you" (Phase 4 sync, 2026-12-09): the sync writes records that another
 * device made; the hooks that read a collection on mount read it again when this fires, so an
 * open page shows them without a reload.
 */
const target: EventTarget | undefined =
  typeof EventTarget === 'undefined' ? undefined : new EventTarget();

export function notifyDataChanged(): void {
  target?.dispatchEvent(new Event('changed'));
}

/** A number that grows each time the data changed; add it to a load effect's dependencies. */
export function useDataVersion(): number {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!target) return;
    const bump = () => setVersion((v) => v + 1);
    target.addEventListener('changed', bump);
    return () => target.removeEventListener('changed', bump);
  }, []);
  return version;
}
