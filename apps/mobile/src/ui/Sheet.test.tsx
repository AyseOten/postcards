import { Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { getMessages } from '@postcards/i18n';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { I18nProvider } from '../i18n';
import { Sheet, SheetActions } from './Sheet';

const m = getMessages('tr');

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

async function show(dirty: boolean, onClose = jest.fn(), onCancel = jest.fn()) {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <I18nProvider locale="tr">
        <Sheet
          visible
          title="Harcama ekle"
          onClose={onClose}
          dirty={dirty}
          actions={
            <SheetActions
              cancelLabel="Vazgeç"
              onCancel={onCancel}
              saveLabel="Kaydet"
              onSave={jest.fn()}
            />
          }
        >
          <Text>Alanlar</Text>
        </Sheet>
      </I18nProvider>
    </SafeAreaProvider>,
  );
  return { onClose, onCancel };
}

describe('the add sheet (2026-12-11 review)', () => {
  it('closes from ✕ and from a tap outside when nothing is typed', async () => {
    const { onClose } = await show(false);
    expect(screen.getByRole('header', { name: 'Harcama ekle' })).toBeOnTheScreen();
    const [outside, cross] = // The scrim is hidden from screen readers behind the modal sheet; found anyway, first.
      screen.getAllByLabelText(m.map.close, { includeHiddenElements: true });
    await act(async () => fireEvent.press(outside as never));
    await act(async () => fireEvent.press(cross as never));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('keeps what was typed: a tap outside does nothing, ✕ and Vazgeç still close', async () => {
    const { onClose, onCancel } = await show(true);
    const [outside, cross] = // The scrim is hidden from screen readers behind the modal sheet; found anyway, first.
      screen.getAllByLabelText(m.map.close, { includeHiddenElements: true });
    await act(async () => fireEvent.press(outside as never));
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => fireEvent.press(cross as never));
    expect(onClose).toHaveBeenCalledTimes(1);
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Vazgeç' })));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
