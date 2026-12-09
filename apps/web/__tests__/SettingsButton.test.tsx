import { render, screen } from '@testing-library/react';
import { getMessages } from '@postcards/i18n';
import { I18nProvider } from '../components/I18nProvider';
import { SettingsButton } from '../components/SettingsButton';

jest.mock('next/navigation', () => ({ usePathname: () => '/tr/trips' }));

describe('SettingsButton (2026-12-09)', () => {
  it.each(['tr', 'en'] as const)('opens the Ayarlar page (%s)', (locale) => {
    const messages = getMessages(locale);
    render(
      <I18nProvider locale={locale} messages={messages}>
        <SettingsButton />
      </I18nProvider>,
    );
    expect(screen.getByRole('link', { name: messages.settings.title })).toHaveAttribute(
      'href',
      `/${locale}/settings`,
    );
  });
});
