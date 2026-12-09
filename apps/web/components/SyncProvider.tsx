'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { hasUploaded, SyncEngine, type AccountRepository, type SyncResult } from '@postcards/data';
import { notifyDataChanged } from '../lib/data-changed';
import { uploadToAccount } from '../lib/first-upload';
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
  const [state, setState] = useState<SyncState>({ phase: 'off' });
  const run = useRef<() => void>(() => undefined);
  // Fixed for the provider's life (props only in tests).
  const [deps] = useState(() => ({ engineFor, uploaded, upload, outbox }));

  useEffect(() => {
    if (!repo.available) return;
    let active = true;
    void repo.current().then((account) => active && setUserId(account?.id));
    const stop = repo.subscribe((account) => active && setUserId(account?.id));
    return () => {
      active = false;
      stop();
    };
  }, [repo]);

  useEffect(() => {
    if (!userId) {
      run.current = () => undefined;
      const id = setTimeout(() => setState({ phase: 'off' }), 0);
      return () => clearTimeout(id);
    }
    const engine = deps.engineFor(userId);
    if (!engine) return;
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
  }, [userId, deps]);

  const syncNow = useCallback(() => run.current(), []);
  return <SyncContext.Provider value={{ state, syncNow }}>{children}</SyncContext.Provider>;
}
