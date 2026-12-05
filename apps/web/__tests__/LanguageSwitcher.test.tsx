import { render, screen } from '@testing-library/react';
import { getMessages } from '@postcards/i18n';
import { I18nProvider } from '../components/I18nProvider';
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

describe('LanguageSwitcher compact', () => {
  it('shows codes but keeps the full name for screen readers', () => {
    render(
      <I18nProvider locale="tr" messages={getMessages('tr')}>
        <LanguageSwitcher compact />
      </I18nProvider>,
    );
    const english = screen.getByRole('link', { name: 'English (EN)' });
    expect(english).toHaveTextContent('EN');
    expect(english).toHaveAttribute('href', '/en/passport');
  });
});
