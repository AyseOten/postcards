import { ActionSheetIOS } from 'react-native';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Slot } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { format, getMessages } from '@postcards/i18n';
import ExploreTab from '../app/(tabs)/explore';
import CountryScreen from '../app/country/[code]';
import { I18nProvider } from '../src/i18n';
import { stores } from '../src/repositories';

const mockItems = new Map<string, string>();
jest.mock('expo-sqlite/kv-store', () => ({
  Storage: {
    getItemSync: (key: string) => mockItems.get(key) ?? null,
    setItemSync: (key: string, value: string) => void mockItems.set(key, value),
  },
}));
// No network in tests: the rates come from storage only.
globalThis.fetch = jest.fn(() => Promise.reject(new Error('offline'))) as unknown as typeof fetch;

/** The "⋯" and status menus: on iOS the system's action sheet (no native module in tests). */
const sheet = jest
  .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
  .mockImplementation(() => undefined);
function pressSheet(text: string) {
  const [options, callback] = sheet.mock.calls.at(-1) ?? [];
  const index = options?.options.findIndex((o) => o === text) ?? -1;
  if (index < 0) throw new Error(`no "${text}" in the menu`);
  callback?.(index);
}

const m = getMessages('tr');

function Layout() {
  return (
    <GestureHandlerRootView>
      <I18nProvider locale="tr">
        <Slot />
      </I18nProvider>
    </GestureHandlerRootView>
  );
}

async function open(url: string) {
  await renderRouter(
    { _layout: Layout, explore: ExploreTab, 'country/[code]': CountryScreen },
    { initialUrl: url },
  );
}

beforeEach(() => {
  mockItems.clear();
  sheet.mockClear();
});

describe('Keşfet on the phone (logic 1:1 with the web)', () => {
  it('finds a country by search and marks it from its menu', async () => {
    await open('/explore');
    await act(async () =>
      fireEvent.changeText(await screen.findByLabelText(m.explore.search), 'japon'),
    );
    await act(async () =>
      fireEvent.press(
        await screen.findByLabelText(format(m.explore.markCountry, { country: 'Japonya' })),
      ),
    );
    await act(async () => pressSheet(m.status.visited));
    expect(
      await screen.findByLabelText(
        format(m.explore.changeMark, { country: 'Japonya', status: m.status.visited }),
      ),
    ).toBeOnTheScreen();
    expect((await stores.marks.list()).map((mark) => mark.countryCode)).toEqual(['JP']);
  });

  it('filters by continent', async () => {
    await open('/explore');
    await screen.findByLabelText(format(m.explore.markCountry, { country: 'Almanya' }));
    const chip = screen.getAllByText(m.continents.OC)[0];
    if (!chip) throw new Error('no Okyanusya chip');
    await act(async () => fireEvent.press(chip));
    expect(
      screen.queryByLabelText(format(m.explore.markCountry, { country: 'Almanya' })),
    ).toBeNull();
    expect(
      screen.getByLabelText(format(m.explore.markCountry, { country: 'Avustralya' })),
    ).toBeOnTheScreen();
  });

  it('lists countries with a list or ratings under Listelerim', async () => {
    const now = new Date().toISOString();
    await stores.lists.upsert({
      id: 'l',
      countryCode: 'PT',
      kind: 'buy',
      items: [{ id: 'i', name: 'Pastel de nata', done: false }],
      createdAt: now,
      updatedAt: now,
    });
    await open('/explore');
    expect(await screen.findByText(m.explore.mine)).toBeOnTheScreen();
    expect(
      screen.getByText(
        [format(m.explore.lists, { count: 1 }), format(m.explore.items, { count: 1 })].join(' · '),
      ),
    ).toBeOnTheScreen();
  });
});

describe('Country page on the phone', () => {
  it('shows the status buttons, Kısaca and asks to mark before rating', async () => {
    await open('/country/FR');
    expect(await screen.findByText(m.facts.title)).toBeOnTheScreen();
    expect(screen.getByText(m.ratings.locked)).toBeOnTheScreen();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.status.visited })));
    expect(
      await screen.findByRole('button', {
        name: `${m.ratings.categories.shopping}: ${format(m.ratings.score, { score: 4 })}`,
      }),
    ).toBeOnTheScreen();
  });

  it('saves a rating with a tap', async () => {
    await stores.marks.upsert({
      countryCode: 'IT',
      status: 'visited',
      createdAt: '2026-01-01T00:00:00Z',
    });
    await open('/country/IT');
    await act(async () =>
      fireEvent.press(
        await screen.findByLabelText(
          `${m.ratings.categories.food}: ${format(m.ratings.score, { score: 5 })}`,
        ),
      ),
    );
    expect((await stores.ratings.list())[0]?.scores.food).toBe(5);
  });

  it('adds to a list on the country page, from Postcards suggestions too', async () => {
    await open('/country/PT');
    // The lists are open on the page; the kind boxes open with a tap.
    await act(async () =>
      fireEvent.press(
        await screen.findByRole('button', { name: new RegExp(`^${m.lists.sections.buy}`) }),
      ),
    );
    await act(async () =>
      fireEvent.press(screen.getByLabelText(format(m.curated.addItem, { item: 'Porto şarabı' }))),
    );
    const saved = (await stores.lists.list()).find(
      (l) => l.countryCode === 'PT' && l.kind === 'buy',
    );
    expect(saved?.items.map((i) => i.name)).toContain('Porto şarabı');
    // Added once: the suggestion leaves the chips and the item shows in the box.
    expect(screen.queryByLabelText(format(m.curated.addItem, { item: 'Porto şarabı' }))).toBeNull();
    expect(screen.getByRole('checkbox', { name: 'Porto şarabı' })).toBeOnTheScreen();
    // "Ekle" adds one of the user's own.
    await act(async () =>
      fireEvent.press(
        screen.getByRole('button', { name: format(m.lists.addTo, { country: 'Portekiz' }) }),
      ),
    );
    await act(async () =>
      fireEvent.changeText(screen.getByPlaceholderText(m.lists.placeholder.see), 'Pastel de nata'),
    );
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.curated.add })));
    expect(await screen.findByRole('checkbox', { name: 'Pastel de nata' })).toBeOnTheScreen();
  });

  it('shows the Schengen numbers and the visa cascade for a Turkish reader', async () => {
    await open('/country/DE');
    expect(await screen.findByText(m.facts.cascadeShort)).toBeOnTheScreen();
    expect(screen.getByText(/çok girişli/)).toBeOnTheScreen();
  });
});
