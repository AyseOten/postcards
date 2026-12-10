import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {
  editPostcard,
  getPlaceName,
  newPostcard,
  POSTCARD_COMPANION_MAX_LENGTH,
  POSTCARD_COMPANIONS_MAX,
  POSTCARD_PLACES_MAX_LENGTH,
  POSTCARD_TEXT_MAX_LENGTH,
  type CountryCode,
  type Postcard,
  type PostcardError,
  type PostcardInput,
} from '@postcards/core';
import { newId } from '@postcards/app';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { showMenu } from '../ui/ActionMenu';

/**
 * "Anılar" on the phone's trip page (the owner's Stitch design; memories are written in trips,
 * 2026-12-10): the trip's memories by date, "Anı ekle" (not on an upcoming trip), and each
 * memory's ⋯ to edit or delete it. A new memory keeps this trip (`tripId`).
 */
export function MemoriesCard({
  tripId,
  countries,
  start,
  upcoming,
  memories,
  initiallyAdding,
  onSave,
  onRemove,
  embedded,
}: {
  /**
   * Inside a stop's card (2026-12-10 design): "Bu duraktaki anılar" with the count, and "+ Anı
   * ekle" across the bottom, instead of a card of its own.
   */
  embedded?: boolean;
  tripId: string;
  countries: readonly CountryCode[];
  start: string | undefined;
  upcoming: boolean;
  memories: readonly Postcard[];
  initiallyAdding: boolean;
  onSave: (postcard: Postcard) => Promise<boolean>;
  onRemove: (postcard: Postcard) => void;
}) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const canAdd = !upcoming && countries.length > 0;
  const [adding, setAdding] = useState(initiallyAdding && canAdd);
  const [editing, setEditing] = useState<string>();
  const [country, setCountry] = useState<CountryCode | undefined>(countries[0]);
  const chosen = country && countries.includes(country) ? country : countries[0];
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const when = (date?: string) =>
    date && date.length >= 7
      ? new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
          new Date(`${date.slice(0, 7)}-01T00:00:00Z`),
        )
      : (date ?? messages.memories.undated);

  const menu = (memory: Postcard) =>
    showMenu(when(memory.date), undefined, [
      { text: messages.memories.edit, onPress: () => setEditing(memory.id) },
      { text: messages.memories.remove, style: 'destructive', onPress: () => onRemove(memory) },
      { text: messages.trips.cancel, style: 'cancel' },
    ]);

  const body = (
    <>
      {adding && chosen ? (
        <View style={styles.form}>
          {countries.length > 1 ? (
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {messages.trips.memoryCountry}
            </Text>
          ) : null}
          {countries.length > 1 ? (
            <View style={styles.chips}>
              {countries.map((code) => (
                <Pressable
                  key={code}
                  accessibilityRole="button"
                  accessibilityState={{ selected: code === chosen }}
                  onPress={() => setCountry(code)}
                  style={[
                    styles.chip,
                    { backgroundColor: code === chosen ? colors.primary : colors.background },
                  ]}
                >
                  <Text
                    style={[
                      styles.small,
                      { color: code === chosen ? colors.onPrimary : colors.text },
                    ]}
                  >
                    {name(code)}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <MemoryForm
            title={messages.memories.formTitle}
            initial={{ text: '', ...(start ? { date: start.slice(0, 7) } : {}) }}
            onCancel={() => setAdding(false)}
            onSubmit={async (input) => {
              const result = newPostcard(newId(), chosen, input, new Date(), tripId);
              if (!result.ok) return result.errors;
              if (!(await onSave(result.postcard))) return ['save-failed'];
              setAdding(false);
              return undefined;
            }}
          />
        </View>
      ) : null}

      {memories.length === 0 && !adding ? (
        // As on the web: a dated trip invites a memory (or waits for the trip to start).
        start ? (
          <View style={styles.empty}>
            <Text style={[styles.label, { color: colors.text }]}>
              {upcoming ? messages.trips.memoriesUpcoming : messages.trips.memoriesInvite}
            </Text>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {upcoming ? messages.trips.memoriesUpcomingText : messages.trips.memoriesInviteText}
            </Text>
          </View>
        ) : (
          <Text style={[styles.body, { color: colors.textMuted }]}>
            {messages.trips.memoriesEmpty}
          </Text>
        )
      ) : null}

      {[...memories].reverse().map((memory) =>
        editing === memory.id ? (
          <MemoryForm
            key={memory.id}
            title={messages.memories.editTitle}
            initial={{
              text: memory.text,
              ...(memory.date ? { date: memory.date } : {}),
              ...(memory.companions ? { companions: memory.companions.join(', ') } : {}),
              ...(memory.places ? { places: memory.places } : {}),
            }}
            onCancel={() => setEditing(undefined)}
            onSubmit={async (input) => {
              const result = editPostcard(memory, input, new Date());
              if (!result.ok) return result.errors;
              if (!(await onSave(result.postcard))) return ['save-failed'];
              setEditing(undefined);
              return undefined;
            }}
          />
        ) : (
          <View key={memory.id} style={[styles.memory, { backgroundColor: colors.background }]}>
            <View style={styles.memoryTop}>
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {[when(memory.date), memory.places ?? name(memory.countryCode)].join(' · ')}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={format(messages.memories.actions, {
                  memory: when(memory.date),
                })}
                onPress={() => menu(memory)}
                hitSlop={8}
              >
                <Text style={[styles.body, { color: colors.textMuted }]} accessible={false}>
                  ⋯
                </Text>
              </Pressable>
            </View>
            <Text style={[styles.body, { color: colors.text }]}>{memory.text}</Text>
            {memory.companions?.length ? (
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {messages.memories.with}: {memory.companions.join(', ')}
              </Text>
            ) : null}
          </View>
        ),
      )}
    </>
  );
  const add =
    canAdd && !adding ? (
      <Button label={`+ ${messages.memories.add}`} kind="primary" onPress={() => setAdding(true)} />
    ) : undefined;
  if (embedded)
    return (
      <View style={[styles.embedded, { borderTopColor: colors.border }]}>
        <View style={styles.embeddedHead}>
          <Text style={[styles.label, { color: colors.accentText }]} accessibilityRole="header">
            {messages.trips.stopMemories}
          </Text>
          {memories.length ? (
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {format(messages.trips.memoriesCount, { count: memories.length })}
            </Text>
          ) : null}
        </View>
        {body}
        {add}
      </View>
    );
  return (
    <Card
      title={messages.trips.memories}
      summary={
        memories.length
          ? `${format(messages.trips.memoriesCount, { count: memories.length })} · ${messages.trips.memoriesHint}`
          : messages.trips.memoriesHint
      }
      right={add}
    >
      {body}
    </Card>
  );
}

type FormError = PostcardError | 'save-failed';

/** The memory form: when (month and year), the text, who was there and where. */
function MemoryForm({
  title,
  initial,
  onCancel,
  onSubmit,
}: {
  title: string;
  initial: { text: string; date?: string; companions?: string; places?: string };
  onCancel: () => void;
  onSubmit: (input: PostcardInput) => Promise<readonly FormError[] | undefined>;
}) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const [text, setText] = useState(initial.text);
  const [date, setDate] = useState(initial.date);
  const [companions, setCompanions] = useState(initial.companions ?? '');
  const [places, setPlaces] = useState(initial.places ?? '');
  const [picking, setPicking] = useState(false);
  const [errors, setErrors] = useState<readonly FormError[]>([]);
  const monthLabel =
    date && date.length >= 7
      ? new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
          new Date(`${date.slice(0, 7)}-01T00:00:00Z`),
        )
      : (date ?? messages.memories.noYear);
  const message = (error: FormError) => {
    switch (error) {
      case 'text-too-long':
        return format(messages.memories.textTooLong, { max: POSTCARD_TEXT_MAX_LENGTH });
      case 'future-date':
        return messages.memories.futureDate;
      case 'places-too-long':
        return format(messages.memories.placesTooLong, { max: POSTCARD_PLACES_MAX_LENGTH });
      case 'too-many-companions':
      case 'companion-too-long':
      case 'invalid-companions':
        return format(messages.memories.companionsError, {
          max: POSTCARD_COMPANIONS_MAX,
          length: POSTCARD_COMPANION_MAX_LENGTH,
        });
      default:
        return messages.memories.saveFailed;
    }
  };
  const input = [styles.input, { backgroundColor: colors.background, color: colors.text }];

  return (
    <View style={styles.form} accessibilityLabel={title}>
      <Text style={[styles.label, { color: colors.accentText }]} accessibilityRole="header">
        {title}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${messages.memories.when}: ${monthLabel}`}
        onPress={() => setPicking((v) => !v)}
        style={input}
      >
        <Text style={[styles.body, { color: colors.text }]}>
          {messages.memories.when}: {monthLabel}
        </Text>
      </Pressable>
      {picking ? (
        <DateTimePicker
          locale={locale}
          value={date ? new Date(`${date.slice(0, 7)}-15T12:00:00`) : new Date()}
          mode="date"
          maximumDate={new Date()}
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(event, picked) => {
            if (Platform.OS !== 'ios') setPicking(false);
            if (event.type === 'set' && picked) {
              setDate(`${picked.getFullYear()}-${String(picked.getMonth() + 1).padStart(2, '0')}`);
            }
          }}
        />
      ) : null}
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={messages.memories.textPlaceholder}
        placeholderTextColor={colors.textPlaceholder}
        accessibilityLabel={messages.memories.text}
        multiline
        style={[...input, styles.multiline]}
      />
      <TextInput
        value={companions}
        onChangeText={setCompanions}
        placeholder={messages.memories.companionsPlaceholder}
        placeholderTextColor={colors.textPlaceholder}
        accessibilityLabel={messages.memories.companions}
        style={input}
      />
      <TextInput
        value={places}
        onChangeText={setPlaces}
        placeholder={messages.memories.placesPlaceholder}
        placeholderTextColor={colors.textPlaceholder}
        accessibilityLabel={messages.memories.places}
        style={input}
      />
      {errors.length ? (
        <Text style={[styles.small, { color: colors.dangerText }]} accessibilityRole="alert">
          {message(errors[0] as FormError)}
        </Text>
      ) : null}
      <View style={styles.buttons}>
        <Button label={messages.memories.cancel} onPress={onCancel} />
        <Button
          label={messages.memories.save}
          kind="primary"
          disabled={!text.trim()}
          onPress={() =>
            onSubmit({
              text,
              ...(date ? { date } : {}),
              ...(companions.trim() ? { companions } : {}),
              ...(places.trim() ? { places } : {}),
            }).then((result) => setErrors(result ?? []))
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: nativeSpacing.sm },
  embedded: {
    gap: nativeSpacing.sm,
    paddingTop: nativeSpacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  embeddedHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  empty: { gap: nativeSpacing.xs / 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.xs + nativeSpacing.xs / 2 },
  chip: {
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    justifyContent: 'center',
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
  },
  input: {
    ...nativeTextStyles.bodyMd,
    minHeight: nativeMinTapSize,
    justifyContent: 'center',
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
  },
  multiline: {
    minHeight: nativeMinTapSize * 2.5,
    paddingTop: nativeSpacing.sm,
    textAlignVertical: 'top',
  },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpacing.sm },
  memory: {
    borderRadius: nativeRadii.lg,
    padding: nativeSpacing.sm + nativeSpacing.xs,
    gap: nativeSpacing.xs,
  },
  memoryTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: nativeTextStyles.titleMd,
  body: nativeTextStyles.bodyMd,
  small: nativeTextStyles.labelSm,
});
