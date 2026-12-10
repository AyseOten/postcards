import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ActionSheetIOS, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MenuHost, showMenu } from './ActionMenu';

const items = (onPress: jest.Mock) => [
  { text: 'Vazgeç', style: 'cancel' as const },
  { text: 'Düzenle', onPress: () => onPress('edit') },
  { text: 'Yukarı', onPress: () => onPress('up') },
  { text: 'Aşağı', onPress: () => onPress('down') },
  { text: 'Kaldır', style: 'destructive' as const, onPress: () => onPress('remove') },
];

describe('showMenu (2026-12-10: Android dropped every button after the third)', () => {
  const os = Platform.OS;
  afterEach(() => {
    Platform.OS = os;
  });

  it('opens the system action sheet on iOS, cancel last and the destructive item marked', () => {
    Platform.OS = 'ios';
    const sheet = jest
      .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
      .mockImplementation(() => undefined);
    const chosen = jest.fn();
    showMenu('Roma', undefined, items(chosen));
    const [options, done] = sheet.mock.calls[0] as [
      { options: string[]; cancelButtonIndex: number; destructiveButtonIndex: number[] },
      (i: number) => void,
    ];
    expect(options.options).toEqual(['Düzenle', 'Yukarı', 'Aşağı', 'Kaldır', 'Vazgeç']);
    expect(options.cancelButtonIndex).toBe(4);
    expect(options.destructiveButtonIndex).toEqual([3]);
    done(2);
    expect(chosen).toHaveBeenCalledWith('down');
    sheet.mockRestore();
  });

  it('shows every item in our own sheet on Android, and closes after a choice', async () => {
    Platform.OS = 'android';
    await render(
      // A phone's size, so the provider draws at once.
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 0, left: 0, right: 0, bottom: 0 },
        }}
      >
        <MenuHost />
      </SafeAreaProvider>,
    );
    const chosen = jest.fn();
    await act(async () => showMenu('Roma', 'Durak', items(chosen)));
    expect(screen.getByRole('header', { name: 'Roma' })).toBeOnTheScreen();
    expect(screen.getByText('Durak')).toBeOnTheScreen();
    for (const text of ['Düzenle', 'Yukarı', 'Aşağı', 'Kaldır', 'Vazgeç'])
      expect(screen.getByRole('button', { name: text })).toBeOnTheScreen();

    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Kaldır' })));
    expect(chosen).toHaveBeenCalledWith('remove');
    expect(screen.queryByRole('header', { name: 'Roma' })).toBeNull();
  });
});
