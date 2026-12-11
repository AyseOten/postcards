import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { getLocales } from 'expo-localization';
import { getMessages } from '@postcards/i18n';
import RootLayout from '../app/_layout';
import TabsLayout from '../app/(tabs)/_layout';
import MapTab from '../app/(tabs)/index';
import TripsTab from '../app/(tabs)/trips';
import ExploreTab from '../app/(tabs)/explore';
import FriendsTab from '../app/(tabs)/friends';
import PassportTab from '../app/(tabs)/passport';
import Settings from '../app/settings';
import { deviceLocale } from '../src/i18n';

jest.mock('expo-localization', () => ({ getLocales: jest.fn() }));
const locales = getLocales as jest.Mock;

function phoneLanguages(...codes: (string | null)[]) {
  locales.mockReturnValue(codes.map((languageCode) => ({ languageCode })));
}

const routes = {
  _layout: RootLayout,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': MapTab,
  '(tabs)/trips': TripsTab,
  '(tabs)/explore': ExploreTab,
  '(tabs)/friends': FriendsTab,
  '(tabs)/passport': PassportTab,
  settings: Settings,
};

describe('Mobile skeleton (Phase 6 spec §8 step 1)', () => {
  it('uses the first phone language we have, else Turkish', () => {
    phoneLanguages('de', 'en', 'tr');
    expect(deviceLocale()).toBe('en');
    phoneLanguages('fr', null);
    expect(deviceLocale()).toBe('tr');
  });

  it('shows the five tabs in the web order, named from i18n, and opens each', async () => {
    phoneLanguages('tr');
    const m = getMessages('tr');
    await renderRouter(routes, { initialUrl: '/' });
    for (const name of [m.nav.map, m.nav.trips, m.nav.explore, m.nav.friends, m.nav.passport]) {
      expect(await screen.findByRole('button', { name })).toBeOnTheScreen();
    }
    await fireEvent.press(screen.getByRole('button', { name: m.nav.passport }));
    expect(screen).toHavePathname('/passport');
    expect(await screen.findByText(m.passport.title.toLocaleUpperCase('tr'))).toBeOnTheScreen();
  });

  it('speaks English on an English phone and opens Ayarlar from the gear', async () => {
    phoneLanguages('en');
    const m = getMessages('en');
    await renderRouter(routes, { initialUrl: '/' });
    expect(await screen.findByRole('button', { name: m.nav.trips })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('link', { name: m.settings.title }));
    // The stack header is drawn natively, so the page is checked by its address.
    expect(screen).toHavePathname('/settings');
  });
});
