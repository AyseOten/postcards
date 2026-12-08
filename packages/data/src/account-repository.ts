/**
 * The optional account (Phase 4 spec §5.2, ADR 0026). The UI asks this repository who is signed
 * in and starts or ends a sign-in; it never touches Supabase itself (CLAUDE.md).
 */
export type SignInProvider = 'google' | 'apple';

export interface Account {
  id: string;
  email?: string;
  provider?: SignInProvider;
}

export interface AccountRepository {
  /** False when the app has no backend configured: the account UI stays hidden (guest mode). */
  readonly available: boolean;
  current(): Promise<Account | null>;
  /** Calls back on every sign-in and sign-out; returns the unsubscribe function. */
  subscribe(listener: (account: Account | null) => void): () => void;
  /** Leaves the page for the provider and comes back to `returnTo`. */
  signIn(provider: SignInProvider, returnTo: string): Promise<void>;
  signOut(): Promise<void>;
  /**
   * Deletes the account and everything in it on the server, then ends the session here. The
   * data on this device is not touched (the caller decides, Phase 4 spec §5.2).
   */
  deleteAccount(): Promise<void>;
}

/**
 * The few Supabase Auth calls used here, typed structurally so this package does not depend on
 * the Supabase client (the web app passes its client in; tests pass a fake).
 */
interface AuthUser {
  id: string;
  email?: string;
  app_metadata?: { provider?: string };
}
interface AuthSession {
  user: AuthUser;
  access_token?: string;
}
export interface AuthClient {
  auth: {
    getSession(): Promise<{ data: { session: AuthSession | null }; error: unknown }>;
    onAuthStateChange(callback: (event: string, session: AuthSession | null) => void): {
      data: { subscription: { unsubscribe(): void } };
    };
    signInWithOAuth(options: {
      provider: SignInProvider;
      options?: { redirectTo?: string };
    }): Promise<{ error: unknown }>;
    signOut(options?: { scope?: 'global' | 'local' | 'others' }): Promise<{ error: unknown }>;
  };
}

function toAccount(session: AuthSession | null): Account | null {
  if (!session) return null;
  const provider = session.user.app_metadata?.provider;
  return {
    id: session.user.id,
    ...(session.user.email ? { email: session.user.email } : {}),
    ...(provider === 'google' || provider === 'apple' ? { provider } : {}),
  };
}

/** The part of `fetch` used here, so this package needs no DOM types. */
export type Fetcher = (
  url: string,
  init: { method: string; headers: Record<string, string> },
) => Promise<{ ok: boolean; status: number }>;

const defaultFetcher: Fetcher = (url, init) => {
  const f = (globalThis as { fetch?: Fetcher }).fetch;
  if (!f) return Promise.reject(new AccountError('no network'));
  return f(url, init);
};

export class AccountError extends Error {
  constructor(message: string, cause?: unknown) {
    super(message, { cause });
    this.name = 'AccountError';
  }
}

export class SupabaseAccountRepository implements AccountRepository {
  readonly available = true;

  constructor(
    private readonly client: AuthClient,
    /** The server route that deletes the signed-in account (apps/web/app/api/account/delete). */
    private readonly deleteUrl = '/api/account/delete',
    private readonly fetcher: Fetcher = defaultFetcher,
  ) {}

  async current(): Promise<Account | null> {
    const { data, error } = await this.client.auth.getSession();
    // A broken or expired session counts as signed out; the guest data on the device stays.
    if (error) return null;
    return toAccount(data.session);
  }

  subscribe(listener: (account: Account | null) => void): () => void {
    const { data } = this.client.auth.onAuthStateChange((_event, session) =>
      listener(toAccount(session)),
    );
    return () => data.subscription.unsubscribe();
  }

  async signIn(provider: SignInProvider, returnTo: string): Promise<void> {
    const { error } = await this.client.auth.signInWithOAuth({
      provider,
      options: { redirectTo: returnTo },
    });
    if (error) throw new AccountError('sign-in failed', error);
  }

  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut();
    if (error) throw new AccountError('sign-out failed', error);
  }

  async deleteAccount(): Promise<void> {
    const { data } = await this.client.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new AccountError('not signed in');
    const response = await this.fetcher(this.deleteUrl, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new AccountError(`delete failed: ${response.status}`);
    // The account is gone on the server, so only this device's session is ended.
    await this.client.auth.signOut({ scope: 'local' });
  }
}

/** Guest-only builds (no Supabase keys): no account, nothing to show. */
export const noAccount: AccountRepository = {
  available: false,
  current: async () => null,
  subscribe: () => () => {},
  signIn: async () => {
    throw new AccountError('no backend configured');
  },
  signOut: async () => {},
  deleteAccount: async () => {
    throw new AccountError('no backend configured');
  },
};
