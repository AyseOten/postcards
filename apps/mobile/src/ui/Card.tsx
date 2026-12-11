import { createContext, useContext, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { nativeRadii, nativeSpacing, nativeTextStyles, type CardIconKey } from '@postcards/tokens';
import { useTheme } from '../theme';
import { Icon, type IconName } from './Icon';

/** The cards' icons, as in the owner's Stitch trip design (Material Symbols). */
const CARD_ICONS: Record<CardIconKey, IconName> = {
  checklist: 'checklist',
  payments: 'payments',
  weather: 'cloud',
  bookings: 'confirmation-number',
  documents: 'folder-open',
};

/**
 * A card shown on its own page (2026-12-11: the trip page shows summaries, each opens a page):
 * always open, no chevron.
 */
export const CardOnOwnPage = createContext(false);

/**
 * A white card with a title (the owner's Stitch designs). `collapsible` cards start closed and
 * show a one-line summary, so a long trip page stays short (2026-12-10 design).
 */
export function Card({
  title,
  icon,
  summary,
  right,
  below,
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
  /** Shown under the title even when closed: a progress or spending bar (Stitch design). */
  below?: ReactNode;
  collapsible?: boolean;
  initiallyOpen?: boolean;
  children?: ReactNode;
}) {
  const theme = useTheme();
  const { colors } = theme;
  const ownPage = useContext(CardOnOwnPage);
  if (ownPage) collapsible = false;
  const [openState, setOpen] = useState(!collapsible || initiallyOpen);
  const open = openState || forceOpen;
  const tinted = icon === 'checklist' || icon === 'weather';
  // On its own page the page's header already names it: only the summary and the right part.
  const head = ownPage ? (
    summary || right ? (
      <View style={styles.head}>
        <Text style={[styles.summary, styles.headText, { color: colors.textMuted }]}>
          {summary}
        </Text>
        {right}
      </View>
    ) : null
  ) : (
    <View style={styles.head}>
      {icon ? (
        <View
          style={[
            styles.icon,
            { backgroundColor: tinted ? theme.status.visited.chipBackground : colors.background },
          ]}
        >
          <Icon
            name={CARD_ICONS[icon]}
            size={18}
            color={tinted ? theme.status.visited.chipText : colors.accentText}
          />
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
        <Icon name={open ? 'expand-less' : 'expand-more'} size={22} color={colors.textMuted} />
      ) : null}
    </View>
  );
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, shadowColor: colors.primary }]}>
      {collapsible ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={summary ? `${title}, ${summary}` : title}
          onPress={() => setOpen((v) => !v)}
        >
          {head}
          {below}
        </Pressable>
      ) : (
        <>
          {head}
          {below}
        </>
      )}
      {open ? children : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // White on the pale page with the design's soft shadow (0 2px 12px, 5%).
  card: {
    borderRadius: nativeRadii.xl,
    padding: nativeSpacing.md,
    gap: nativeSpacing.sm + nativeSpacing.xs,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.sm },
  icon: {
    width: 32,
    height: 32,
    borderRadius: nativeRadii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headText: { flex: 1, gap: nativeSpacing.xs / 2 },
  title: nativeTextStyles.titleMd,
  summary: nativeTextStyles.labelSm,
});
