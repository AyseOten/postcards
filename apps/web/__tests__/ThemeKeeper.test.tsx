import { act, render } from '@testing-library/react';
import type { PreferencesRepository } from '@postcards/data';
import { THEME_ATTRIBUTE } from '@postcards/tokens';
import { ThemeKeeper } from '../components/ThemeKeeper';

const repo = (theme: 'light' | 'dark' | 'system'): PreferencesRepository =>
  ({ getTheme: async () => theme }) as unknown as PreferencesRepository;

describe('ThemeKeeper (bug: dark mode lost on a language switch)', () => {
  afterEach(() => document.documentElement.removeAttribute(THEME_ATTRIBUTE));

  it('puts the stored theme back on <html> when the language changes', async () => {
    const repository = repo('dark');
    const { rerender } = render(<ThemeKeeper locale="tr" repository={repository} />);
    await act(async () => {});
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('dark');

    // A new root layout render drops the attribute; the next language puts it back.
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
    rerender(<ThemeKeeper locale="en" repository={repository} />);
    await act(async () => {});
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('dark');
  });

  it('leaves the system theme to CSS', async () => {
    render(<ThemeKeeper locale="tr" repository={repo('system')} />);
    await act(async () => {});
    expect(document.documentElement.hasAttribute(THEME_ATTRIBUTE)).toBe(false);
  });
});
