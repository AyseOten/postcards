import { Appearance, Share } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { getMessages } from '@postcards/i18n';
import Settings from '../app/settings';
import { AppLanguage } from '../src/i18n';
import { preferences, stores } from '../src/repositories';

const mockItems = new Map<string, string>();
jest.mock('expo-sqlite/kv-store', () => ({
  Storage: {
    getItemSync: (key: string) => mockItems.get(key) ?? null,
    setItemSync: (key: string, value: string) => void mockItems.set(key, value),
  },
}));
const fs = jest.requireMock('expo-file-system') as { __files: Map<string, string> };

const tr = getMessages('tr');
const en = getMessages('en');

async function show() {
  await render(
    <GestureHandlerRootView>
      <AppLanguage>
        <Settings />
      </AppLanguage>
    </GestureHandlerRootView>,
  );
}

describe('Ayarlar on the phone (Phase 6 spec §4)', () => {
  it('switches the whole app to English and remembers it', async () => {
    await show();
    await act(async () => fireEvent.press(await screen.findByRole('button', { name: 'English' })));
    expect(await screen.findByText(en.settings.connectTitle)).toBeOnTheScreen();
    expect(await preferences.getLanguage()).toBe('en');
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Türkçe' })));
    expect(await screen.findByText(tr.settings.connectTitle)).toBeOnTheScreen();
  });

  it('saves the home currency, and the theme for the whole app', async () => {
    const scheme = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => undefined);
    await show();
    await act(async () => fireEvent.press(await screen.findByRole('button', { name: 'EUR' })));
    expect(await preferences.getHomeCurrency()).toBe('EUR');
    await act(async () => fireEvent.press(screen.getByRole('button', { name: tr.theme.dark })));
    expect(await preferences.getTheme()).toBe('dark');
    expect(scheme).toHaveBeenLastCalledWith('dark');
    await act(async () => fireEvent.press(screen.getByRole('button', { name: tr.theme.system })));
    expect(scheme).toHaveBeenLastCalledWith('unspecified');
  });

  it('downloads everything on the device as one JSON file through the share sheet', async () => {
    await stores.marks.upsert({
      countryCode: 'PT',
      status: 'visited',
      createdAt: '2026-01-01T00:00:00Z',
    });
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await show();
    await act(async () =>
      fireEvent.press(await screen.findByRole('button', { name: tr.account.exportData })),
    );
    const url = (share.mock.calls.at(-1)?.[0] as { url: string }).url;
    const archive = JSON.parse(fs.__files.get(url) ?? '{}') as {
      source: string;
      data: { marks: { countryCode: string }[] };
    };
    expect(archive.source).toBe('device');
    expect(archive.data.marks.map((m) => m.countryCode)).toEqual(['PT']);
  });
});
