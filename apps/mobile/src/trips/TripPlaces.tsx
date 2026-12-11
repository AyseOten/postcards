import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link } from 'expo-router';
import { newId, useLists } from '@postcards/app';
import {
  addItem,
  findList,
  getCuratedLists,
  isSameItemName,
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
 * The Gezilecekler, Yenecekler and Alınacaklar lists, as icon rows that open to their items
 * (2026-12-10 design). On a trip ("Yerler & alınacaklar") items are only ticked, and each country
 * links to its page; they are added on the country page only, as on the web (owner, 2026-12-11).
 * On the country page (`editable`) every kind is shown, with "+ Ekle" and Postcards' suggestions.
 */
export function TripPlaces({
  countries,
  country,
  title,
  editable = false,
  open: alwaysOpen = false,
}: {
  /** Shown open, not as a card that opens (the country page, 2026-12-11). */
  open?: boolean;
  countries: readonly CountryCode[];
  /** The card's title; the country page calls it "Listelerin". */
  title?: string;
  /** The country page: adding and suggestions. A trip only ticks and links there. */
  editable?: boolean;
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
  const addTo = async (of: PlaceKind, item: { name: string; note?: string }) => {
    if (!target) return false;
    const now = new Date();
    const list =
      findList(lists, target, of) ?? newList({ id: newId(), countryCode: target, kind: of }, now);
    const result = addItem(list, item, newId(), now);
    return result.ok && (await save(result.list));
  };
  const add = async () => {
    if (text.trim() && (await addTo(kind, { name: text }))) setText('');
  };
  /** Postcards' picks for a kind, minus what is in the list already (as on the web). */
  const suggestions = (of: PlaceKind) => {
    if (!editable || !target) return [];
    const list = findList(lists, target, of);
    return (
      getCuratedLists(target)
        .find((c) => c.kind === of)
        ?.items.map((item) => ({
          name: item.name[locale],
          ...(item.note ? { note: item.note[locale] } : {}),
        }))
        .filter((item) => !list?.items.some((i) => isSameItemName(i.name, item.name))) ?? []
    );
  };
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const found = tripPlaces(lists, countries);
  // The country page shows all three kinds, so an empty one can still be opened and filled.
  const groups = editable
    ? KINDS.map((k) => found.find((g) => g.kind === k) ?? { kind: k, items: [] })
    : found;
  const total = groups.reduce((sum, g) => sum + g.items.length, 0);
  const withLists = countries.filter((code) =>
    groups.some((g) => g.items.some((i) => i.countryCode === code)),
  );

  return (
    <Card
      title={title ?? messages.trips.placesTitle}
      collapsible={!alwaysOpen}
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
      {editable ? null : (
        <Text style={[styles.small, { color: colors.textMuted }]}>{messages.trips.placesHint}</Text>
      )}
      {!editable ? null : adding && target ? (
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
      {groups.length === 0 && !editable ? (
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
              {shown && suggestions(group.kind).length ? (
                <View style={styles.suggestions}>
                  <Text style={[styles.small, { color: colors.textMuted }]}>
                    {messages.lists.suggested}
                  </Text>
                  <View style={styles.chips}>
                    {suggestions(group.kind).map((item) => (
                      <Pressable
                        key={item.name}
                        accessibilityRole="button"
                        accessibilityLabel={format(messages.curated.addItem, { item: item.name })}
                        onPress={() => void addTo(group.kind, item)}
                        style={[styles.chip, { backgroundColor: colors.background }]}
                      >
                        <Text style={[styles.small, { color: colors.accentText }]}>
                          + {item.name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
            </View>
          );
        })
      )}
      {/* On a trip: added and edited on each country's page (as on the web). */}
      {editable
        ? null
        : countries.map((code) => (
            <Link key={code} href={`/country/${code}`} asChild>
              <Pressable accessibilityRole="link" style={styles.pageLink}>
                <Text style={[styles.small, styles.underline, { color: colors.accentText }]}>
                  {format(messages.trips.placesOpen, { country: name(code) })} ›
                </Text>
              </Pressable>
            </Link>
          ))}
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
  suggestions: { gap: nativeSpacing.xs, paddingStart: nativeSpacing.xl + nativeSpacing.sm },
  pageLink: { minHeight: nativeMinTapSize - nativeSpacing.sm, justifyContent: 'center' },
  underline: { textDecorationLine: 'underline' },
});
