import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Slot } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import type { CountryMark } from '@postcards/core';
import { format, getMessages } from '@postcards/i18n';
import PassportTab from '../app/(tabs)/passport';
import StampDetailScreen from '../app/passport/[code]';
import { I18nProvider } from '../src/i18n';
import { stores } from '../src/repositories';

const mockItems = new Map<string, string>();
jest.mock('expo-sqlite/kv-store', () => ({
  Storage: {
    getItemSync: (key: string) => mockItems.get(key) ?? null,
    setItemSync: (key: string, value: string) => void mockItems.set(key, value),
  },
}));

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

const marks: CountryMark[] = [
  { countryCode: 'TR', status: 'lived', createdAt: '2026-01-01T00:00:00Z' },
  { countryCode: 'IT', status: 'visited', firstVisitYear: 2024, createdAt: '2026-02-01T00:00:00Z' },
  { countryCode: 'JP', status: 'visited', firstVisitYear: 2025, createdAt: '2026-03-01T00:00:00Z' },
  { countryCode: 'PE', status: 'wishlist', createdAt: '2026-04-01T00:00:00Z' },
];

beforeEach(async () => {
  mockItems.clear();
  for (const mark of marks) await stores.marks.upsert(mark);
});

async function open(url: string) {
  await renderRouter(
    { _layout: Layout, passport: PassportTab, 'passport/[code]': StampDetailScreen },
    { initialUrl: url },
  );
}

describe('Pasaport on the phone (logic 1:1 with the web)', () => {
  it('shows the numbers, the earned stamps and the locked ones', async () => {
    await open('/passport');
    expect(await screen.findByText(format(m.passport.stampsCount, { count: 3 }))).toBeOnTheScreen();
    expect(screen.getByLabelText('İtalya, Gittim, 2024')).toBeOnTheScreen();
    expect(screen.getByLabelText(new RegExp(`^${m.stats.countries} 3`))).toBeOnTheScreen();
    await act(async () =>
      fireEvent.press(screen.getByRole('tab', { name: `${m.passport.locked} 1` })),
    );
    expect(screen.getByLabelText(`Peru, ${m.stampDetail.locked}`)).toBeOnTheScreen();
  });

  it('filters the stamps by continent', async () => {
    await open('/passport');
    await screen.findByLabelText('İtalya, Gittim, 2024');
    await act(async () => fireEvent.press(screen.getByRole('button', { name: /^Asya 2/ })));
    expect(screen.queryByLabelText('İtalya, Gittim, 2024')).toBeNull();
    expect(screen.getByLabelText('Japonya, Gittim, 2025')).toBeOnTheScreen();
  });

  it('opens a stamp with its year and moves to the next one', async () => {
    await open('/passport/IT');
    expect(await screen.findByText('İtalya')).toBeOnTheScreen();
    expect(screen.getByLabelText(`${m.stampDetail.firstYear}: 2024`)).toBeOnTheScreen();
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: m.stampDetail.next })),
    );
    expect(await screen.findByText('Türkiye')).toBeOnTheScreen();
  });

  it('explains how a locked stamp opens', async () => {
    await open('/passport/PE');
    expect(await screen.findByText(m.stampDetail.lockedNote)).toBeOnTheScreen();
  });
});
