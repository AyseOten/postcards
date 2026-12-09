import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { noAccount, type Account, type AccountRepository } from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { AccountSection } from '../components/AccountSection';

const m = getMessages('tr');

function fakeAccount(initial: Account | null) {
  let listener: ((a: Account | null) => void) | undefined;
  const repo: AccountRepository & {
    signIn: jest.Mock;
    signOut: jest.Mock;
    deleteAccount: jest.Mock;
  } = {
    available: true,
    current: jest.fn(async () => initial),
    subscribe: (cb) => {
      listener = cb;
      return () => (listener = undefined);
    },
    signIn: jest.fn(async () => {}),
    signOut: jest.fn(async () => listener?.(null)),
    deleteAccount: jest.fn(async () => listener?.(null)),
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

  it('as a guest, the Ayarlar page says "Hesabını bağla" and signs in through the sign-in window (2026-12-09)', async () => {
    const { repo } = fakeAccount(null);
    render(<AccountSection repository={repo} embedded />);
    await act(async () => {});
    expect(screen.getByRole('heading', { name: m.settings.connectTitle })).toBeInTheDocument();
    expect(screen.getByText(m.settings.connectText)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: m.account.guestSignIn }));
    expect(screen.getByRole('dialog', { name: m.signIn.title })).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.signIn.google }));
    });
    expect(repo.signIn).toHaveBeenCalledWith('google', expect.any(String));
  });

  it('signed in, the Ayarlar page says "Yedeklendi", downloads, and signs out and deletes last (2026-12-09)', async () => {
    const { repo } = fakeAccount({ id: 'u1', email: 'ayse@example.com', provider: 'google' });
    const download = jest.fn(async () => {});
    render(
      <AccountSection
        repository={repo}
        embedded
        upload={jest.fn()}
        uploaded={() => true}
        download={download}
      />,
    );
    await act(async () => {});
    expect(screen.getByText(m.account.backedUp)).toBeInTheDocument();
    expect(screen.getByText('ayse@example.com')).toBeInTheDocument();
    expect(screen.getByText(m.account.viaGoogle)).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.account.exportData }));
    });
    expect(download).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: m.account.signOut })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: m.account.deleteAccount }));
    // A modal dialog, not a panel inside the card (2026-12-09).
    const dialog = screen.getByRole('dialog', { name: m.account.deleteAccount });
    expect(dialog).toHaveTextContent(m.account.deleteWarning);
    expect(within(dialog).getByRole('button', { name: m.account.deleteCancel })).toHaveFocus();
  });

  it('as a guest without a backend, says the data is on this device and still offers the export', async () => {
    const downloadLocal = jest.fn(async () => {});
    render(<AccountSection repository={noAccount} embedded downloadLocal={downloadLocal} />);
    expect(screen.getByRole('heading', { name: m.account.guestTitle })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: m.account.guestSignIn })).not.toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.account.exportData }));
    });
    expect(downloadLocal).toHaveBeenCalled();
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
    render(<AccountSection repository={repo} upload={jest.fn()} uploaded={() => true} />);
    await act(async () => {});
    expect(screen.getByText('ayse@example.com ile giriş yaptın')).toBeInTheDocument();
    expect(screen.getByText(m.account.signOutNote)).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: m.account.signOut }));
    });
    expect(repo.signOut).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: m.account.google })).toBeInTheDocument();
  });

  describe('the first sign-in on this device', () => {
    const summary = { uploaded: { countries: 38, trips: 4, memories: 12, other: 3 }, received: 0 };

    it('uploads once and says what was added', async () => {
      const { repo } = fakeAccount({ id: 'u1' });
      const upload = jest.fn(async () => summary);
      render(<AccountSection repository={repo} upload={upload} uploaded={() => false} />);
      await act(async () => {});
      expect(upload).toHaveBeenCalledTimes(1);
      expect(upload).toHaveBeenCalledWith('u1');
      expect(
        screen.getByText('38 ülke, 4 seyahat ve 12 anı hesabına eklendi.'),
      ).toBeInTheDocument();
    });

    it('offers a reload when records came from the account', async () => {
      const { repo } = fakeAccount({ id: 'u1' });
      const upload = jest.fn(async () => ({ ...summary, received: 5 }));
      render(<AccountSection repository={repo} upload={upload} uploaded={() => false} />);
      await act(async () => {});
      expect(screen.getByText(/Hesabından bu cihaza 5 kayıt geldi/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: m.account.reload })).toBeInTheDocument();
    });

    it('does not upload again on a device that already did', async () => {
      const { repo } = fakeAccount({ id: 'u1' });
      const upload = jest.fn(async () => summary);
      render(<AccountSection repository={repo} upload={upload} uploaded={() => true} />);
      await act(async () => {});
      expect(upload).not.toHaveBeenCalled();
      expect(screen.getByText(m.account.upToDate)).toBeInTheDocument();
    });

    it('can try again after a failed upload', async () => {
      const { repo } = fakeAccount({ id: 'u1' });
      const upload = jest
        .fn()
        .mockRejectedValueOnce(new Error('offline'))
        .mockResolvedValueOnce(summary);
      render(<AccountSection repository={repo} upload={upload} uploaded={() => false} />);
      await act(async () => {});
      expect(screen.getByRole('alert')).toHaveTextContent(m.account.uploadFailed);
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: m.account.retry }));
      });
      expect(upload).toHaveBeenCalledTimes(2);
      expect(screen.getByText(/38 ülke/)).toBeInTheDocument();
    });
  });

  describe('downloading data and deleting the account', () => {
    const signedIn = () => fakeAccount({ id: 'u1', email: 'ayse@example.com' });

    it('downloads the account’s data, and says so when it fails', async () => {
      const { repo } = signedIn();
      const download = jest
        .fn()
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error());
      render(<AccountSection repository={repo} uploaded={() => true} download={download} />);
      await act(async () => {});
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: m.account.exportData }));
      });
      expect(download).toHaveBeenCalledTimes(1);
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: m.account.exportData }));
      });
      expect(screen.getByRole('status')).toHaveTextContent(m.account.exportFailed);
    });

    it('deletes only after two confirmations, keeping this device’s data by default', async () => {
      const { repo } = signedIn();
      const clearLocal = jest.fn(async () => {});
      render(<AccountSection repository={repo} uploaded={() => true} clearLocal={clearLocal} />);
      await act(async () => {});
      fireEvent.click(screen.getByRole('button', { name: m.account.deleteAccount }));
      expect(
        within(screen.getByRole('dialog', { name: m.account.deleteAccount })).getByText(
          m.account.deleteWarning,
        ),
      ).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: m.account.deleteKeepLocal })).toBeChecked();
      fireEvent.click(screen.getByRole('button', { name: m.account.deleteContinue }));
      expect(repo.deleteAccount).not.toHaveBeenCalled();
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: m.account.deleteFinal }));
      });
      expect(repo.deleteAccount).toHaveBeenCalledTimes(1);
      expect(clearLocal).not.toHaveBeenCalled();
      expect(screen.getByText(m.account.deleted)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: m.account.google })).toBeInTheDocument();
    });

    it('clears this device too when asked, and can be cancelled', async () => {
      const { repo } = signedIn();
      const clearLocal = jest.fn(async () => {});
      render(<AccountSection repository={repo} uploaded={() => true} clearLocal={clearLocal} />);
      await act(async () => {});
      fireEvent.click(screen.getByRole('button', { name: m.account.deleteAccount }));
      fireEvent.click(screen.getByRole('button', { name: m.account.deleteCancel }));
      expect(screen.queryByText(m.account.deleteWarning)).not.toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: m.account.deleteAccount }));
      fireEvent.click(screen.getByRole('checkbox', { name: m.account.deleteKeepLocal }));
      fireEvent.click(screen.getByRole('button', { name: m.account.deleteContinue }));
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: m.account.deleteFinal }));
      });
      expect(clearLocal).toHaveBeenCalledTimes(1);
    });

    it('keeps the account and says so when deleting fails', async () => {
      const { repo } = signedIn();
      repo.deleteAccount.mockRejectedValueOnce(new Error('offline'));
      render(<AccountSection repository={repo} uploaded={() => true} clearLocal={jest.fn()} />);
      await act(async () => {});
      fireEvent.click(screen.getByRole('button', { name: m.account.deleteAccount }));
      fireEvent.click(screen.getByRole('button', { name: m.account.deleteContinue }));
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: m.account.deleteFinal }));
      });
      expect(screen.getByRole('status')).toHaveTextContent(m.account.deleteFailed);
      expect(screen.getByText('ayse@example.com ile giriş yaptın')).toBeInTheDocument();
    });
  });
});
