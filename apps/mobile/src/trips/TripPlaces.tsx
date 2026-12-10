import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLists } from '@postcards/app';
import { flagEmoji, getPlaceName, tripPlaces, type CountryCode } from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { stores } from '../repositories';
import { useTheme } from '../theme';
import { Card } from '../ui/Card';

/**
 * "Yerler & alınacaklar" on a trip, as on the web (2026-12-10): the Gezilecekler, Yenecekler and
 * Alınacaklar lists of the trip's countries; each kind opens to its items. They are edited on the
 * country page (on the phone when Keşfet comes).
 */
export function TripPlaces({ countries }: { countries: readonly CountryCode[] }) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { lists } = useLists(stores.lists);
  const [open, setOpen] = useState<string>();
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const groups = tripPlaces(lists, countries);
  const total = groups.reduce((sum, g) => sum + g.items.length, 0);
  const withLists = countries.filter((code) =>
    groups.some((g) => g.items.some((i) => i.countryCode === code)),
  );

  return (
    <Card
      title={messages.trips.placesTitle}
      collapsible
      summary={
        total
          ? format(messages.trips.placesMeta, {
              count: total,
              places: withLists.map(name).join(', '),
            })
          : messages.trips.placesEmpty
      }
    >
      {groups.length === 0 ? (
        <Text style={[styles.small, { color: colors.textMuted }]}>
          {messages.trips.placesEmpty}
        </Text>
      ) : (
        groups.map((group) => {
          const shown = open === group.kind;
          return (
            <View key={group.kind} style={[styles.kind, { borderBottomColor: colors.border }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: shown }}
                onPress={() => setOpen(shown ? undefined : group.kind)}
                style={styles.row}
              >
                <View
                  style={[
                    styles.icon,
                    {
                      backgroundColor:
                        group.kind === 'see'
                          ? theme.status.visited.chipBackground
                          : theme.status.wishlist.chipBackground,
                    },
                  ]}
                />
                <Text style={[styles.label, { color: colors.accentText }]}>
                  {messages.lists.kinds[group.kind]}
                </Text>
                <Text style={[styles.small, { color: colors.textMuted }]}>
                  {group.items.length} {shown ? '▴' : '▾'}
                </Text>
              </Pressable>
              {shown
                ? group.items.map(({ countryCode, item }) => (
                    <Text
                      key={item.id}
                      style={[
                        styles.item,
                        { color: item.done ? colors.textMuted : colors.text },
                        item.done ? styles.done : null,
                      ]}
                    >
                      {flagEmoji(countryCode) ?? countryCode} {item.name}
                    </Text>
                  ))
                : null}
            </View>
          );
        })
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  kind: { borderBottomWidth: StyleSheet.hairlineWidth, paddingBottom: nativeSpacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
    minHeight: nativeMinTapSize,
  },
  icon: { width: nativeSpacing.xl, height: nativeSpacing.xl, borderRadius: nativeRadii.full },
  label: { ...nativeTextStyles.labelMd, flex: 1 },
  small: nativeTextStyles.labelSm,
  item: { ...nativeTextStyles.bodyMd, paddingStart: nativeSpacing.xl + nativeSpacing.sm },
  done: { textDecorationLine: 'line-through' },
});
