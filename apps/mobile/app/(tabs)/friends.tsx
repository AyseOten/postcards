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
import { Icon, type IconName } from '../../src/ui/Icon';
import { FriendsHero } from '../../src/friends/FriendsHero';

/** Where compare links point, as on the web (apps/web/lib/compare-link.ts). */
const COMPARE_PATH = '/friends/compare';

/**
 * The Arkadaşlar tab (the owner's Stitch "Arkadaşlar — Postcards (Mobil)", 2026-12-11, with the
 * user's own map as the picture on top; logic 1:1 with the web's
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

  const steps: {
    icon: IconName;
    tint: { background: string; color: string };
    title: string;
    text: string;
  }[] = [
    {
      icon: 'edit-note',
      tint: { background: colors.surfaceMuted, color: colors.accentText },
      title: t.steps.create,
      text: t.steps.createText,
    },
    {
      icon: 'ios-share',
      tint: {
        background: theme.status.wishlist.chipBackground,
        color: theme.status.wishlist.mapStroke,
      },
      title: t.steps.send,
      text: t.steps.sendText,
    },
    {
      icon: 'join-inner',
      tint: {
        background: theme.status.visited.chipBackground,
        color: theme.status.visited.mapStroke,
      },
      title: t.steps.compare,
      text: t.steps.compareText,
    },
  ];
  const number = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 0 });
  const world = Math.min(100, stats.worldPercent);
  const continents = stats.continentsVisited.length;
  const card = [styles.card, { backgroundColor: colors.surface, shadowColor: colors.primary }];

  return (
    <Screen>
      <FriendsHero marks={marks} />

      {marks.length ? (
        <View style={card}>
          <View style={styles.headRow}>
            <Text style={[styles.heading, { color: colors.accentText }]} accessibilityRole="header">
              {t.yourMap}
            </Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>{t.yourMapShort}</Text>
          </View>
          <View style={styles.tiles}>
            <View
              style={[styles.tile, { backgroundColor: theme.status.wishlist.chipBackground }]}
              accessible
              accessibilityLabel={`${messages.stats.countries} ${number(stats.countriesVisited)}`}
            >
              <View style={styles.tileHead}>
                <Text style={[styles.small, { color: colors.textMuted }]}>
                  {messages.stats.countries}
                </Text>
                <Icon name="location-on" size={15} color={theme.status.wishlist.mapStroke} />
              </View>
              <Text style={[styles.tileValue, { color: colors.accentText }]}>
                {number(stats.countriesVisited)}
              </Text>
            </View>
            <View
              style={[styles.tile, { backgroundColor: theme.status.visited.chipBackground }]}
              accessible
              accessibilityLabel={`${messages.stats.world} ${number(world)}`}
            >
              <View style={styles.tileHead}>
                <Text style={[styles.small, { color: colors.textMuted }]}>
                  {messages.stats.world}
                </Text>
                <Icon name="public" size={15} color={theme.status.visited.mapStroke} />
              </View>
              <Text style={[styles.tileValue, { color: colors.accentText }]}>
                {format(messages.stats.worldValue, { percent: number(world) })}
              </Text>
              <View style={[styles.bar, { backgroundColor: colors.surface }]}>
                <View
                  style={{
                    width: `${Math.max(world, 2)}%`,
                    backgroundColor: theme.status.visited.mapStroke,
                    borderRadius: nativeRadii.full,
                  }}
                />
              </View>
            </View>
            <View
              style={[styles.tile, { backgroundColor: colors.surfaceMuted }]}
              accessible
              accessibilityLabel={`${messages.stats.continents} ${continents}/${stats.continentTotal}`}
            >
              <View style={styles.tileHead}>
                <Text style={[styles.small, { color: colors.textMuted }]}>
                  {messages.stats.continents}
                </Text>
                <Icon name="layers" size={15} color={colors.accentText} />
              </View>
              <Text style={[styles.tileValue, { color: colors.accentText }]}>
                {format(messages.stats.continentsValue, {
                  count: continents,
                  total: stats.continentTotal,
                })}
              </Text>
              <View style={styles.dots}>
                {Array.from({ length: stats.continentTotal }, (_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.dot,
                      { backgroundColor: i < continents ? colors.primary : colors.surface },
                    ]}
                  />
                ))}
              </View>
            </View>
          </View>
        </View>
      ) : null}

      <View style={card}>
        <Text style={[styles.heading, { color: colors.accentText }]} accessibilityRole="header">
          {t.steps.create}
        </Text>
        {!loaded ? null : marks.length ? (
          <>
            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: colors.accentText }]}>{t.nickname}</Text>
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {format(t.nicknameCount, { count: length, max: NICKNAME_MAX_LENGTH })}
              </Text>
            </View>
            <View style={[styles.inputBox, { backgroundColor: colors.background }]}>
              <Icon name="badge" size={18} color={colors.textMuted} />
              <TextInput
                value={nickname}
                onChangeText={(value) => {
                  // Count characters, not UTF-16 units, so "ğ" and emoji count as one.
                  setNickname(Array.from(value).slice(0, NICKNAME_MAX_LENGTH).join(''));
                  setUrl(undefined);
                }}
                onBlur={() => setNickname(cleanNickname(nickname))}
                placeholder={t.nicknamePlaceholder}
                placeholderTextColor={colors.textPlaceholder}
                accessibilityLabel={t.nickname}
                accessibilityHint={t.nicknameHint}
                autoComplete="nickname"
                style={[styles.input, { color: colors.text }]}
              />
            </View>
            <Text style={[styles.small, { color: colors.textMuted }]}>{t.nicknameHint}</Text>
            <View
              style={[styles.privacy, { backgroundColor: theme.status.visited.chipBackground }]}
            >
              <Icon name="verified-user" size={17} color={theme.status.visited.mapStroke} />
              <Text style={[styles.small, styles.grow, { color: colors.accentText }]}>
                {t.privacy}
              </Text>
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
                  <View style={styles.grow}>
                    <Button label={copied ? t.copied : t.copy} icon="content-copy" onPress={copy} />
                  </View>
                  <View style={styles.grow}>
                    <Button label={t.share} kind="primary" icon="ios-share" onPress={share} />
                  </View>
                </View>
              </View>
            ) : (
              <Button label={t.create} kind="primary" icon="link" onPress={create} />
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

      <View style={card}>
        <Text style={[styles.heading, { color: colors.accentText }]} accessibilityRole="header">
          {t.steps.title}
        </Text>
        {steps.map((step) => (
          <View key={step.title} style={styles.step}>
            <View style={[styles.stepIcon, { backgroundColor: step.tint.background }]}>
              <Icon name={step.icon} size={17} color={step.tint.color} />
            </View>
            <View style={styles.grow}>
              <Text style={[styles.label, { color: colors.accentText }]}>{step.title}</Text>
              <Text style={[styles.small, { color: colors.textMuted }]}>{step.text}</Text>
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: nativeRadii.lg + nativeSpacing.xs,
    padding: nativeSpacing.md,
    gap: nativeSpacing.sm + nativeSpacing.xs / 2,
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  heading: nativeTextStyles.titleMd,
  tiles: { flexDirection: 'row', gap: nativeSpacing.sm },
  tile: {
    flex: 1,
    borderRadius: nativeRadii.md,
    padding: nativeSpacing.sm + nativeSpacing.xs / 2,
    gap: 4,
  },
  tileHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tileValue: { ...nativeTextStyles.headlineSm, fontVariant: ['tabular-nums'] },
  bar: { height: 6, borderRadius: nativeRadii.full, overflow: 'hidden', flexDirection: 'row' },
  dots: { flexDirection: 'row', gap: 4, paddingTop: 2 },
  dot: { width: 6, height: 6, borderRadius: nativeRadii.full },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  inputBox: {
    minHeight: nativeMinTapSize,
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
  },
  input: { ...nativeTextStyles.bodyMd, flex: 1, minHeight: nativeMinTapSize },
  privacy: {
    borderRadius: nativeRadii.md,
    padding: nativeSpacing.sm + nativeSpacing.xs,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: nativeSpacing.sm,
  },
  result: { gap: nativeSpacing.sm },
  link: {
    ...nativeTextStyles.labelMd,
    borderRadius: nativeRadii.md,
    padding: nativeSpacing.sm + nativeSpacing.xs,
  },
  actions: { flexDirection: 'row', gap: nativeSpacing.sm },
  step: {
    flexDirection: 'row',
    gap: nativeSpacing.sm + nativeSpacing.xs,
    alignItems: 'flex-start',
  },
  stepIcon: {
    width: 32,
    height: 32,
    borderRadius: nativeRadii.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: { flex: 1 },
  body: nativeTextStyles.bodyMd,
  label: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
});
