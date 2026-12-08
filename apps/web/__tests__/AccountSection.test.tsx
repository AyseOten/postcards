import { act, fireEvent, render, screen } from '@testing-library/react';
import { noAccount, type Account, type AccountRepository } from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { AccountSection } from '../components/AccountSection';

const m = getMessages('tr');

function fakeAccount(initial: Account | null) {
  let listener: ((a: Account | null) => void) | undefined;
  const repo: AccountRepository & { signIn: jest.Mock; signOut: jest.Mock } = {
    available: true,
    current: jest.fn(async () => initial),
    subscribe: (cb) => {
      listener = cb;
      return () => (listener = undefined);
    },
    signIn: jest.fn(async () => {}),
    signOut: jest.fn(async () => listener?.(null)),
  };
  return { repo, emit: (a: Account | null) => listener?.(a) };
}

describe('"Hesap" in the Passport (Phase 4 spec §5.2)', () => {
  it('stays hidden without a backend (guest-only builds)', async () => {
    const { container } = render(<AccountSection repository={noAccount} />);
    await act(async () => {});
    expect(container).toBeEmptyDOMElement();
  });

  it('offers Google and Apple, says the account is optional, and starts sign-in', async () => {
    const { repo } = fakeAccount(null);
    render(<AccountSection repository={repo} />);
    await act(async () => {});
    expect(screen.getByRole('heading', { name: m.account.title })).toBeInTheDocument();
    expect(screen.getByText(m.account.intro)).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.account.apple }));
    });
    expect(repo.signIn).toHaveBeenCalledWith('apple', window.location.href);
  });

  it('says when sign-in could not start', async () => {
    const { repo } = fakeAccount(null);
    repo.signIn.mockRejectedValueOnce(new Error('offline'));
    render(<AccountSection repository={repo} />);
    await act(async () => {});
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.account.google }));
    });
    expect(screen.getByRole('alert')).toHaveTextContent(m.account.failed);
    expect(screen.getByRole('button', { name: m.account.google })).toBeEnabled();
  });

  it('shows who is signed in, and signs out keeping the data on the device', async () => {
    const { repo } = fakeAccount({ id: 'u1', email: 'ayse@example.com', provider: 'google' });
    render(<AccountSection repository={repo} />);
    await act(async () => {});
    expect(screen.getByText('ayse@example.com ile giriş yaptın')).toBeInTheDocument();
    expect(screen.getByText(m.account.signOutNote)).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.account.signOut }));
    });
    expect(repo.signOut).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: m.account.google })).toBeInTheDocument();
  });
});
