import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { newId, useLists } from '@postcards/app';
import {
  addItem,
  findList,
  getCuratedLists,
  getPlaceName,
  isSameItemName,
  newList,
  toggleDone,
  type CountryCode,
  type ListKind,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeRadii, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { stores } from '../repositories';
import { useTheme } from '../theme';
import { Icon, type IconName } from '../ui/Icon';
import { ChoiceGrid, Sheet, SheetActions } from '../ui/Sheet';

type PlaceKind = Exclude<ListKind, 'route'>;
const KINDS: readonly PlaceKind[] = ['see', 'eat', 'buy'];
/** The same icons as the country page's lists. */
const KIND_ICON: Record<PlaceKind, IconName> = {
  see: 'museum',
  eat: 'restaurant',
  buy: 'shopping-bag',
};

const shadow = {
  shadowOpacity: 0.05,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 2 },
  elevation: 1,
} as const;

/**
 * A trip's "Yerler & alınacaklar" on its own page (the owner's Stitch designs, 2026-12-11): the
 * country's lists, shared with its page in Keşfet. Items are ticked and added right here
 * (Stitch: "if it comes to mind here, don't leave the page"), with Postcards' quick suggestions
 * when the list is empty.
 */
export function PlacesPage({ countries }: { countries: readonly CountryCode[] }) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { lists, save } = useLists(stores.lists);
  const [chosen, setChosen] = useState<CountryCode | undefined>(countries[0]);
  const country = chosen && countries.includes(chosen) ? chosen : countries[0];
  const [kind, setKind] = useState<PlaceKind>('see');
  const [text, setText] = useState('');
  const [adding, setAdding] = useState(false);
  if (!country) return null;
  const name = getPlaceName(country)?.[locale] ?? country;
  const items = KINDS.flatMap((k) =>
    (findList(lists, country, k)?.items ?? []).map((item) => ({ kind: k, item })),
  );
  const done = items.filter((i) => i.item.done).length;
  const add = async (of: PlaceKind, input: { name: string; note?: string }) => {
    if (!input.name.trim()) return false;
    const now = new Date();
    const list =
      findList(lists, country, of) ?? newList({ id: newId(), countryCode: country, kind: of }, now);
    const result = addItem(list, input, newId(), now);
    return result.ok && (await save(result.list));
  };
  // Grouped by list, so it is clear where a suggestion goes (owner, 2026-12-11).
  const quick = KINDS.map((k) => ({
    kind: k,
    picks: (
      getCuratedLists(country)
        .find((c) => c.kind === k)
        ?.items.map((item) => item.name[locale])
        .filter((n) => !items.some((i) => isSameItemName(i.item.name, n))) ?? []
    ).slice(0, 3),
  })).filter((g) => g.picks.length > 0);
  const card = [
    styles.card,
    shadow,
    { backgroundColor: colors.surface, shadowColor: colors.primary },
  ];
  /** The country switcher when the trip has several countries. */
  const chip = (on: boolean) => [
    styles.chip,
    { backgroundColor: on ? colors.surfaceMuted : colors.background },
  ];
  /** Saves the typed item and closes the sheet. */
  const submit = async () => {
    if (!(await add(kind, { name: text }))) return;
    setText('');
    setAdding(false);
  };

  return (
    <>
      <View style={[card, styles.banner]}>
        <View style={[styles.bannerIcon, { backgroundColor: theme.status.visited.chipBackground }]}>
          <Icon name="sync" size={16} color={theme.status.visited.chipText} />
        </View>
        <View style={styles.grow}>
          <Text style={[styles.label, { color: colors.accentText }]}>
            {format(messages.trips.listShared, { country: name })}
          </Text>
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {format(messages.trips.listSharedText, { country: name })}
          </Text>
        </View>
      </View>

      <View style={card}>
        {countries.length > 1 ? (
          <View style={styles.chips}>
            {countries.map((code) => (
              <Pressable
                key={code}
                accessibilityRole="button"
                accessibilityState={{ selected: code === country }}
                onPress={() => setChosen(code)}
                style={chip(code === country)}
              >
                <Text style={[styles.small, { color: colors.accentText }]}>
                  {getPlaceName(code)?.[locale] ?? code}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        <View style={styles.head}>
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {items.length
              ? format(messages.trips.listCount, { count: items.length, done })
              : messages.trips.listEmpty}
          </Text>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push(`/country/${country}`)}
            style={styles.link}
          >
            <Text style={[styles.small, { color: colors.accentText }]}>
              {format(messages.trips.listGoTo, { country: name })}
            </Text>
            <Icon name="chevron-right" size={14} color={colors.accentText} />
          </Pressable>
        </View>

        {items.length ? (
          <View>
            {items.map(({ kind: k, item }, i) => {
              const list = findList(lists, country, k);
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: item.done }}
                  accessibilityLabel={item.name}
                  onPress={() => list && void save(toggleDone(list, item.id, new Date()))}
                  style={[
                    styles.row,
                    i < items.length - 1
                      ? {
                          borderBottomWidth: StyleSheet.hairlineWidth,
                          borderBottomColor: colors.border,
                        }
                      : null,
                  ]}
                >
                  <View
                    style={[
                      styles.box,
                      item.done
                        ? { backgroundColor: theme.status.visited.mapStroke }
                        : {
                            borderWidth: 1,
                            borderColor: colors.border,
                            backgroundColor: colors.background,
                          },
                    ]}
                  >
                    {item.done ? <Icon name="check" size={14} color={colors.onPrimary} /> : null}
                  </View>
                  <View style={styles.grow}>
                    <Text
                      style={[
                        styles.body,
                        item.done
                          ? { color: colors.textMuted, textDecorationLine: 'line-through' }
                          : { color: colors.accentText },
                      ]}
                    >
                      {item.name}
                    </Text>
                    <Text style={[styles.small, { color: colors.textMuted }]}>
                      {[messages.lists.kinds[k], item.note].filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {quick.length ? (
          <View style={[styles.quick, { borderTopColor: colors.border }]}>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {messages.trips.listQuick}
            </Text>
            {quick.map((group) => (
              <View key={group.kind} style={styles.quickGroup}>
                <View style={styles.quickHead}>
                  <Icon name={KIND_ICON[group.kind]} size={14} color={colors.textMuted} />
                  <Text style={[styles.small, { color: colors.textMuted }]}>
                    {messages.lists.kinds[group.kind]}
                  </Text>
                </View>
                <View style={styles.chips}>
                  {group.picks.map((pick) => (
                    <Pressable
                      key={pick}
                      accessibilityRole="button"
                      accessibilityLabel={format(messages.curated.addItem, { item: pick })}
                      onPress={() => void add(group.kind, { name: pick })}
                      style={[styles.chip, { backgroundColor: colors.background }]}
                    >
                      <Icon name="add" size={13} color={colors.accentText} />
                      <Text style={[styles.small, { color: colors.accentText }]}>{pick}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => setAdding(true)}
          style={[styles.wide, { backgroundColor: colors.primary }]}
        >
          <Icon name="add" size={16} color={colors.onPrimary} />
          <Text style={[styles.label, { color: colors.onPrimary }]}>
            {format(messages.trips.listAdd, { country: name })}
          </Text>
        </Pressable>
        {/* The add sheet from the Stitch "Harcama ekle" design (owner, 2026-12-11). */}
        <Sheet
          visible={adding}
          dirty={Boolean(text.trim())}
          title={format(messages.trips.listAdd, { country: name })}
          onClose={() => setAdding(false)}
          actions={
            <SheetActions
              cancelLabel={messages.trips.cancel}
              onCancel={() => setAdding(false)}
              saveLabel={messages.curated.add}
              onSave={() => submit()}
              disabled={!text.trim()}
            />
          }
        >
          <ChoiceGrid
            label={messages.lists.title}
            options={KINDS}
            value={kind}
            onChange={setKind}
            labelOf={(k) => messages.lists.kinds[k]}
            iconOf={(k) => KIND_ICON[k]}
          />
          <TextInput
            value={text}
            onChangeText={setText}
            autoFocus
            placeholder={messages.lists.placeholder[kind]}
            placeholderTextColor={colors.textPlaceholder}
            accessibilityLabel={format(messages.trips.listAdd, { country: name })}
            returnKeyType="done"
            onSubmitEditing={() => void submit()}
            style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
          />
        </Sheet>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  quickGroup: { gap: 6 },
  quickHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  card: { borderRadius: 20, padding: 16, gap: 12 },
  banner: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  bannerIcon: {
    width: 32,
    height: 32,
    borderRadius: nativeRadii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grow: { flex: 1, gap: 2 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 32 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  box: { width: 20, height: 20, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: nativeRadii.full,
    paddingHorizontal: 10,
  },
  form: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    ...nativeTextStyles.bodyMd,
    flex: 1,
    height: 36,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  primary: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 10,
    paddingHorizontal: 14,
  },
  quick: { gap: 6, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  wide: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 10,
  },
  body: nativeTextStyles.bodyMd,
  label: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
});
