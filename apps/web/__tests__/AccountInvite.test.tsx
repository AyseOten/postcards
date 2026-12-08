import { act, fireEvent, render, screen } from '@testing-library/react';
import type { CountryMark, Trip } from '@postcards/core';
import {
  noAccount,
  type AccountRepository,
  type MarksRepository,
  type PreferencesRepository,
  type TripsRepository,
} from '@postcards/data';
import { getMessages } from '@postcards/i18n';
import { AccountInvite } from '../components/AccountInvite';

const m = getMessages('tr');
const NOW = new Date('2026-12-08T12:00:00.000Z');
const now = () => NOW;

const account = (signedIn: boolean): AccountRepository => ({
  available: true,
  current: async () => (signedIn ? { id: 'u1' } : null),
  subscribe: () => () => {},
  signIn: async () => {},
  signOut: async () => {},
  deleteAccount: async () => {},
});
const marksRepo = (count: number, status: CountryMark['status'] = 'visited') =>
  ({
    list: async () =>
      ['JP', 'IT', 'FR', 'ES', 'GR', 'DE'].slice(0, count).map((countryCode) => ({
        countryCode,
        status,
        createdAt: '2026-01-01T00:00:00.000Z',
      })),
  }) as unknown as MarksRepository;
const tripsRepo = (count: number) =>
  ({
    list: async () => Array.from({ length: count }, (_, i) => ({ id: `t${i}` }) as Trip),
  }) as unknown as TripsRepository;
const prefsRepo = (snoozedUntil?: string) => {
  const set = jest.fn(async () => {});
  return {
    prefs: {
      getInviteSnoozedUntil: async () => snoozedUntil,
      setInviteSnoozedUntil: set,
    } as unknown as PreferencesRepository,
    set,
  };
};

async function show(props: Partial<Parameters<typeof AccountInvite>[0]>) {
  const { container } = render(
    <AccountInvite
      account={account(false)}
      marks={marksRepo(0)}
      trips={tripsRepo(0)}
      prefs={prefsRepo().prefs}
      now={now}
      {...props}
    />,
  );
  await act(async () => {});
  return container;
}

describe('the account invitation (Phase 4 spec §5.2)', () => {
  it('appears after the 5th country, linking to the account card', async () => {
    await show({ marks: marksRepo(5) });
    expect(screen.getByRole('heading', { name: m.account.inviteTitle })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: m.account.inviteOpen })).toHaveAttribute(
      'href',
      '/tr/passport#account',
    );
  });

  it('appears after the first trip, but not for 4 countries or wishlist ones', async () => {
    expect(await show({ marks: marksRepo(4) })).toBeEmptyDOMElement();
    expect(await show({ marks: marksRepo(6, 'wishlist') })).toBeEmptyDOMElement();
    await show({ trips: tripsRepo(1) });
    expect(screen.getByText(m.account.inviteText)).toBeInTheDocument();
  });

  it('never appears when signed in, without a backend or while snoozed', async () => {
    expect(await show({ marks: marksRepo(6), account: account(true) })).toBeEmptyDOMElement();
    expect(await show({ marks: marksRepo(6), account: noAccount })).toBeEmptyDOMElement();
    expect(
      await show({ marks: marksRepo(6), prefs: prefsRepo('2027-01-01T00:00:00.000Z').prefs }),
    ).toBeEmptyDOMElement();
  });

  it('"Daha sonra" hides it for 30 days', async () => {
    const { prefs, set } = prefsRepo();
    const container = await show({ marks: marksRepo(5), prefs });
    fireEvent.click(screen.getByRole('button', { name: m.account.inviteLater }));
    expect(container).toBeEmptyDOMElement();
    expect(set).toHaveBeenCalledWith('2027-01-07T12:00:00.000Z');
  });
});
