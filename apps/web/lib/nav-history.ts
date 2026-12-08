'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * How many pages this tab has shown since it was loaded, counted by `useNavHistory` in the
 * shell. A full reload starts again at one, so "back" never leaves the app.
 */
let pages = 0;

/** Counts page changes; used once, in the app shell. */
export function useNavHistory(): void {
  const pathname = usePathname();
  useEffect(() => {
    pages += 1;
  }, [pathname]);
}

/** True when the browser's back button would stay inside the app. */
export function canGoBackInApp(): boolean {
  return pages > 1;
}
