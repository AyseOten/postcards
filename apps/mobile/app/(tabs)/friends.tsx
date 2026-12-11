import { useState } from 'react';
import { Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Link } from 'expo-router';
import { useMarks } from '@postcards/app';
import {
  cleanNickname,
  compareQuery,
  countCountries,
  getTravelStats,
  NICKNAME_MAX_LENGTH,
  siteUrl,
  toCompareProfile,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { Screen } from '../../src/Screen';
import { useI18n } from '../../src/i18n';
import { stores } from '../../src/repositories';
import { useTheme } from '../../src/theme';
import { Button } from '../../src/ui/Button';

/** Where compare links point, as on the web (apps/web/lib/compare-link.ts). */
const COMPARE_PATH = '/friends/compare';

/**
 * The Arkadaşlar tab (the owner's Stitch "arkadaşlar link oluştur"; logic 1:1 with the web's
 * CompareCreate): "Senin haritan" (what the friend will see), the nickname, the privacy note,
 * then the link with Kopyala and Paylaş, and "Nasıl çalışır?". The link is built on the phone
 * from country codes only; nothing is sent anywhere until the user shares it. It opens on the
 * web for now (deep links into the app come later, Phase 6 spec §4).
 */
export default function FriendsTab() {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { marks, loaded } = useMarks(stores.marks);
  const [nickname, setNickname] = useState('');
  const [url, setUrl] = useState<string>();
  const [copied, setCopied] = useState(false);
  const stats = getTravelStats(marks);
  const t = messages.compare;
  const length = Array.from(nickname).length;

  function create() {
    setUrl(`${siteUrl(COMPARE_PATH)}?${compareQuery(toCompareProfile(nickname, marks))}`);
    setCopied(false);
  }
  async function copy() {
    if (!url) return;
    await Clipboard.setStringAsync(url);
    setCopied(true);
  }
  async function share() {
    if (!url) return;
    const count = countCountries(toCompareProfile('', marks).been);
    await Share.share({ message: `${format(t.shareText, { count })} ${url}`, url }).catch(
      () => undefined,
    );
  }

  const steps = [
    { ink: theme.stamp.blush, title: t.steps.create, text: t.steps.createText },
    { ink: theme.stamp.sage, title: t.steps.send, text: t.steps.sendText },
    { ink: theme.stamp.sky, title: t.steps.compare, text: t.steps.compareText },
  ];
  const number = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 0 });

  return (
    <Screen>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
          {t.title}
        </Text>
        <Text style={[styles.body, { color: colors.textMuted }]}>{t.intro}</Text>
      </View>

      {marks.length ? (
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.heading, { color: colors.accentText }]} accessibilityRole="header">
            {t.yourMap}
          </Text>
          <Text style={[styles.small, { color: colors.textMuted }]}>{t.yourMapHint}</Text>
          <View style={styles.tiles}>
            {(
              [
                [messages.stats.countries, number(stats.countriesVisited)],
                [
                  messages.stats.world,
                  format(messages.stats.worldValue, {
                    percent: number(Math.min(100, stats.worldPercent)),
                  }),
                ],
                [
                  messages.stats.continents,
                  format(messages.stats.continentsValue, {
                    count: stats.continentsVisited.length,
                    total: stats.continentTotal,
                  }),
                ],
              ] as const
            ).map(([label, value]) => (
              <View
                key={label}
                style={[styles.tile, { backgroundColor: colors.background }]}
                accessible
                accessibilityLabel={`${label} ${value}`}
              >
                <Text style={[styles.tileValue, { color: colors.accentText }]}>{value}</Text>
                <Text style={[styles.small, { color: colors.textMuted }]}>{label}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text style={[styles.heading, { color: colors.accentText }]} accessibilityRole="header">
          {t.steps.create}
        </Text>
        {!loaded ? null : marks.length ? (
          <>
            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: colors.text }]}>{t.nickname}</Text>
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {format(t.nicknameCount, { count: length, max: NICKNAME_MAX_LENGTH })}
              </Text>
            </View>
            <TextInput
              value={nickname}
              onChangeText={(value) => {
                // Count characters, not UTF-16 units, so "ğ" and emoji count as one.
                setNickname(Array.from(value).slice(0, NICKNAME_MAX_LENGTH).join(''));
                setUrl(undefined);
              }}
              onBlur={() => setNickname(cleanNickname(nickname))}
              accessibilityLabel={t.nickname}
              accessibilityHint={t.nicknameHint}
              autoComplete="nickname"
              style={[styles.input, { color: colors.text, backgroundColor: colors.background }]}
            />
            <Text style={[styles.small, { color: colors.textMuted }]}>{t.nicknameHint}</Text>
            <View style={[styles.privacy, { backgroundColor: colors.background }]}>
              <Text style={[styles.small, { color: colors.text }]}>🛡 {t.privacy}</Text>
            </View>
            {url ? (
              <View style={styles.result}>
                <Text style={[styles.small, { color: colors.textMuted }]}>{t.link}</Text>
                <Text
                  selectable
                  style={[
                    styles.link,
                    { color: colors.accentText, backgroundColor: colors.background },
                  ]}
                  numberOfLines={2}
                >
                  {url}
                </Text>
                <View style={styles.actions}>
                  <Button label={copied ? t.copied : t.copy} kind="secondary" onPress={copy} />
                  <Button label={t.share} onPress={share} />
                </View>
              </View>
            ) : (
              <Button label={t.create} onPress={create} />
            )}
          </>
        ) : (
          <View style={styles.result}>
            <Text style={[styles.body, { color: colors.textMuted }]}>{t.needMarks}</Text>
            <Link href="/" asChild>
              <Pressable accessibilityRole="link">
                <Text style={[styles.label, { color: colors.accentText }]}>{t.toMap} ›</Text>
              </Pressable>
            </Link>
          </View>
        )}
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Text style={[styles.heading, { color: colors.accentText }]} accessibilityRole="header">
          {t.steps.title}
        </Text>
        {steps.map((step, index) => (
          <View key={step.title} style={styles.step}>
            <View style={[styles.stepNumber, { backgroundColor: step.ink.paper }]}>
              <Text style={[styles.label, { color: step.ink.ink }]}>{index + 1}</Text>
            </View>
            <View style={styles.grow}>
              <Text style={[styles.label, { color: colors.text }]}>{step.title}</Text>
              <Text style={[styles.small, { color: colors.textMuted }]}>{step.text}</Text>
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: nativeRadii.xl, padding: nativeSpacing.md, gap: nativeSpacing.sm },
  title: nativeTextStyles.headlineSm,
  heading: nativeTextStyles.titleMd,
  tiles: { flexDirection: 'row', gap: nativeSpacing.sm },
  tile: {
    flex: 1,
    borderRadius: nativeRadii.md,
    padding: nativeSpacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  tileValue: nativeTextStyles.titleMd,
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  input: {
    ...nativeTextStyles.bodyMd,
    minHeight: nativeMinTapSize,
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
  },
  privacy: { borderRadius: nativeRadii.md, padding: nativeSpacing.sm + nativeSpacing.xs },
  result: { gap: nativeSpacing.sm },
  link: {
    ...nativeTextStyles.labelMd,
    borderRadius: nativeRadii.md,
    padding: nativeSpacing.sm + nativeSpacing.xs,
  },
  actions: { flexDirection: 'row', gap: nativeSpacing.sm },
  step: { flexDirection: 'row', gap: nativeSpacing.sm, alignItems: 'flex-start' },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: nativeRadii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: { flex: 1 },
  body: nativeTextStyles.bodyMd,
  label: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
});
