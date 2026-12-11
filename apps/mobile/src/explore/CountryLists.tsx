import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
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
import { nativeRadii, nativeTextStyles, nativeWeight } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { stores } from '../repositories';
import { useTheme } from '../theme';
import { ChoiceGrid, Sheet, SheetActions } from '../ui/Sheet';
import { Icon, type IconName } from '../ui/Icon';

/** "Sensō-ji" and "Senso-ji", "Fushimi Inari Taisha" and "Fushimi Inari": the same place. */
function looseSame(a: string, b: string) {
  const plain = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('tr')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  const x = plain(a);
  const y = plain(b);
  return x === y || x.startsWith(`${y} `) || y.startsWith(`${x} `);
}

type PlaceKind = Exclude<ListKind, 'route'>;
const KINDS: readonly PlaceKind[] = ['see', 'eat', 'buy'];
const ICON: Record<PlaceKind, IconName> = { see: 'museum', eat: 'restaurant', buy: 'shopping-bag' };

/**
 * "Listelerin" on a country page (the owner's Stitch Keşfet design, 2026-12-11): each kind in a
 * pale box with its icon and count; open, its items with a round tick and Postcards'
 * suggestions to add with one tap. "Ekle" opens a field above the kinds.
 */
export function CountryLists({ code }: { code: CountryCode }) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { lists, save } = useLists(stores.lists);
  const [open, setOpen] = useState<PlaceKind | undefined>('see');
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<PlaceKind>('see');
  const [text, setText] = useState('');
  const name = getPlaceName(code)?.[locale] ?? code;
  const tint: Record<PlaceKind, { background: string; color: string }> = {
    see: { background: theme.status.visited.chipBackground, color: theme.status.visited.mapStroke },
    eat: {
      background: theme.status.wishlist.chipBackground,
      color: theme.status.wishlist.mapStroke,
    },
    buy: { background: colors.surfaceMuted, color: colors.accentText },
  };
  const add = async (of: PlaceKind, input: { name: string }) => {
    if (!input.name.trim()) return false;
    const now = new Date();
    const list =
      findList(lists, code, of) ?? newList({ id: newId(), countryCode: code, kind: of }, now);
    const result = addItem(list, input, newId(), now);
    return result.ok && (await save(result.list));
  };

  /** Saves the typed item, opens its box and closes the sheet. */
  const submit = async () => {
    if (!(await add(kind, { name: text }))) return;
    setText('');
    setOpen(kind);
    setAdding(false);
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, shadowColor: colors.primary }]}>
      <View style={styles.head}>
        <View style={styles.grow}>
          <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
            {messages.lists.title}
          </Text>
          <Text style={[styles.small, { color: colors.textMuted }]}>
            {format(messages.lists.savedFor, { country: name })}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={format(messages.lists.addTo, { country: name })}
          onPress={() => setAdding(true)}
          style={[styles.addButton, { backgroundColor: colors.surfaceMuted }]}
        >
          <Icon name="add" size={16} color={colors.accentText} />
          <Text style={[styles.label, { color: colors.accentText }]}>{messages.curated.add}</Text>
        </Pressable>
      </View>

      {adding ? (
        // The add sheet from the Stitch "Harcama ekle" design (owner, 2026-12-11).
        <Sheet
          visible
          title={format(messages.lists.addTo, { country: name })}
          dirty={Boolean(text.trim())}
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
            iconOf={(k) => ICON[k]}
          />
          <TextInput
            value={text}
            onChangeText={setText}
            autoFocus
            placeholder={messages.lists.placeholder[kind]}
            placeholderTextColor={colors.textPlaceholder}
            returnKeyType="done"
            onSubmitEditing={() => void submit()}
            style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
          />
        </Sheet>
      ) : null}

      {KINDS.map((k) => {
        const list = findList(lists, code, k);
        const items = list?.items ?? [];
        const shown = open === k;
        const picks =
          getCuratedLists(code)
            .find((c) => c.kind === k)
            ?.items.map((item) => item.name[locale])
            .filter((n) => !items.some((i) => isSameItemName(i.name, n) || looseSame(i.name, n))) ??
          [];
        return (
          <View key={k} style={[styles.box, { backgroundColor: colors.background }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: shown }}
              accessibilityLabel={`${messages.lists.sections[k]}, ${items.length}`}
              onPress={() => setOpen(shown ? undefined : k)}
              style={styles.boxHead}
            >
              <View style={[styles.kindIcon, { backgroundColor: tint[k].background }]}>
                <Icon name={ICON[k]} size={19} color={tint[k].color} />
              </View>
              <Text style={[styles.kindName, { color: colors.accentText }]} numberOfLines={1}>
                {messages.lists.sections[k]}
              </Text>
              <Text
                style={[
                  styles.count,
                  {
                    backgroundColor: colors.surface,
                    color: items.length ? colors.accentText : colors.textMuted,
                  },
                ]}
              >
                {items.length}
              </Text>
              <Icon
                name={shown ? 'expand-less' : 'expand-more'}
                size={18}
                color={colors.textMuted}
              />
            </Pressable>
            {shown ? (
              <View style={[styles.boxBody, { borderTopColor: colors.border }]}>
                {items.map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: item.done }}
                    accessibilityLabel={item.name}
                    onPress={() => list && void save(toggleDone(list, item.id, new Date()))}
                    style={[styles.item, { backgroundColor: colors.surface }]}
                  >
                    <View
                      style={[
                        styles.tick,
                        item.done
                          ? { backgroundColor: theme.status.visited.chipBackground }
                          : {
                              borderWidth: 1,
                              borderColor: colors.border,
                              backgroundColor: colors.background,
                            },
                      ]}
                    >
                      {item.done ? (
                        <Icon name="check" size={14} color={theme.status.visited.mapStroke} />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.body,
                        styles.grow,
                        item.done
                          ? { color: colors.textMuted, textDecorationLine: 'line-through' }
                          : { color: colors.accentText },
                      ]}
                      numberOfLines={1}
                    >
                      {item.name}
                    </Text>
                    <Text
                      style={[
                        styles.small,
                        { color: item.done ? theme.status.visited.mapStroke : colors.textMuted },
                      ]}
                    >
                      {item.done ? messages.lists.done[k] : (item.note ?? '')}
                    </Text>
                  </Pressable>
                ))}
                {picks.length ? (
                  <View style={styles.picks}>
                    <Text style={[styles.small, { color: colors.textMuted }]}>
                      {messages.lists.fromSuggestions}
                    </Text>
                    <View style={styles.chips}>
                      {picks.slice(0, 6).map((pick) => (
                        <Pressable
                          key={pick}
                          accessibilityRole="button"
                          accessibilityLabel={format(messages.curated.addItem, { item: pick })}
                          onPress={() => void add(k, { name: pick })}
                          style={[styles.chip, { backgroundColor: colors.surface }]}
                        >
                          <Icon name="add" size={14} color={colors.accentText} />
                          <Text style={[styles.small, { color: colors.accentText }]}>{pick}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 16,
    gap: 10,
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flex: 1 },
  addButton: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: nativeRadii.sm,
    paddingHorizontal: 12,
  },
  form: { gap: 8 },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: {
    ...nativeTextStyles.bodyMd,
    flex: 1,
    height: 36,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  primary: { height: 36, borderRadius: 10, paddingHorizontal: 14, justifyContent: 'center' },
  box: { borderRadius: 16, padding: 12, gap: 12 },
  boxHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  kindIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kindName: { ...nativeTextStyles.bodyMd, ...nativeWeight('600'), flex: 1 },
  count: {
    ...nativeTextStyles.labelSm,
    minWidth: 24,
    height: 24,
    lineHeight: 24,
    textAlign: 'center',
    borderRadius: 12,
    overflow: 'hidden',
    paddingHorizontal: 6,
  },
  boxBody: { gap: 6, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tick: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  picks: { gap: 6, paddingTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: nativeRadii.full,
    paddingHorizontal: 10,
  },
  title: nativeTextStyles.titleMd,
  body: nativeTextStyles.bodyMd,
  label: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
});
