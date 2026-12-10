import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Account, AccountRepository, SyncResult } from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { AccountSection } from '../components/AccountSection';
import { I18nProvider } from '../components/I18nProvider';
import { SYNC_DELAY_MS, SyncProvider } from '../components/SyncProvider';
import { useDataVersion } from '@postcards/app';

const m = getMessages('tr');
const me: Account = { id: 'u1', email: 'ayse@example.com', provider: 'google' };

function signedIn(account: Account | null = me): AccountRepository {
  return {
    available: true,
    current: async () => account,
    subscribe: () => () => undefined,
    signIn: async () => undefined,
    signOut: async () => undefined,
    deleteAccount: async () => undefined,
  };
}

function fakeEngine(results: (SyncResult | Error)[] = []) {
  let last: string | undefined;
  const sync = jest.fn(async () => {
    const next = results.shift() ?? { sent: 0, received: 0 };
    if (next instanceof Error) throw next;
    last = '2026-12-10T14:32:00.000Z';
    return next;
  });
  return { sync, lastSynced: () => last };
}

function outbox() {
  let listener: (() => void) | undefined;
  return {
    subscribe: (l: () => void) => {
      listener = l;
      return () => (listener = undefined);
    },
    change: () => listener?.(),
  };
}

/** Shows how many times the data was announced as changed. */
function Version() {
  return <span data-testid="version">{useDataVersion()}</span>;
}

async function show(
  engine: ReturnType<typeof fakeEngine> & Partial<Record<string, unknown>>,
  box = outbox(),
  uploaded = () => true,
  firstUpload: (userId: string) => Promise<unknown> = () => new Promise(() => undefined),
) {
  const repo = signedIn();
  render(
    <I18nProvider locale="tr" messages={m}>
      <SyncProvider
        repository={repo}
        engineFor={() => engine}
        uploaded={uploaded}
        upload={firstUpload}
        outbox={box}
      >
        <AccountSection
          repository={repo}
          embedded
          upload={jest.fn(() => new Promise<never>(() => undefined))}
          uploaded={uploaded}
        />
        <Version />
      </SyncProvider>
    </I18nProvider>,
  );
  // The session arrives asynchronously, then the first sync is scheduled: let both happen.
  for (let i = 0; i < 3; i++) {
    await act(async () => {
      await jest.advanceTimersByTimeAsync(10);
    });
  }
  return box;
}

describe('Ongoing sync on every page (Phase 4 sync spec §4–5)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('syncs when the app opens, says "Yedeklendi" with the time, and refreshes pages on news', async () => {
    const engine = fakeEngine([{ sent: 0, received: 2 }]);
    await show(engine);
    expect(engine.sync).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent(m.account.backedUp);
    expect(screen.getByText(/^Son eşitleme: \d{2}:\d{2}$/)).toBeInTheDocument();
    expect(screen.getByTestId('version')).toHaveTextContent('1');
  });

  it('sends a change three seconds after it, together with the ones made meanwhile', async () => {
    const engine = fakeEngine();
    const box = await show(engine);
    box.change();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(SYNC_DELAY_MS - 500);
    });
    box.change();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(SYNC_DELAY_MS - 500);
    });
    expect(engine.sync).toHaveBeenCalledTimes(1);
    await act(async () => {
      await jest.advanceTimersByTimeAsync(600);
    });
    expect(engine.sync).toHaveBeenCalledTimes(2);
  });

  it('syncs again when the tab comes back and when the browser is back online', async () => {
    const engine = fakeEngine();
    await show(engine);
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('online'));
      await jest.advanceTimersByTimeAsync(10);
    });
    expect(engine.sync).toHaveBeenCalledTimes(3);
  });

  it('tells when a newer change from another device overtook this one, and brings it back on request', async () => {
    let conflicts = [
      {
        id: 'c1',
        table: 'trips' as const,
        key: 't1',
        at: '2026-12-10T14:30:00.000Z',
        theirs: 'changed' as const,
        mine: { op: 'upsert' as const, record: { id: 't1', title: 'Roma' } },
      },
    ];
    const engine = {
      ...fakeEngine(),
      conflicts: () => conflicts,
      keepMine: jest.fn(async () => {
        conflicts = [];
        return true;
      }),
      dismissConflict: jest.fn(),
    };
    await show(engine);
    expect(
      screen.getByText(
        '“Roma” seyahati başka bir cihazda daha yeni değiştirildi; bu cihazdaki değişikliğin kaydedilmedi.',
      ),
    ).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.account.keepMine }));
    });
    expect(engine.keepMine).toHaveBeenCalledWith('c1');
    // Brought back: pages refresh, it is sent, and the notice goes.
    expect(screen.getByTestId('version')).toHaveTextContent('1');
    expect(engine.sync).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('button', { name: m.account.keepMine })).not.toBeInTheDocument();
  });

  it('says when it could not sync, and tries again on a tap', async () => {
    const engine = fakeEngine([new Error('500'), { sent: 1, received: 0 }]);
    await show(engine);
    const retry = screen.getByRole('button', {
      name: `${m.account.syncFailed} · ${m.account.retry}`,
    });
    await act(async () => {
      fireEvent.click(retry);
      await jest.advanceTimersByTimeAsync(10);
    });
    expect(engine.sync).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('status')).toHaveTextContent(m.account.backedUp);
  });

  it('runs the first-sign-in upload from any page, then starts syncing', async () => {
    const engine = fakeEngine();
    let done = false;
    let finish: () => void = () => undefined;
    const firstUpload = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = () => {
            done = true;
            resolve();
          };
        }),
    );
    await show(engine, outbox(), () => done, firstUpload);
    expect(firstUpload).toHaveBeenCalledWith('u1');
    expect(engine.sync).not.toHaveBeenCalled();
    await act(async () => {
      finish();
      await jest.advanceTimersByTimeAsync(10);
    });
    expect(engine.sync).toHaveBeenCalledTimes(1);
  });
});
