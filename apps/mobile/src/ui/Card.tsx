import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useTheme } from '../theme';

/**
 * A white card with a title (the owner's Stitch designs). `collapsible` cards start closed and
 * show a one-line summary, so a long trip page stays short (2026-12-10 design).
 */
export function Card({
  title,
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
  /** A glanceable line under the title ("2 kayıt · Park Hotel"). */
  summary?: string;
  /** Something at the end of the title row (a button, a total). */
  right?: ReactNode;
  collapsible?: boolean;
  initiallyOpen?: boolean;
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  const [openState, setOpen] = useState(!collapsible || initiallyOpen);
  const open = openState || forceOpen;
  const head = (
    <View style={styles.head}>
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
  headText: { flex: 1, gap: nativeSpacing.xs / 2 },
  title: nativeTextStyles.titleMd,
  summary: nativeTextStyles.labelSm,
  chevron: nativeTextStyles.bodyMd,
});
