import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { newId, useLists } from '@postcards/app';
import {
  addItem,
  findList,
  flagEmoji,
  getPlaceName,
  newList,
  toggleDone,
  tripPlaces,
  type CountryCode,
  type ListKind,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { stores } from '../repositories';
import { useTheme } from '../theme';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

type PlaceKind = Exclude<ListKind, 'route'>;
const KINDS: readonly PlaceKind[] = ['see', 'eat', 'buy'];

/**
 * "Yerler & alınacaklar" on a trip, as on the web (2026-12-10): the Gezilecekler, Yenecekler and
 * Alınacaklar lists of the trip's countries; each kind opens to its items. They are edited on the
 * country page (on the phone when Keşfet comes).
 */
export function TripPlaces({
  countries,
  country,
  title,
}: {
  countries: readonly CountryCode[];
  /** The card's title; the country page calls it "Listelerin". */
  title?: string;
  /** The chosen stop's country: "+ Ekle" adds to its lists. */
  country?: CountryCode;
}) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { lists, save } = useLists(stores.lists);
  const [open, setOpen] = useState<string>();
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  const [kind, setKind] = useState<PlaceKind>('see');
  const target = country && countries.includes(country) ? country : countries[0];
  /** As on the web: ticked here, the same list as on the country page. */
  const tick = (code: CountryCode, of: PlaceKind, itemId: string) => {
    const list = findList(lists, code, of);
    if (list) void save(toggleDone(list, itemId, new Date()));
  };
  const add = async () => {
    if (!target || !text.trim()) return;
    const now = new Date();
    const list =
      findList(lists, target, kind) ?? newList({ id: newId(), countryCode: target, kind }, now);
    const result = addItem(list, { name: text }, newId(), now);
    if (result.ok && (await save(result.list))) setText('');
  };
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const groups = tripPlaces(lists, countries);
  const total = groups.reduce((sum, g) => sum + g.items.length, 0);
  const withLists = countries.filter((code) =>
    groups.some((g) => g.items.some((i) => i.countryCode === code)),
  );

  return (
    <Card
      title={title ?? messages.trips.placesTitle}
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
      {/* Said plainly (2026-12-10): these are the country's lists, not a list of this trip. */}
      <Text style={[styles.small, { color: colors.textMuted }]}>{messages.trips.placesHint}</Text>
      {adding && target ? (
        <View style={styles.form}>
          <TextInput
            value={text}
            onChangeText={setText}
            maxLength={80}
            placeholder={messages.lists.placeholder[kind]}
            placeholderTextColor={colors.textPlaceholder}
            accessibilityLabel={messages.trips.placesName}
            autoFocus
            style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
          />
          <View style={styles.chips}>
            {KINDS.map((k) => (
              <Pressable
                key={k}
                accessibilityRole="button"
                accessibilityState={{ selected: k === kind }}
                onPress={() => setKind(k)}
                style={[
                  styles.chip,
                  { backgroundColor: k === kind ? colors.primary : colors.background },
                ]}
              >
                <Text
                  style={[styles.small, { color: k === kind ? colors.onPrimary : colors.text }]}
                >
                  {messages.lists.kinds[k]}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {flagEmoji(target)} {name(target)}
          </Text>
          <View style={styles.buttons}>
            <Button label={messages.trips.cancel} kind="text" onPress={() => setAdding(false)} />
            <Button
              label={messages.trips.placesAdd}
              kind="primary"
              disabled={!text.trim()}
              onPress={() => add()}
            />
          </View>
        </View>
      ) : countries.length ? (
        <View style={styles.left}>
          <Button label={`+ ${messages.trips.placesAdd}`} onPress={() => setAdding(true)} />
        </View>
      ) : null}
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
                  {messages.lists.sections[group.kind]}
                </Text>
                <Text style={[styles.small, { color: colors.textMuted }]}>
                  {group.items.length} {shown ? '▴' : '▾'}
                </Text>
              </Pressable>
              {shown
                ? group.items.map(({ countryCode, item }) => (
                    <Pressable
                      key={item.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: item.done }}
                      accessibilityLabel={item.name}
                      onPress={() => tick(countryCode, group.kind, item.id)}
                      style={styles.itemRow}
                    >
                      <Text style={[styles.box, { color: colors.accentText }]}>
                        {item.done ? '☑' : '☐'}
                      </Text>
                      <Text
                        style={[
                          styles.item,
                          { color: item.done ? colors.textMuted : colors.text },
                          item.done ? styles.done : null,
                        ]}
                      >
                        {flagEmoji(countryCode) ?? countryCode} {item.name}
                      </Text>
                    </Pressable>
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
  item: { ...nativeTextStyles.bodyMd, flex: 1 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    paddingStart: nativeSpacing.xl + nativeSpacing.sm,
  },
  box: nativeTextStyles.titleMd,
  form: { gap: nativeSpacing.sm },
  input: {
    ...nativeTextStyles.bodyMd,
    minHeight: nativeMinTapSize,
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.xs },
  chip: {
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    justifyContent: 'center',
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
  },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpacing.sm },
  left: { flexDirection: 'row' },
  done: { textDecorationLine: 'line-through' },
});
