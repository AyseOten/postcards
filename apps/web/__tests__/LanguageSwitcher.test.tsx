import { render, screen } from '@testing-library/react';
import { getMessages } from '@postcards/i18n';
import { I18nProvider } from '../components/I18nProvider';
import { LanguageButton } from '../components/LanguageButton';
import { LanguageSwitcher } from '../components/LanguageSwitcher';

jest.mock('next/navigation', () => ({ usePathname: () => '/en/passport' }));

describe('LanguageSwitcher (SPEC.md §5.14)', () => {
  it('links to the same page in each language, named in its own language', () => {
    render(
      <I18nProvider locale="en" messages={getMessages('en')}>
        <LanguageSwitcher />
      </I18nProvider>,
    );

    const nav = screen.getByRole('navigation', { name: 'Language' });
    const turkish = screen.getByRole('link', { name: 'Türkçe' });
    const english = screen.getByRole('link', { name: 'English' });

    expect(nav).toContainElement(turkish);
    expect(turkish).toHaveAttribute('href', '/tr/passport');
    expect(turkish).toHaveAttribute('lang', 'tr');
    expect(turkish).not.toHaveAttribute('aria-current');
    expect(english).toHaveAttribute('href', '/en/passport');
    expect(english).toHaveAttribute('aria-current', 'true');
  });
});

describe('LanguageButton', () => {
  it('shows the current language and links to the next one', () => {
    render(
      <I18nProvider locale="en" messages={getMessages('en')}>
        <LanguageButton />
      </I18nProvider>,
    );
    const link = screen.getByRole('link', { name: 'EN · Change language: Türkçe' });
    expect(link).toHaveTextContent('EN');
    expect(link).toHaveAttribute('href', '/tr/passport');
    expect(link).toHaveAttribute('hreflang', 'tr');
  });
});
