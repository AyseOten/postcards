import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { BRAND } from '@postcards/core';
import { nativeRadii, nativeTextStyles } from '@postcards/tokens';
import { useI18n, useLanguageChoice } from './i18n';
import { preferences } from './repositories';
import { applyThemePreference, useTheme } from './theme';
import { Icon, type IconName } from './ui/Icon';

/**
 * The tabs' header, as in the owner's Stitch mobile designs (2026-12-11): the globe mark and the
 * app's name on the left; language, theme and Ayarlar as small white squares on the right.
 */
export function HeaderBrand() {
  const { colors } = useTheme();
  return (
    <View
      style={styles.brand}
      accessible
      accessibilityRole="header"
      accessibilityLabel={BRAND.name}
    >
      <View style={[styles.logo, { backgroundColor: colors.primary }]}>
        <Icon name="public" size={18} color={colors.onPrimary} />
      </View>
      <Text style={[styles.name, { color: colors.accentText }]}>{BRAND.name}</Text>
    </View>
  );
}

export function HeaderActions() {
  const { locale, messages } = useI18n();
  const { colors } = useTheme();
  const { choose } = useLanguageChoice();
  const dark = useColorScheme() === 'dark';
  const square = [styles.square, { backgroundColor: colors.surface, shadowColor: colors.primary }];
  const icon = (name: IconName) => <Icon name={name} size={17} color={colors.accentText} />;
  return (
    <View style={styles.actions}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={messages.language.label}
        onPress={() => void choose(locale === 'tr' ? 'en' : 'tr')}
        style={[...square, styles.wide]}
      >
        <Text style={[styles.lang, { color: colors.accentText }]}>{locale.toUpperCase()}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={messages.theme.label}
        onPress={() => {
          const next = dark ? 'light' : 'dark';
          applyThemePreference(next);
          void preferences.setTheme(next);
        }}
        style={square}
      >
        {icon(dark ? 'light-mode' : 'dark-mode')}
      </Pressable>
      <Link href="/settings" asChild>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={messages.settings.title}
          style={StyleSheet.flatten(square)}
        >
          {icon('settings')}
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, marginStart: 16 },
  logo: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  name: nativeTextStyles.titleMd,
  actions: { flexDirection: 'row', gap: 6, marginEnd: 16 },
  square: {
    width: 32,
    height: 32,
    borderRadius: nativeRadii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  wide: { width: undefined, paddingHorizontal: 10 },
  lang: nativeTextStyles.labelSm,
});
