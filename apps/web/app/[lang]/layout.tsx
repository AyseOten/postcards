import { InputModality } from '../../components/InputModality';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { BRAND } from '@postcards/core';
import { themeBootstrapScript } from '@postcards/data';
import { LOCALES, getDirection, getMessages, isLocale } from '@postcards/i18n';
import { THEME_ATTRIBUTE, themes, toCssVariables } from '@postcards/tokens';
import { I18nProvider } from '../../components/I18nProvider';
import { AppShell } from '../../components/shell/AppShell';
import { ThemeKeeper } from '../../components/ThemeKeeper';
import { VercelAnalytics } from '../../components/VercelAnalytics';
import { brandFont } from '../fonts';
import '../globals.css';

const tokenStyles = toCssVariables();
const themeScript = themeBootstrapScript(THEME_ATTRIBUTE);

/** One static build per language (ADR 0016); other values are 404. */
export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const messages = getMessages(isLocale(lang) ? lang : undefined);
  return {
    title: BRAND.name,
    description: messages.app.tagline,
    alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `/${l}`])) },
  };
}

export const viewport: Viewport = {
  // Lets the bottom tab bar use env(safe-area-inset-bottom) on phones with a home indicator.
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: themes.light.colors.background },
    { media: '(prefers-color-scheme: dark)', color: themes.dark.colors.background },
  ],
};

export default async function RootLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    // The theme script may set data-theme before React hydrates, hence suppressHydrationWarning.
    <html
      lang={lang}
      dir={getDirection(lang)}
      className={brandFont.variable}
      suppressHydrationWarning
    >
      <head>
        {/* Applies a stored light/dark choice before first paint (from @postcards/data). */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Static design tokens from @postcards/tokens, no user input. */}
        <style dangerouslySetInnerHTML={{ __html: tokenStyles }} />
      </head>
      <body>
        <I18nProvider locale={lang} messages={getMessages(lang)}>
          <AppShell locale={lang}>{children}</AppShell>
        </I18nProvider>
        <ThemeKeeper locale={lang} />
        <InputModality />
        <VercelAnalytics />
      </body>
    </html>
  );
}
