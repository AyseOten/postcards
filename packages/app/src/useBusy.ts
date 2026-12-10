import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * One save at a time (2026-12-10, the owner: every save shows that it is working, and a second
 * tap does nothing). `run` starts the work at once, so a form's own `preventDefault` still runs
 * in time; while it is busy, further calls are ignored and return undefined. The guard is a ref,
 * so two taps in the same frame cannot both start.
 */
export function useBusy() {
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(async <T>(work: () => T | Promise<T>): Promise<T | undefined> => {
    if (running.current) return undefined;
    running.current = true;
    setBusy(true);
    try {
      return await work();
    } finally {
      running.current = false;
      // A save that closes its form unmounts it: nothing to update then.
      if (mounted.current) setBusy(false);
    }
  }, []);

  return { busy, run, isBusy: () => running.current };
}
