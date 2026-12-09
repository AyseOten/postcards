import { render, screen, within } from '@testing-library/react';
import { getMessages, type Locale } from '@postcards/i18n';
import ExplorePage from '../app/[lang]/explore/page';
import SettingsPage from '../app/[lang]/settings/page';
import TripsPage from '../app/[lang]/trips/page';
import { I18nProvider } from '../components/I18nProvider';
import { TabNav } from '../components/shell/TabNav';
import { tabFromPath, tabHref } from '../lib/tabs';

let pathname = '/tr';
jest.mock('next/navigation', () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push: jest.fn() }),
  notFound: () => {
    throw new Error('notFound');
  },
}));

const params = (lang: string) => ({ params: Promise.resolve({ lang }) });

function renderNav(locale: Locale, path: string) {
  pathname = path;
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <TabNav />
    </I18nProvider>,
  );
}

describe('tabs (SPEC.md §5.13)', () => {
  it('maps paths to tabs and back', () => {
    expect(tabFromPath('/tr')).toBe('map');
    expect(tabFromPath('/en/passport')).toBe('passport');
    // Ayarlar opens from the header's gear and belongs to no tab (2026-12-09).
    expect(tabFromPath('/tr/settings')).toBeUndefined();
    expect(tabFromPath('/tr/l')).toBe('friends');
    expect(tabFromPath('/en/trips/2026')).toBe('trips');
    expect(tabFromPath('/en/unknown')).toBe('map');
    expect(tabHref('en', 'map')).toBe('/en');
    expect(tabHref('tr', 'friends')).toBe('/tr/friends');
  });

  it('shows five tabs in order and marks the current one', () => {
    const m = getMessages('tr');
    renderNav('tr', '/tr/explore');

    const nav = screen.getByRole('navigation', { name: m.nav.label });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      m.nav.map,
      m.nav.trips,
      m.nav.explore,
      m.nav.friends,
      m.nav.passport,
    ]);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/tr',
      '/tr/trips',
      '/tr/explore',
      '/tr/friends',
      '/tr/passport',
    ]);
    expect(within(nav).getByRole('link', { name: m.nav.explore })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: m.nav.map })).not.toHaveAttribute('aria-current');
  });

  it('uses the page language', () => {
    renderNav('en', '/en');
    expect(screen.getByRole('link', { name: 'Passport' })).toHaveAttribute('href', '/en/passport');
  });

  it('trips is built: it opens with "Yeni seyahat" (Phase 3 spec §5.1)', async () => {
    const m = getMessages('tr');
    render(await TripsPage(params('tr')));
    expect(screen.getByRole('heading', { level: 1, name: m.trips.title })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: m.trips.new })).toBeInTheDocument();
  });

  it('explore is built: it opens with the country search (Phase 2 spec §5.6)', async () => {
    const m = getMessages('tr');
    render(await ExplorePage(params('tr')));
    expect(screen.getByRole('heading', { level: 1, name: m.explore.title })).toBeInTheDocument();
  });

  it('has the language, currency and theme settings on the Ayarlar page (2026-12-09)', async () => {
    const m = getMessages('tr');
    pathname = '/tr/settings';
    render(
      <I18nProvider locale="tr" messages={m}>
        {await SettingsPage(params('tr'))}
      </I18nProvider>,
    );
    expect(screen.getByRole('heading', { level: 1, name: m.settings.title })).toBeInTheDocument();
    const prefs = screen.getByRole('region', { name: m.settings.prefsLabel });
    expect(within(prefs).getByRole('navigation', { name: m.language.label })).toBeInTheDocument();
    expect(within(prefs).getByRole('group', { name: m.theme.label })).toBeInTheDocument();
    expect(within(prefs).getByText(m.settings.homeCurrency)).toBeInTheDocument();
  });

  it('rejects an unknown language', async () => {
    await expect(TripsPage(params('xx'))).rejects.toThrow('notFound');
  });
});
