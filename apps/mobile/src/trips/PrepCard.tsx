import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { newId } from '@postcards/app';
import {
  CHECKLIST_CATEGORIES,
  CHECKLIST_MAX,
  CHECKLIST_TEXT_MAX_LENGTH,
  checklistProgress,
  copyChecklist,
  localDay,
  SUGGESTED_CHECKLIST,
  type ChecklistCategory,
  type ChecklistItem,
  type Trip,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { DateField } from '../ui/DateField';

/**
 * "Hazırlık" on the phone (Phase 3.5 spec §5.2, the owner's Stitch design): progress in the
 * header, the items by group, a suggested list to start from, the user's own items, a due date
 * and note per item, and copying another trip's list. It never says a visa is valid.
 */
export function PrepCard({
  items,
  otherTrips,
  onChange,
  onRemoved,
}: {
  items: readonly ChecklistItem[];
  otherTrips: readonly Trip[];
  onChange: (items: ChecklistItem[]) => Promise<boolean>;
  onRemoved: (before: ChecklistItem[], text: string) => void;
}) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const t = messages.prep;
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState('');
  const [category, setCategory] = useState<ChecklistCategory>('other');
  const [editing, setEditing] = useState<string>();
  const today = localDay(new Date());
  const progress = checklistProgress(items);
  const sources = otherTrips.filter((trip) => trip.checklist?.length);
  const save = (next: ChecklistItem[]) => onChange(next.slice(0, CHECKLIST_MAX));
  const shortDate = (date: string) =>
    new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
      new Date(`${date}T00:00:00Z`),
    );
  const share = progress.total ? progress.done / progress.total : 0;

  const add = async () => {
    const clean = text.trim();
    if (!clean || [...clean].length > CHECKLIST_TEXT_MAX_LENGTH) return;
    if (await save([...items, { id: newId(), text: clean, done: false, category }])) {
      setText('');
      setAdding(false);
    }
  };
  const menu = (item: ChecklistItem) =>
    Alert.alert(item.text, undefined, [
      { text: messages.trips.edit, onPress: () => setEditing(item.id) },
      {
        text: messages.trips.remove,
        style: 'destructive',
        onPress: () => {
          const before = [...items];
          void save(items.filter((i) => i.id !== item.id)).then((ok) => {
            if (ok) onRemoved(before, item.text);
          });
        },
      },
      { text: messages.trips.cancel, style: 'cancel' },
    ]);
  const copyFrom = () =>
    Alert.alert(t.copy, undefined, [
      ...sources.slice(0, 4).map((trip) => ({
        text: trip.title,
        onPress: () => void save([...items, ...copyChecklist(trip.checklist ?? [], newId)]),
      })),
      { text: messages.trips.cancel, style: 'cancel' as const },
    ]);

  return (
    <Card
      title={t.title}
      collapsible
      summary={progress.total ? format(t.progress, progress) : t.empty}
    >
      {progress.total ? (
        <View style={[styles.bar, { backgroundColor: colors.surfaceMuted }]}>
          <View
            style={[
              styles.barFill,
              {
                backgroundColor: theme.status.visited.mapStroke,
                width: `${Math.round(share * 100)}%`,
              },
            ]}
          />
        </View>
      ) : null}

      {CHECKLIST_CATEGORIES.map((group) => {
        const groupItems = items.filter((i) => i.category === group);
        if (!groupItems.length) return null;
        return (
          <View key={group} style={[styles.group, { backgroundColor: colors.background }]}>
            <Text style={[styles.small, { color: colors.textMuted }]}>{t.categories[group]}</Text>
            {groupItems.map((item) => {
              const late = !item.done && item.due !== undefined && item.due < today;
              return editing === item.id ? (
                <ItemEditor
                  key={item.id}
                  item={item}
                  onCancel={() => setEditing(undefined)}
                  onSave={(next) =>
                    void save(items.map((i) => (i.id === item.id ? next : i))).then((ok) => {
                      if (ok) setEditing(undefined);
                    })
                  }
                />
              ) : (
                <View key={item.id} style={styles.row}>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: item.done }}
                    accessibilityLabel={item.text}
                    onPress={() =>
                      void save(items.map((i) => (i.id === item.id ? { ...i, done: !i.done } : i)))
                    }
                    style={styles.check}
                  >
                    <View
                      style={[
                        styles.box,
                        {
                          borderColor: item.done
                            ? theme.status.visited.mapStroke
                            : colors.controlBorder,
                          backgroundColor: item.done
                            ? theme.status.visited.mapStroke
                            : colors.surface,
                        },
                      ]}
                    >
                      {item.done ? (
                        <Text style={[styles.small, { color: colors.onSecondary }]}>✓</Text>
                      ) : null}
                    </View>
                    <View style={styles.text}>
                      <Text
                        style={[
                          styles.body,
                          { color: item.done ? colors.textMuted : colors.text },
                          item.done && styles.done,
                        ]}
                      >
                        {item.text}
                      </Text>
                      {item.due || item.note ? (
                        <Text
                          style={[
                            styles.small,
                            { color: late ? colors.dangerText : colors.textMuted },
                          ]}
                        >
                          {[
                            item.due ? format(t.dueOn, { date: shortDate(item.due) }) : undefined,
                            item.note,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={format(t.edit, { item: item.text })}
                    onPress={() => menu(item)}
                    hitSlop={8}
                  >
                    <Text style={[styles.body, { color: colors.textMuted }]} accessible={false}>
                      ⋯
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        );
      })}

      {adding ? (
        <View style={styles.form}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={t.placeholder}
            placeholderTextColor={colors.textPlaceholder}
            accessibilityLabel={t.itemLabel}
            autoFocus
            maxLength={CHECKLIST_TEXT_MAX_LENGTH}
            onSubmitEditing={() => void add()}
            style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
          />
          <View style={styles.chips} accessibilityLabel={t.categoryLabel}>
            {CHECKLIST_CATEGORIES.map((group) => (
              <Pressable
                key={group}
                accessibilityRole="button"
                accessibilityState={{ selected: group === category }}
                onPress={() => setCategory(group)}
                style={[
                  styles.chip,
                  { backgroundColor: group === category ? colors.primary : colors.background },
                ]}
              >
                <Text
                  style={[
                    styles.small,
                    { color: group === category ? colors.onPrimary : colors.text },
                  ]}
                >
                  {t.categories[group]}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.buttons}>
            <Button label={messages.trips.cancel} onPress={() => setAdding(false)} />
            <Button
              label={t.add}
              kind="primary"
              disabled={!text.trim()}
              onPress={() => void add()}
            />
          </View>
        </View>
      ) : (
        <View style={styles.actions}>
          {items.length === 0 ? (
            <Button
              label={t.addSuggested}
              kind="primary"
              onPress={() =>
                void save(
                  SUGGESTED_CHECKLIST.map(({ key, category: group }) => ({
                    id: newId(),
                    text: t.suggested[key as keyof typeof t.suggested],
                    done: false,
                    category: group,
                  })),
                )
              }
            />
          ) : null}
          {items.length < CHECKLIST_MAX ? (
            <Button label={t.addItem} onPress={() => setAdding(true)} />
          ) : null}
          {sources.length ? <Button label={t.copy} kind="text" onPress={copyFrom} /> : null}
        </View>
      )}
      <Text style={[styles.small, { color: colors.textMuted }]}>{t.visaNote}</Text>
    </Card>
  );
}

/** An item's due date and note (2026-12-09). */
function ItemEditor({
  item,
  onCancel,
  onSave,
}: {
  item: ChecklistItem;
  onCancel: () => void;
  onSave: (item: ChecklistItem) => void;
}) {
  const { messages } = useI18n();
  const { colors } = useTheme();
  const t = messages.prep;
  const [text, setText] = useState(item.text);
  const [due, setDue] = useState(item.due);
  const [note, setNote] = useState(item.note ?? '');
  const input = [styles.input, { backgroundColor: colors.background, color: colors.text }];
  return (
    <View style={styles.form} accessibilityLabel={format(t.editTitle, { item: item.text })}>
      <TextInput
        value={text}
        onChangeText={setText}
        accessibilityLabel={t.itemName}
        style={input}
      />
      <DateField
        label={t.dueLabel}
        value={due}
        onChange={setDue}
        clearLabel={messages.trips.clearDate}
      />
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder={t.notePlaceholder}
        placeholderTextColor={colors.textPlaceholder}
        accessibilityLabel={t.noteLabel}
        style={input}
      />
      <View style={styles.buttons}>
        <Button label={messages.trips.cancel} onPress={onCancel} />
        <Button
          label={messages.trips.save}
          kind="primary"
          disabled={!text.trim()}
          onPress={() => {
            const { due: _due, note: _note, ...rest } = item;
            void _due;
            void _note;
            onSave({
              ...rest,
              text: text.trim(),
              ...(due ? { due } : {}),
              ...(note.trim() ? { note: note.trim() } : {}),
            });
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: nativeSpacing.xs * 1.5, borderRadius: nativeRadii.full, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: nativeRadii.full },
  group: {
    borderRadius: nativeRadii.md,
    padding: nativeSpacing.sm + nativeSpacing.xs,
    gap: nativeSpacing.xs,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.sm },
  check: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
    minHeight: nativeMinTapSize,
  },
  box: {
    width: nativeSpacing.md + nativeSpacing.xs,
    height: nativeSpacing.md + nativeSpacing.xs,
    borderRadius: nativeRadii.sm,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: nativeSpacing.xs / 2 },
  done: { textDecorationLine: 'line-through' },
  form: { gap: nativeSpacing.sm },
  input: {
    ...nativeTextStyles.bodyMd,
    minHeight: nativeMinTapSize,
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.xs + nativeSpacing.xs / 2 },
  chip: {
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    justifyContent: 'center',
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
  },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.sm },
  body: nativeTextStyles.bodyMd,
  small: nativeTextStyles.labelSm,
});
