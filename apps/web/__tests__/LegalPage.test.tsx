import { render, screen } from '@testing-library/react';
import { BRAND } from '@postcards/core';
import { getMessages, LOCALES } from '@postcards/i18n';
import { LegalPage } from '../components/LegalPage';
import { tabFromPath } from '../lib/tabs';

describe('privacy policy and terms (App Store 5.1.1, 2026-12-09)', () => {
  it.each(LOCALES)('shows every section with the app name and where to write (%s)', (locale) => {
    const messages = getMessages(locale);
    for (const kind of ['privacy', 'terms'] as const) {
      const { unmount } = render(<LegalPage messages={messages} locale={locale} kind={kind} />);
      const sections = kind === 'privacy' ? messages.legal.privacy : messages.legal.terms;
      for (const section of sections) {
        expect(screen.getByRole('heading', { level: 2, name: section.title })).toBeInTheDocument();
      }
      expect(document.body.textContent).not.toContain('{name}');
      expect(document.body.textContent).toContain(BRAND.name);
      expect(screen.getByRole('link', { name: BRAND.contactEmail })).toHaveAttribute(
        'href',
        `mailto:${BRAND.contactEmail}`,
      );
      unmount();
    }
  });

  it('says that documents stay on the device and that trip dates never go into a share', () => {
    const text = getMessages('tr')
      .legal.privacy.flatMap((s) => s.body)
      .join(' ');
    expect(text).toMatch(/Belgeler|belgeler/);
    expect(text).toMatch(/yalnızca bu cihazda saklanır/);
    expect(text).toMatch(/Yaklaşan seyahat tarihlerin ve harcamaların hiçbir paylaşıma girmez/);
  });

  it('belongs to no tab', () => {
    expect(tabFromPath('/tr/privacy')).toBeUndefined();
    expect(tabFromPath('/en/terms')).toBeUndefined();
  });
});
