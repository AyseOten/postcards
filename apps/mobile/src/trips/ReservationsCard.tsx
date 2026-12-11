import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { formatDateRange, newId } from '@postcards/app';
import {
  daysBetween,
  getPlaceName,
  localDay,
  RESERVATION_ADDRESS_MAX_LENGTH,
  RESERVATION_CONFIRMATION_MAX_LENGTH,
  RESERVATION_KINDS,
  RESERVATION_NAME_MAX_LENGTH,
  RESERVATIONS_MAX,
  type Reservation,
  type ReservationKind,
  type Flight,
  type TripStop,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { DateField, DateRangeField } from '../ui/DateField';
import { TimeField } from '../ui/TimeField';
import { showMenu } from '../ui/ActionMenu';

/** The address in Google Maps, the free link (no API, no key), as on the web. */
const mapsUrl = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

/**
 * "Rezervasyonlar" on the phone (Phase 3.5 spec §5.3, the owner's Stitch design): hotels, cars,
 * trains and activities with their dates, the confirmation code to copy, the free cancellation
 * countdown and the address in Maps. They never go into any share.
 */
export function ReservationsCard({
  reservations,
  stops,
  flights = [],
  onChange,
  onRemoved,
}: {
  reservations: readonly Reservation[];
  stops: readonly TripStop[];
  /** The trip's flights, shown as boarding passes as on the web (edited in Rota). */
  flights?: readonly Flight[];
  /** False when the trip could not be saved (e.g. check-out before check-in). */
  onChange: (reservations: Reservation[]) => Promise<boolean>;
  onRemoved: (before: Reservation[], name: string) => void;
}) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const t = messages.reservations;
  const [editing, setEditing] = useState<string | 'new'>();
  const [copied, setCopied] = useState<string>();
  const today = localDay(new Date());
  const shortDate = (date: string) =>
    new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
      new Date(`${date}T00:00:00Z`),
    );
  const when = (date?: string, time?: string) =>
    [date ? shortDate(date) : undefined, time].filter(Boolean).join(' ');

  const menu = (r: Reservation) =>
    showMenu(r.name, undefined, [
      { text: messages.trips.edit, onPress: () => setEditing(r.id) },
      {
        text: messages.trips.remove,
        style: 'destructive',
        onPress: () => {
          const before = [...reservations];
          void onChange(reservations.filter((x) => x.id !== r.id)).then((ok) => {
            if (ok) onRemoved(before, r.name);
          });
        },
      },
      { text: messages.trips.cancel, style: 'cancel' },
    ]);

  return (
    <Card
      icon="bookings"
      title={t.title}
      collapsible
      summary={
        reservations.length
          ? [
              format(messages.trips.reservationsCount, { count: reservations.length }),
              reservations[0]?.name,
            ]
              .filter(Boolean)
              .join(' · ')
          : t.empty
      }
    >
      {flights
        .filter((f) => f.date)
        .map((f) => (
          <View
            key={f.id}
            style={[styles.pass, { backgroundColor: colors.background }]}
            accessible
            accessibilityLabel={[`${f.from} → ${f.to}`, f.departTime, f.arriveTime, f.flightNumber]
              .filter(Boolean)
              .join(', ')}
          >
            <View>
              <Text style={[styles.passCode, { color: colors.accentText }]}>{f.from}</Text>
              {f.departTime ? (
                <Text style={[styles.small, { color: colors.textMuted }]}>{f.departTime}</Text>
              ) : null}
            </View>
            <Text style={[styles.passPlane, { color: theme.status.wishlist.mapStroke }]}>✈</Text>
            <View>
              <Text style={[styles.passCode, { color: colors.accentText }]}>{f.to}</Text>
              {f.arriveTime ? (
                <Text style={[styles.small, { color: colors.textMuted }]}>{f.arriveTime}</Text>
              ) : null}
            </View>
            <Text style={[styles.passMeta, { color: colors.text }]}>
              {[f.flightNumber, f.date ? formatDateRange(locale, f.date) : undefined]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        ))}
      {reservations.map((r) =>
        editing === r.id ? (
          <ReservationForm
            key={r.id}
            title={t.editTitle}
            initial={r}
            stops={stops}
            onCancel={() => setEditing(undefined)}
            onSave={(next) => onChange(reservations.map((x) => (x.id === r.id ? next : x)))}
            onDone={() => setEditing(undefined)}
          />
        ) : (
          <View key={r.id} style={[styles.item, { backgroundColor: colors.background }]}>
            <View style={styles.top}>
              <View style={styles.text}>
                <Text style={[styles.small, { color: colors.textMuted }]}>{t.kinds[r.kind]}</Text>
                <Text style={[styles.title, { color: colors.accentText }]}>{r.name}</Text>
                {r.checkIn || r.checkOut ? (
                  <Text style={[styles.small, { color: colors.textMuted }]}>
                    {[
                      r.checkIn
                        ? format(t.checkInAt, { when: when(r.checkIn, r.checkInTime) })
                        : undefined,
                      r.checkOut
                        ? format(t.checkOutAt, { when: when(r.checkOut, r.checkOutTime) })
                        : undefined,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={format(messages.trips.actions, { item: r.name })}
                onPress={() => menu(r)}
                hitSlop={8}
              >
                <Text style={[styles.body, { color: colors.textMuted }]} accessible={false}>
                  ⋯
                </Text>
              </Pressable>
            </View>
            {r.confirmation ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={format(t.copyCode, { code: r.confirmation })}
                onPress={() =>
                  void Clipboard.setStringAsync(r.confirmation ?? '').then(() => setCopied(r.id))
                }
                style={[styles.code, { backgroundColor: colors.surface }]}
              >
                <Text style={[styles.label, { color: colors.accentText }]}>
                  {copied === r.id ? t.copied : `${r.confirmation} ⧉`}
                </Text>
              </Pressable>
            ) : null}
            {r.address ? (
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`${t.openInMaps}: ${r.address}`}
                onPress={() => void Linking.openURL(mapsUrl(r.address ?? ''))}
              >
                <Text style={[styles.small, { color: colors.accentText }]}>{r.address} ↗</Text>
              </Pressable>
            ) : null}
            {r.cancelBy ? (
              <Text
                style={[
                  styles.chip,
                  {
                    backgroundColor: theme.status.wishlist.chipBackground,
                    color: theme.status.wishlist.chipText,
                  },
                ]}
              >
                {r.cancelBy < today
                  ? format(t.cancelPassed, { date: shortDate(r.cancelBy) })
                  : `${format(t.cancelBy, { date: shortDate(r.cancelBy) })} · ${format(t.daysLeft, {
                      count: daysBetween(today, r.cancelBy),
                    })}`}
              </Text>
            ) : null}
          </View>
        ),
      )}
      {editing === 'new' ? (
        <ReservationForm
          title={t.add}
          stops={stops}
          onCancel={() => setEditing(undefined)}
          onSave={(next) => onChange([...reservations, next])}
          onDone={() => setEditing(undefined)}
        />
      ) : reservations.length < RESERVATIONS_MAX ? (
        <View style={styles.row}>
          <Button label={t.addButton} onPress={() => setEditing('new')} />
        </View>
      ) : null}
      <Text style={[styles.small, { color: colors.textMuted }]}>{t.privateNote}</Text>
    </Card>
  );
}

/** A reservation's fields; the dates with the phone's picker. */
function ReservationForm({
  title,
  initial,
  stops,
  onCancel,
  onSave,
  onDone,
}: {
  title: string;
  initial?: Reservation;
  stops: readonly TripStop[];
  onCancel: () => void;
  onSave: (reservation: Reservation) => Promise<boolean>;
  onDone: () => void;
}) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const t = messages.reservations;
  const [kind, setKind] = useState<ReservationKind>(initial?.kind ?? 'hotel');
  const [name, setName] = useState(initial?.name ?? '');
  const [stopId, setStopId] = useState(initial?.stopId);
  const [checkIn, setCheckIn] = useState(initial?.checkIn);
  const [checkOut, setCheckOut] = useState(initial?.checkOut);
  const [checkInTime, setCheckInTime] = useState(initial?.checkInTime);
  const [checkOutTime, setCheckOutTime] = useState(initial?.checkOutTime);
  const [address, setAddress] = useState(initial?.address ?? '');
  const [confirmation, setConfirmation] = useState(initial?.confirmation ?? '');
  const [cancelBy, setCancelBy] = useState(initial?.cancelBy);
  const [failed, setFailed] = useState(false);
  const input = [styles.input, { backgroundColor: colors.background, color: colors.text }];
  const hotel = kind === 'hotel';
  const chip = (on: boolean) => [
    styles.choice,
    { backgroundColor: on ? colors.primary : colors.background },
  ];
  const chipText = (on: boolean) => [styles.small, { color: on ? colors.onPrimary : colors.text }];

  const submit = async () => {
    const clean = name.trim();
    if (!clean) return;
    const next: Reservation = {
      id: initial?.id ?? newId(),
      kind,
      name: clean,
      ...(stopId ? { stopId } : {}),
      ...(checkIn ? { checkIn } : {}),
      ...(checkInTime ? { checkInTime } : {}),
      ...(checkOut ? { checkOut } : {}),
      ...(checkOutTime ? { checkOutTime } : {}),
      ...(address.trim() ? { address: address.trim() } : {}),
      ...(confirmation.trim() ? { confirmation: confirmation.trim() } : {}),
      ...(cancelBy ? { cancelBy } : {}),
      ...(initial?.note ? { note: initial.note } : {}),
    };
    if (await onSave(next)) onDone();
    else setFailed(true);
  };

  return (
    <View style={styles.form} accessibilityLabel={title}>
      <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.chips} accessibilityLabel={t.kind}>
        {RESERVATION_KINDS.map((k) => (
          <Pressable
            key={k}
            accessibilityRole="button"
            accessibilityState={{ selected: k === kind }}
            onPress={() => setKind(k)}
            style={chip(k === kind)}
          >
            <Text style={chipText(k === kind)}>{t.kinds[k]}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder={t.namePlaceholder}
        placeholderTextColor={colors.textPlaceholder}
        accessibilityLabel={t.name}
        maxLength={RESERVATION_NAME_MAX_LENGTH}
        style={input}
      />
      {hotel && stops.length ? (
        <View style={styles.chips} accessibilityLabel={t.stop}>
          {stops.map((stop) => (
            <Pressable
              key={stop.id}
              accessibilityRole="button"
              accessibilityState={{ selected: stop.id === stopId }}
              onPress={() => setStopId(stop.id === stopId ? undefined : stop.id)}
              style={chip(stop.id === stopId)}
            >
              <Text style={chipText(stop.id === stopId)}>
                {stop.place ?? getPlaceName(stop.countryCode)?.[locale] ?? stop.countryCode}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <DateRangeField
        startLabel={hotel ? t.checkIn : t.start}
        endLabel={hotel ? t.checkOut : t.end}
        start={checkIn}
        end={checkOut}
        onChange={(range) => {
          setCheckIn(range.start);
          setCheckOut(range.end);
        }}
        clearLabel={messages.trips.clearDate}
      />
      <View style={styles.times}>
        <TimeField
          label={`${hotel ? t.checkIn : t.start} · ${t.time}`}
          value={checkInTime}
          onChange={setCheckInTime}
        />
        <TimeField
          label={`${hotel ? t.checkOut : t.end} · ${t.time}`}
          value={checkOutTime}
          onChange={setCheckOutTime}
        />
      </View>
      <TextInput
        value={address}
        onChangeText={setAddress}
        placeholder={t.address}
        placeholderTextColor={colors.textPlaceholder}
        accessibilityLabel={t.address}
        maxLength={RESERVATION_ADDRESS_MAX_LENGTH}
        style={input}
      />
      <TextInput
        value={confirmation}
        onChangeText={setConfirmation}
        placeholder={t.confirmation}
        placeholderTextColor={colors.textPlaceholder}
        accessibilityLabel={t.confirmation}
        maxLength={RESERVATION_CONFIRMATION_MAX_LENGTH}
        autoCapitalize="characters"
        style={input}
      />
      <DateField
        label={t.cancelByLabel}
        value={cancelBy}
        onChange={setCancelBy}
        clearLabel={messages.trips.clearDate}
      />
      {failed ? (
        <Text style={[styles.small, { color: colors.dangerText }]} accessibilityRole="alert">
          {t.invalid}
        </Text>
      ) : null}
      <View style={styles.buttons}>
        <Button label={messages.trips.cancel} onPress={onCancel} />
        <Button
          label={messages.trips.save}
          kind="primary"
          disabled={!name.trim()}
          onPress={() => submit()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pass: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.md,
    borderRadius: nativeRadii.lg,
    padding: nativeSpacing.sm + nativeSpacing.xs,
  },
  passCode: { ...nativeTextStyles.titleMd, fontWeight: '800' },
  passPlane: nativeTextStyles.titleMd,
  passMeta: { ...nativeTextStyles.labelSm, flex: 1, textAlign: 'right' },
  item: {
    borderRadius: nativeRadii.lg,
    padding: nativeSpacing.sm + nativeSpacing.xs,
    gap: nativeSpacing.xs + nativeSpacing.xs / 2,
  },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: nativeSpacing.sm },
  text: { flex: 1, gap: nativeSpacing.xs / 2 },
  code: {
    alignSelf: 'flex-start',
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    justifyContent: 'center',
    borderRadius: nativeRadii.base,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
  },
  chip: {
    ...nativeTextStyles.labelSm,
    alignSelf: 'flex-start',
    borderRadius: nativeRadii.base,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
    paddingVertical: nativeSpacing.xs,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row' },
  times: { flexDirection: 'row', gap: nativeSpacing.sm },
  form: { gap: nativeSpacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.xs + nativeSpacing.xs / 2 },
  choice: {
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    justifyContent: 'center',
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
  },
  input: {
    ...nativeTextStyles.bodyMd,
    minHeight: nativeMinTapSize,
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
  },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpacing.sm },
  title: nativeTextStyles.titleMd,
  label: nativeTextStyles.labelMd,
  body: nativeTextStyles.bodyMd,
  small: nativeTextStyles.labelSm,
});
