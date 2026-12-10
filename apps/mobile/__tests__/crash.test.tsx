import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { getMessages } from '@postcards/i18n';
import { CrashScreen } from '../src/CrashScreen';
import { deviceLocale } from '../src/i18n';

// The screen reads the phone's language itself.
const t = getMessages(deviceLocale()).crash;

describe('a screen that fails to draw (2026-12-10)', () => {
  it('shows "Bir şey ters gitti" and draws the screen again on "Yeniden dene"', async () => {
    let fail = true;
    const Broken = () => {
      if (fail) throw new Error('boom');
      return <Text>Ekran açıldı</Text>;
    };
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await renderRouter(
      { index: { default: Broken, ErrorBoundary: CrashScreen } },
      { initialUrl: '/' },
    );
    expect(await screen.findByText(t.title)).toBeOnTheScreen();
    fail = false;
    await act(async () => fireEvent.press(screen.getByRole('button', { name: t.retry })));
    expect(await screen.findByText('Ekran açıldı')).toBeOnTheScreen();
    quiet.mockRestore();
  });
});
