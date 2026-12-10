import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Button } from './Button';

describe('Button (2026-12-10: a save shows it is working, and a second tap does nothing)', () => {
  it('is busy and disabled while its save runs, and free again after', async () => {
    let finish: () => void = () => undefined;
    const save = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    await render(<Button label="Kaydet" kind="primary" onPress={save} />);
    const button = screen.getByRole('button', { name: 'Kaydet' });

    await act(async () => fireEvent.press(button));
    await act(async () => fireEvent.press(button));
    expect(save).toHaveBeenCalledTimes(1);
    expect(button.props.accessibilityState).toEqual({ disabled: true, busy: true });

    await act(async () => finish());
    expect(button.props.accessibilityState).toEqual({ disabled: false, busy: false });
    await act(async () => fireEvent.press(button));
    expect(save).toHaveBeenCalledTimes(2);
  });

  it('stays an ordinary button for work that is not a save', async () => {
    const open = jest.fn();
    await render(<Button label="Aç" onPress={open} />);
    await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Aç' })));
    expect(open).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Aç' }).props.accessibilityState).toEqual({
      disabled: false,
      busy: false,
    });
  });
});
