import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { getMessages } from '@postcards/i18n';
import { I18nProvider } from '../i18n';
import { DateField } from './DateField';

const m = getMessages('tr');

function Field() {
  const [value, setValue] = useState<string>();
  return <DateField label="Son gün" value={value} onChange={setValue} />;
}

describe('DateField (our own calendar, 2026-12-11)', () => {
  it('keeps the month it was moved to, picks one day with a tap and closes', async () => {
    await render(
      <I18nProvider locale="tr">
        <Field />
      </I18nProvider>,
    );
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: `Son gün: ${m.trips.datesNone}` })),
    );
    // Four months on: the calendar stays there (the phone's picker jumped back to today).
    for (let i = 0; i < 4; i += 1) {
      await act(async () => fireEvent.press(screen.getByRole('button', { name: '›' })));
    }
    const month = new Date();
    month.setMonth(month.getMonth() + 4, 1);
    const title = new Intl.DateTimeFormat('tr', { month: 'long', year: 'numeric' }).format(month);
    expect(screen.getByText(title)).toBeOnTheScreen();
    const days = screen.getAllByRole('button', { name: /^\d{1,2} \S+ \d{4}$/ });
    await act(async () => fireEvent.press(days.at(4) as never));
    expect(screen.queryAllByRole('button', { name: /^\d{1,2} \S+ \d{4}$/ })).toHaveLength(0);
    expect(screen.getByRole('button', { name: /^Son gün: 5 / })).toBeOnTheScreen();
  });
});
