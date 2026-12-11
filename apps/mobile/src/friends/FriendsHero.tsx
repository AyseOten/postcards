import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { getMapShapes, getMapViewBox, type CountryMark } from '@postcards/core';
import { nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { Icon } from '../ui/Icon';

const SHAPES = getMapShapes();
const BOX = getMapViewBox();
/** The world without most of Antarctica: a wide band that reads as a picture. */
const VIEW = `0 ${BOX.height * 0.04} ${BOX.width} ${BOX.height * 0.78}`;

/** The user's own world, coloured by status; drawn once per change of marks. */
const World = memo(function World({
  marks,
  land,
  border,
  fills,
}: {
  marks: string;
  land: string;
  border: string;
  fills: Record<string, string>;
}) {
  const status = new Map(
    marks
      .split(',')
      .filter(Boolean)
      .map((pair) => pair.split(':') as [string, string]),
  );
  return (
    <G>
      {SHAPES.map((shape) => {
        const s = status.get(shape.code);
        return (
          <Path
            key={`${shape.kind}-${shape.code}`}
            d={shape.d}
            fill={s ? (fills[s] ?? land) : land}
            stroke={border}
            strokeWidth={0.35}
            strokeLinejoin="round"
          />
        );
      })}
    </G>
  );
});

/**
 * The top of the Arkadaşlar tab (the owner's Stitch design, 2026-12-11, with the picture the
 * owner asked for on top): the user's own map as the picture, "you ⇢ friend" over it, a
 * "Ortak harita" chip, then the title and the short intro. Not interactive.
 */
export function FriendsHero({ marks }: { marks: readonly CountryMark[] }) {
  const { messages } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const t = messages.compare;
  const fills = {
    visited: theme.status.visited.mapFill,
    lived: theme.status.lived.mapFill,
    wishlist: theme.status.wishlist.mapFill,
  };
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, shadowColor: colors.primary }]}>
      <View style={[styles.banner, { backgroundColor: colors.mapOcean }]}>
        <Svg
          width="100%"
          height="100%"
          viewBox={VIEW}
          preserveAspectRatio="xMidYMid slice"
          accessible={false}
        >
          <World
            marks={marks.map((m) => `${m.countryCode}:${m.status}`).join(',')}
            land={colors.mapLand}
            border={colors.mapLandBorder}
            fills={fills}
          />
        </Svg>
        <View style={styles.overlay}>
          <View style={styles.people} accessible={false}>
            <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
              <Icon name="person" size={20} color={colors.onPrimary} />
            </View>
            <View style={[styles.dash, { borderColor: theme.status.wishlist.mapStroke }]} />
            <View style={[styles.middle, { backgroundColor: theme.status.visited.chipBackground }]}>
              <Icon name="compare-arrows" size={16} color={theme.status.visited.mapStroke} />
            </View>
            <View style={[styles.dash, { borderColor: theme.status.wishlist.mapStroke }]} />
            <View style={[styles.avatar, { backgroundColor: theme.status.wishlist.mapStroke }]}>
              <Icon name="group" size={20} color={colors.onPrimary} />
            </View>
          </View>
          <View style={[styles.chip, { backgroundColor: colors.surface }]}>
            <View style={[styles.dot, { backgroundColor: theme.status.visited.mapStroke }]} />
            <Text style={[styles.chipText, { color: theme.status.visited.mapStroke }]}>
              {t.sharedMapChip}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.text}>
        <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
          {t.title}
        </Text>
        <Text style={[styles.body, { color: colors.textMuted }]}>{t.intro}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: nativeRadii.lg + nativeSpacing.xs,
    overflow: 'hidden',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  banner: { height: 168 },
  overlay: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    padding: nativeSpacing.md,
  },
  people: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: nativeRadii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dash: { width: 22, borderTopWidth: 2, borderStyle: 'dashed' },
  middle: {
    width: 28,
    height: 28,
    borderRadius: nativeRadii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    borderRadius: nativeRadii.full,
  },
  dot: { width: 6, height: 6, borderRadius: nativeRadii.full },
  chipText: nativeTextStyles.labelSm,
  text: { padding: nativeSpacing.md, gap: 6 },
  title: nativeTextStyles.headlineSm,
  body: nativeTextStyles.bodyMd,
});
