import {
  AccountError,
  noAccount,
  SupabaseAccountRepository,
  type AuthClient,
} from './account-repository';

type Session = {
  user: { id: string; email?: string; app_metadata?: { provider?: string } };
  access_token?: string;
};

function fakeClient(session: Session | null, failures: { getSession?: boolean } = {}) {
  let listener: ((event: string, session: Session | null) => void) | undefined;
  const calls: unknown[] = [];
  const client: AuthClient = {
    auth: {
      getSession: async () => ({
        data: { session: failures.getSession ? null : session },
        error: failures.getSession ? new Error('expired') : null,
      }),
      onAuthStateChange: (cb) => {
        listener = cb;
        return { data: { subscription: { unsubscribe: () => (listener = undefined) } } };
      },
      signInWithOAuth: async (options) => {
        calls.push(options);
        return { error: null };
      },
      signOut: async (options) => {
        calls.push({ signOut: options ?? {} });
        return { error: null };
      },
    },
  };
  return { client, calls, emit: (s: Session | null) => listener?.('SIGNED_IN', s) };
}

describe('the account (Phase 4 spec §5.2)', () => {
  const alice: Session = {
    user: { id: 'u1', email: 'alice@example.com', app_metadata: { provider: 'google' } },
  };

  it('reads the signed-in account, or none', async () => {
    expect(await new SupabaseAccountRepository(fakeClient(alice).client).current()).toEqual({
      id: 'u1',
      email: 'alice@example.com',
      provider: 'google',
    });
    expect(await new SupabaseAccountRepository(fakeClient(null).client).current()).toBeNull();
  });

  it('treats a broken session as signed out', async () => {
    const repo = new SupabaseAccountRepository(fakeClient(alice, { getSession: true }).client);
    expect(await repo.current()).toBeNull();
  });

  it('tells subscribers about sign-in and sign-out until they unsubscribe', () => {
    const fake = fakeClient(null);
    const repo = new SupabaseAccountRepository(fake.client);
    const seen: unknown[] = [];
    const stop = repo.subscribe((account) => seen.push(account?.id ?? null));
    fake.emit(alice);
    fake.emit(null);
    stop();
    fake.emit(alice);
    expect(seen).toEqual(['u1', null]);
  });

  it('signs in with a provider and returns to the given page', async () => {
    const fake = fakeClient(null);
    await new SupabaseAccountRepository(fake.client).signIn('apple', 'https://x.test/tr/passport');
    expect(fake.calls).toEqual([
      { provider: 'apple', options: { redirectTo: 'https://x.test/tr/passport' } },
    ]);
  });

  it('reports a failed sign-in', async () => {
    const fake = fakeClient(null);
    fake.client.auth.signInWithOAuth = async () => ({ error: new Error('popup blocked') });
    await expect(
      new SupabaseAccountRepository(fake.client).signIn('google', '/tr'),
    ).rejects.toBeInstanceOf(AccountError);
  });

  it('has no account and no sign-in without a backend (guest-only builds)', async () => {
    expect(noAccount.available).toBe(false);
    expect(await noAccount.current()).toBeNull();
    await expect(noAccount.signIn('google', '/tr')).rejects.toBeInstanceOf(AccountError);
  });

  describe('deleting the account (Phase 4 spec §5.2)', () => {
    const signedIn: Session = { ...alice, access_token: 'token-1' };

    it('asks the server with the session token, then ends the session on this device', async () => {
      const fake = fakeClient(signedIn);
      const fetcher = jest.fn(async () => ({ ok: true, status: 204 }));
      await new SupabaseAccountRepository(
        fake.client,
        '/api/account/delete',
        fetcher,
      ).deleteAccount();
      expect(fetcher).toHaveBeenCalledWith('/api/account/delete', {
        method: 'POST',
        headers: { Authorization: 'Bearer token-1' },
      });
      expect(fake.calls).toContainEqual({ signOut: { scope: 'local' } });
    });

    it('keeps the session when the server refuses, and needs a session to start', async () => {
      const fake = fakeClient(signedIn);
      const fetcher = jest.fn(async () => ({ ok: false, status: 500 }));
      await expect(
        new SupabaseAccountRepository(fake.client, '/api/account/delete', fetcher).deleteAccount(),
      ).rejects.toBeInstanceOf(AccountError);
      expect(fake.calls).not.toContainEqual({ signOut: { scope: 'local' } });
      await expect(
        new SupabaseAccountRepository(fakeClient(null).client, '/x', fetcher).deleteAccount(),
      ).rejects.toBeInstanceOf(AccountError);
    });
  });
});
