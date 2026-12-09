import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { getMessages, type Locale } from '@postcards/i18n';
import { I18nProvider } from '../components/I18nProvider';
import { forgetLocation, useTurkishVisaNotes } from '../components/useMoney';

/** `/api/home-currency` answering for the given country. */
function answer(country?: string) {
  forgetLocation();
  global.fetch = jest.fn(async () => ({
    ok: true,
    json: async () => (country ? { country } : {}),
  })) as unknown as typeof fetch;
}

const hook = (locale: Locale) =>
  renderHook(() => useTurkishVisaNotes(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <I18nProvider locale={locale} messages={getMessages(locale)}>
        {children}
      </I18nProvider>
    ),
  });

afterEach(() => {
  forgetLocation();
  delete (global as { fetch?: unknown }).fetch;
});

describe('visa notes only for visitors in Türkiye (2026-12-09)', () => {
  it('shows them in Türkiye, whatever the language', async () => {
    answer('TR');
    const { result } = hook('en');
    await waitFor(() => expect(result.current).toBe(true));
  });

  it('hides them elsewhere, even in Turkish', async () => {
    answer('DE');
    const { result } = hook('tr');
    await waitFor(() => expect(result.current).toBe(false));
  });

  it('falls back to the language when the country is unknown', async () => {
    answer(undefined);
    const tr = hook('tr');
    const en = hook('en');
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect(tr.result.current).toBe(true);
    expect(en.result.current).toBe(false);
  });
});
