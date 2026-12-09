import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { getMessages } from '@postcards/i18n';
import { I18nProvider } from '../components/I18nProvider';
import { TimeField } from '../components/TimeField';

const m = getMessages('tr');

function Harness({ onChange }: { onChange: (v: string) => void }) {
  const [value, setValue] = useState('');
  return (
    <I18nProvider locale="tr" messages={m}>
      <label>
        Saat
        <TimeField
          value={value}
          onChange={(v) => {
            setValue(v);
            onChange(v);
          }}
        />
      </label>
    </I18nProvider>
  );
}

describe('TimeField (2026-12-09)', () => {
  it('adds the colon, and tidies the time when leaving the field', () => {
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);
    const field = screen.getByRole('textbox', { name: 'Saat' });
    expect(field).toHaveAttribute('placeholder', 'SS:DD');
    fireEvent.change(field, { target: { value: '153' } });
    expect(field).toHaveValue('15:3');
    fireEvent.change(field, { target: { value: '15:30' } });
    expect(onChange).toHaveBeenLastCalledWith('15:30');
    fireEvent.change(field, { target: { value: '9' } });
    fireEvent.blur(field);
    expect(field).toHaveValue('09:00');
    expect(onChange).toHaveBeenLastCalledWith('09:00');
  });

  it('marks a time that is not one, and keeps the last good value', () => {
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);
    const field = screen.getByRole('textbox', { name: 'Saat' });
    fireEvent.change(field, { target: { value: '25:00' } });
    fireEvent.blur(field);
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(onChange).not.toHaveBeenCalled();
  });
});
