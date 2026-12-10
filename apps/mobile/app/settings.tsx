import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { defaultHomeCurrency } from '@postcards/app';
import type { ThemePreference } from '@postcards/core';
import { exportLocal } from '@postcards/data';
import { LOCALES, LOCALE_NAMES, type Locale } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { Screen } from '../src/Screen';
import { useI18n, useLanguageChoice } from '../src/i18n';
import { preferences, stores } from '../src/repositories';
import { applyThemePreference, useTheme } from '../src/theme';
import { showMenu } from '../src/ui/ActionMenu';
import { Button } from '../src/ui/Button';

/** The four the design shows; the rest are in "Diğer" (the web's list, Phase 3 spec §5.6). */
const MAIN_CURRENCIES = ['TRY', 'EUR', 'USD', 'GBP'];
const MORE_CURRENCIES = [
  'CHF',
  'JPY',
  'AUD',
  'CAD',
  'CNY',
  'DKK',
  'NOK',
  'SEK',
  'PLN',
  'CZK',
  'HUF',
  'RON',
  'BGN',
  'ISK',
  'KRW',
  'INR',
  'IDR',
  'MYR',
  'SGD',
  'THB',
  'PHP',
  'HKD',
  'NZD',
  'MXN',
  'BRL',
  'ZAR',
  'ILS',
];
const THEMES: readonly ThemePreference[] = ['light', 'dark', 'system'];

/**
 * Ayarlar on the phone (the owner's Stitch "ayarlar_mobil"; Phase 6 spec §4): the account
 * (on this device only until sign-in comes), language, home currency, theme and "Verilerimi
 * indir" (everything on this device as one JSON file, shared through the system sheet).
 */
export default function Settings() {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const { choose } = useLanguageChoice();
  const [currency, setCurrency] = useState<string>();
  const [theme, setTheme] = useState<ThemePreference>('system');
  const [problem, setProblem] = useState<string>();

  useEffect(() => {
    let active = true;
    void preferences.getHomeCurrency().then((code) => active && setCurrency(code));
    void preferences.getTheme().then((t) => active && setTheme(t));
    return () => {
      active = false;
    };
  }, []);
  const home = currency ?? defaultHomeCurrency(locale);

  async function pickCurrency(code: string) {
    setCurrency(code);
    await preferences.setHomeCurrency(code);
  }
  async function pickTheme(next: ThemePreference) {
    setTheme(next);
    applyThemePreference(next);
    await preferences.setTheme(next);
  }
  async function exportData() {
    setProblem(undefined);
    try {
      const archive = await exportLocal({ ...stores, memories: stores.postcards });
      const file = new File(Paths.cache, `postcards-${archive.exportedAt.slice(0, 10)}.json`);
      if (file.exists) file.delete();
      file.create();
      file.write(JSON.stringify(archive, null, 2));
      await Share.share({ url: file.uri, title: messages.account.exportData });
    } catch {
      setProblem(messages.account.exportFailed);
    }
  }

  const chip = (on: boolean) =>
    StyleSheet.flatten([styles.chip, { backgroundColor: on ? colors.primary : colors.background }]);
  const chipText = (on: boolean) => [styles.label, { color: on ? colors.onPrimary : colors.text }];
  const row = (title: string, hint: string, body: ReactNode) => (
    <View style={styles.row}>
      <Text style={[styles.label, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.small, { color: colors.textMuted }]}>{hint}</Text>
      <View style={styles.chips}>{body}</View>
    </View>
  );

  return (
    <Screen>
      <Text style={[styles.body, { color: colors.textMuted }]}>{messages.settings.subtitle}</Text>

      {/* Account: sign-in with Google and Apple comes with sync (Phase 6 step 6b). */}
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text style={[styles.heading, { color: colors.accentText }]} accessibilityRole="header">
          {messages.settings.connectTitle}
        </Text>
        <Text style={[styles.body, { color: colors.textMuted }]}>
          {messages.settings.connectText}
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text style={[styles.heading, { color: colors.accentText }]} accessibilityRole="header">
          {messages.settings.prefsLabel}
        </Text>
        {row(
          messages.language.label,
          messages.settings.languageHint,
          LOCALES.map((code: Locale) => (
            <Pressable
              key={code}
              accessibilityRole="button"
              accessibilityState={{ selected: locale === code }}
              onPress={() => void choose(code)}
              style={chip(locale === code)}
            >
              <Text style={chipText(locale === code)}>{LOCALE_NAMES[code]}</Text>
            </Pressable>
          )),
        )}
        {row(
          messages.settings.homeCurrency,
          messages.settings.homeCurrencyHint,
          <>
            {[...MAIN_CURRENCIES, ...(MAIN_CURRENCIES.includes(home) ? [] : [home])].map((code) => (
              <Pressable
                key={code}
                accessibilityRole="button"
                accessibilityState={{ selected: home === code }}
                onPress={() => void pickCurrency(code)}
                style={chip(home === code)}
              >
                <Text style={chipText(home === code)}>{code}</Text>
              </Pressable>
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                showMenu(messages.settings.homeCurrency, undefined, [
                  ...MORE_CURRENCIES.map((code) => ({
                    text: code,
                    onPress: () => void pickCurrency(code),
                  })),
                  { text: messages.trips.cancel, style: 'cancel' as const },
                ])
              }
              style={chip(false)}
            >
              <Text style={chipText(false)}>…</Text>
            </Pressable>
          </>,
        )}
        {row(
          messages.theme.label,
          messages.settings.themeHint,
          THEMES.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: theme === option }}
              onPress={() => void pickTheme(option)}
              style={chip(theme === option)}
            >
              <Text style={chipText(theme === option)}>{messages.theme[option]}</Text>
            </Pressable>
          )),
        )}
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text style={[styles.heading, { color: colors.accentText }]} accessibilityRole="header">
          {messages.settings.dataLabel}
        </Text>
        <Text style={[styles.small, { color: colors.textMuted }]}>
          {messages.settings.exportHint}
        </Text>
        <Button
          label={messages.account.exportData}
          kind="secondary"
          // The button shows it is working while the promise runs (useBusy inside).
          onPress={exportData}
        />
        {problem ? (
          <Text style={[styles.small, { color: colors.dangerText }]} accessibilityRole="alert">
            {problem}
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}

/** A screen that fails to draw shows "Bir şey ters gitti" with "Yeniden dene", not a crash. */
export { CrashScreen as ErrorBoundary } from '../src/CrashScreen';

const styles = StyleSheet.create({
  card: { borderRadius: nativeRadii.xl, padding: nativeSpacing.md, gap: nativeSpacing.sm },
  heading: nativeTextStyles.titleMd,
  row: { gap: 2, paddingVertical: nativeSpacing.xs },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: nativeSpacing.xs,
    marginTop: nativeSpacing.xs,
  },
  chip: {
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    minWidth: nativeMinTapSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
  },
  body: nativeTextStyles.bodyMd,
  label: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
});
