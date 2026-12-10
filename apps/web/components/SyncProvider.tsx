'use client';

import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  hasUploaded,
  SyncEngine,
  type AccountRepository,
  type SyncConflict,
  type SyncResult,
} from '@postcards/data';
import { notifyDataChanged } from '@postcards/app';
import { uploadToAccount } from '../lib/first-upload';
import { SyncConflicts } from './SyncConflicts';
import { accountRepository, accountTables, localStores, syncOutbox } from '../lib/repositories';

export type SyncPhase = 'off' | 'syncing' | 'synced' | 'offline' | 'failed';

export interface SyncState {
  phase: SyncPhase;
  /** ISO time the last sync finished. */
  lastAt?: string;
}

interface SyncApi {
  state: SyncState;
  /** "Tekrar dene", and after the first-sign-in upload. */
  syncNow: () => void;
}

const SyncContext = createContext<SyncApi>({ state: { phase: 'off' }, syncNow: () => undefined });

export const useSync = () => useContext(SyncContext);

/** A sync this soon after the last local change (spec §4: changes made together go together). */
export const SYNC_DELAY_MS = 3000;

interface Engine {
  sync(): Promise<SyncResult>;
  lastSynced(): string | undefined;
  /** This device's changes a newer one overtook (2026-12-10); optional for test engines. */
  conflicts?(): SyncConflict[];
  keepMine?(id: string): Promise<boolean>;
  dismissConflict?(id: string): void;
}

/**
 * Keeps a signed-in device in step with the account on every page (Phase 4 sync spec, ADR
 * 0034): on open, when the tab comes back, when the browser is back online, a few seconds after
 * a change, and on request. Only after the first-sign-in upload has run on this device. Pages
 * reading a collection refresh when changes arrive from another device.
 */
export function SyncProvider({
  children,
  repository,
  engineFor = (userId) => {
    const tables = accountTables();
    return tables ? new SyncEngine(userId, localStores, tables, syncOutbox) : undefined;
  },
  uploaded = hasUploaded,
  upload = uploadToAccount,
  outbox = syncOutbox,
}: {
  children: ReactNode;
  /** For tests. */
  repository?: AccountRepository;
  engineFor?: (userId: string) => Engine | undefined;
  uploaded?: (userId: string) => boolean;
  /** The first-sign-in upload, shared with the Ayarlar page. */
  upload?: (userId: string) => Promise<unknown>;
  outbox?: { subscribe(listener: () => void): () => void };
}) {
  const [repo] = useState(() => repository ?? accountRepository());
  const [userId, setUserId] = useState<string>();
  const [state, setRawState] = useState<SyncState>({ phase: 'off' });
  /**
   * Every change of this state is a transition, and an unchanged state is not set again
   * (2026-12-09, found in CI): an urgent update above a page that is still streaming in makes
   * React drop the server HTML of that part and render it again, and the server's late copy
   * was left in a hidden element: two maps, the second one in `div#S:0`. A transition lets
   * React finish hydrating first.
   */
  const setState = useCallback((next: SyncState | ((s: SyncState) => SyncState)) => {
    startTransition(() =>
      setRawState((s) => {
        const value = typeof next === 'function' ? next(s) : next;
        return value.phase === s.phase && value.lastAt === s.lastAt ? s : value;
      }),
    );
  }, []);
  const run = useRef<() => void>(() => undefined);
  const engineRef = useRef<Engine | undefined>(undefined);
  const [conflicts, setConflicts] = useState<SyncConflict[]>([]);
  const readConflicts = useCallback(
    () => startTransition(() => setConflicts(engineRef.current?.conflicts?.() ?? [])),
    [],
  );
  // Fixed for the provider's life (props only in tests).
  const [deps] = useState(() => ({ engineFor, uploaded, upload, outbox }));

  useEffect(() => {
    if (!repo.available) return;
    let active = true;
    const signedIn = (id: string | undefined) => active && startTransition(() => setUserId(id));
    void repo.current().then((account) => signedIn(account?.id));
    const stop = repo.subscribe((account) => signedIn(account?.id));
    return () => {
      active = false;
      stop();
    };
  }, [repo]);

  useEffect(() => {
    if (!userId) {
      run.current = () => undefined;
      engineRef.current = undefined;
      setState({ phase: 'off' });
      readConflicts();
      return;
    }
    const engine = deps.engineFor(userId);
    if (!engine) return;
    engineRef.current = engine;
    readConflicts();
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const go = () => {
      if (!active) return;
      // The first-sign-in upload comes first, whatever page the sign-in came back to.
      if (!deps.uploaded(userId)) {
        deps.upload(userId).then(
          () => active && deps.uploaded(userId) && go(),
          () => active && setState((s) => ({ ...s, phase: 'failed' })),
        );
        return;
      }
      setState((s) => ({ phase: 'syncing', lastAt: s.lastAt ?? engine.lastSynced() }));
      engine.sync().then(
        (result) => {
          if (!active) return;
          setState({ phase: 'synced', lastAt: engine.lastSynced() });
          if (result.received > 0) notifyDataChanged();
          readConflicts();
        },
        () => {
          if (!active) return;
          const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
          setState({ phase: offline ? 'offline' : 'failed', lastAt: engine.lastSynced() });
        },
      );
    };
    run.current = go;

    const visible = () => document.visibilityState === 'visible' && go();
    const offline = () => setState((s) => ({ ...s, phase: 'offline' }));
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(go, SYNC_DELAY_MS);
    };
    const first = setTimeout(go, 0);
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('online', go);
    window.addEventListener('offline', offline);
    const stop = deps.outbox.subscribe(later);
    return () => {
      active = false;
      clearTimeout(first);
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('online', go);
      window.removeEventListener('offline', offline);
      stop();
    };
  }, [userId, deps, setState, readConflicts]);

  const syncNow = useCallback(() => run.current(), []);
  /** "Bu cihazdakini kullan": this device's version comes back and goes to the account. */
  const keepMine = useCallback(
    async (id: string) => {
      if (await engineRef.current?.keepMine?.(id)) {
        notifyDataChanged();
        run.current();
      }
      readConflicts();
    },
    [readConflicts],
  );
  const dismiss = useCallback(
    (id: string) => {
      engineRef.current?.dismissConflict?.(id);
      readConflicts();
    },
    [readConflicts],
  );
  // The same object while nothing changed, so pages under the provider are not updated for nothing.
  const value = useMemo(() => ({ state, syncNow }), [state, syncNow]);
  return (
    <SyncContext.Provider value={value}>
      {children}
      <SyncConflicts conflicts={conflicts} onKeep={keepMine} onDismiss={dismiss} />
    </SyncContext.Provider>
  );
}
