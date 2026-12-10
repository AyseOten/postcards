import { act, fireEvent, render, screen } from '@testing-library/react';
import { BusyForm } from '../components/BusyForm';

describe('BusyForm (2026-12-10: a save shows it is working, and a second tap does nothing)', () => {
  it('turns its fields and buttons off while the save runs, and saves only once', async () => {
    let finish: () => void = () => undefined;
    const save = jest.fn((event: { preventDefault: () => void }) => {
      event.preventDefault();
      return new Promise<void>((resolve) => (finish = resolve));
    });
    render(
      <BusyForm onSubmit={save} aria-label="Uçuş">
        <input aria-label="Uçuş no" />
        <button type="submit">Kaydet</button>
      </BusyForm>,
    );
    const button = screen.getByRole('button', { name: 'Kaydet' });

    await act(async () => fireEvent.click(button));
    await act(async () => fireEvent.submit(screen.getByRole('form', { name: 'Uçuş' })));
    expect(save).toHaveBeenCalledTimes(1);
    expect(button).toBeDisabled();
    expect(screen.getByLabelText('Uçuş no')).toBeDisabled();
    expect(screen.getByRole('form', { name: 'Uçuş' })).toHaveAttribute('aria-busy', 'true');

    await act(async () => finish());
    expect(button).toBeEnabled();
    expect(screen.getByRole('form', { name: 'Uçuş' })).not.toHaveAttribute('aria-busy');
  });
});
