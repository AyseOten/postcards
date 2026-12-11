import { Share } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Clipboard from 'expo-clipboard';
import { getMessages } from '@postcards/i18n';
import FriendsTab from '../app/(tabs)/friends';
import { I18nProvider } from '../src/i18n';
import { stores } from '../src/repositories';

const mockItems = new Map<string, string>();
jest.mock('expo-sqlite/kv-store', () => ({
  Storage: {
    getItemSync: (key: string) => mockItems.get(key) ?? null,
    setItemSync: (key: string, value: string) => void mockItems.set(key, value),
  },
}));
jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn(async () => true) }));
jest.mock('expo-router', () => ({ Link: ({ children }: { children: unknown }) => children }));

const m = getMessages('tr');

async function show() {
  await render(
    <GestureHandlerRootView>
      <I18nProvider locale="tr">
        <FriendsTab />
      </I18nProvider>
    </GestureHandlerRootView>,
  );
}

beforeEach(() => mockItems.clear());

describe('Arkadaşlar on the phone (logic 1:1 with the web)', () => {
  it('asks for marks first', async () => {
    await show();
    expect(await screen.findByText(m.compare.needMarks)).toBeOnTheScreen();
  });

  it('builds the compare link on the phone from codes only, and copies and shares it', async () => {
    await stores.marks.upsert({
      countryCode: 'JP',
      status: 'visited',
      firstVisitYear: 2024,
      note: 'gizli not',
      createdAt: '2026-01-01T00:00:00Z',
    });
    await stores.marks.upsert({
      countryCode: 'PE',
      status: 'wishlist',
      createdAt: '2026-02-01T00:00:00Z',
    });
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    await show();
    fireEvent.changeText(await screen.findByLabelText(m.compare.nickname), 'Ayşe');
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.compare.create })));
    const link = screen.getByText(/\/friends\/compare\?/).props.children as string;
    expect(link).toContain('JP');
    expect(link).toContain('PE');
    expect(link).not.toContain('2024');
    expect(link).not.toContain('gizli');

    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.compare.copy })));
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(link);
    expect(await screen.findByRole('button', { name: m.compare.copied })).toBeOnTheScreen();
    await act(async () => fireEvent.press(screen.getByRole('button', { name: m.compare.share })));
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: link }));
  });
});
