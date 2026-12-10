import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  CARD_ICON_PATHS,
  nativeRadii,
  nativeSpacing,
  nativeTextStyles,
  type CardIconKey,
} from '@postcards/tokens';
import { useTheme } from '../theme';

/**
 * A white card with a title (the owner's Stitch designs). `collapsible` cards start closed and
 * show a one-line summary, so a long trip page stays short (2026-12-10 design).
 */
export function Card({
  title,
  icon,
  summary,
  right,
  collapsible = false,
  initiallyOpen = false,
  forceOpen = false,
  children,
}: {
  /** Kept open while something inside needs it (a form the page asked for). */
  forceOpen?: boolean;
  title: string;
  /** The icon square before the title, as on the web (2026-12-10 design). */
  icon?: CardIconKey;
  /** A glanceable line under the title ("2 kayıt · Park Hotel"). */
  summary?: string;
  /** Something at the end of the title row (a button, a total). */
  right?: ReactNode;
  collapsible?: boolean;
  initiallyOpen?: boolean;
  children?: ReactNode;
}) {
  const theme = useTheme();
  const { colors } = theme;
  const [openState, setOpen] = useState(!collapsible || initiallyOpen);
  const open = openState || forceOpen;
  const tinted = icon === 'checklist' || icon === 'weather';
  const head = (
    <View style={styles.head}>
      {icon ? (
        <View
          style={[
            styles.icon,
            { backgroundColor: tinted ? theme.status.visited.chipBackground : colors.background },
          ]}
        >
          <Svg
            width={17}
            height={17}
            viewBox="0 0 24 24"
            fill="none"
            stroke={tinted ? theme.status.visited.chipText : colors.accentText}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Path d={CARD_ICON_PATHS[icon]} />
          </Svg>
        </View>
      ) : null}
      <View style={styles.headText}>
        <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
          {title}
        </Text>
        {summary ? (
          <Text style={[styles.summary, { color: colors.textMuted }]} numberOfLines={2}>
            {summary}
          </Text>
        ) : null}
      </View>
      {right}
      {collapsible ? (
        <Text style={[styles.chevron, { color: colors.textMuted }]} accessible={false}>
          {open ? '▴' : '▾'}
        </Text>
      ) : null}
    </View>
  );
  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      {collapsible ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={summary ? `${title}, ${summary}` : title}
          onPress={() => setOpen((v) => !v)}
        >
          {head}
        </Pressable>
      ) : (
        head
      )}
      {open ? children : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: nativeRadii.xl,
    padding: nativeSpacing.md,
    gap: nativeSpacing.sm + nativeSpacing.xs,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.sm },
  icon: {
    width: nativeSpacing.xl,
    height: nativeSpacing.xl,
    borderRadius: nativeRadii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headText: { flex: 1, gap: nativeSpacing.xs / 2 },
  title: nativeTextStyles.titleMd,
  summary: nativeTextStyles.labelSm,
  chevron: nativeTextStyles.bodyMd,
});
