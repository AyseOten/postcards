import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatDateRange, newId } from '@postcards/app';
import {
  FLIGHTS_MAX,
  getPlaceName,
  searchMarkable,
  STOP_PLACE_MAX_LENGTH,
  STOPS_MAX,
  TRANSPORT_KINDS,
  tripRoute,
  type Country,
  type CountryCode,
  type Flight,
  type TransportKind,
  type Trip,
  type TripStop,
  GATE_MAX_LENGTH,
  PNR_MAX_LENGTH,
  SEAT_MAX_LENGTH,
  AIRLINES,
  airlineOfFlightNumber,
  searchAirlines,
} from '@postcards/core';
import { flightKm, getAirport, searchAirports, type Airport } from '@postcards/core/airports';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { DateField, DateRangeField } from '../ui/DateField';
import { SearchField } from '../ui/SearchField';
import type { IconName } from '../ui/Icon';
import { ChoiceGrid, Sheet, SheetActions, SheetLabel } from '../ui/Sheet';
import { TimeField } from '../ui/TimeField';
import { showMenu } from '../ui/ActionMenu';

type Editing = { kind: 'stop'; id?: string } | { kind: 'flight'; id?: string } | undefined;

/** How the traveller came, as icon tiles in the stop sheet (2026-12-11). */
const TRANSPORT_ICON: Record<TransportKind, IconName> = {
  flight: 'flight',
  train: 'train',
  car: 'directions-car',
  bus: 'directions-bus',
  boat: 'directions-boat',
  other: 'more-horiz',
};
/**
 * "Rota" on the phone (the owner's Stitch design): stops numbered in order and each dated flight
 * before the stop it arrives at (`tripRoute`, shared with the web). Stops and flights are added,
 * edited, moved and removed here; every removal can be undone.
 */
export function RouteCard({
  trip,
  onChange,
  onRemoved,
  addStop = 0,
}: {
  /** Raised by "+ Durak ekle" elsewhere on the page: the stop form opens here. */
  addStop?: number;
  trip: Trip;
  /** False when the trip could not be saved (the core checks refused it). */
  onChange: (changes: Partial<Trip>) => Promise<boolean>;
  onRemoved: (text: string, undo: () => void) => void;
}) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const [editing, setEditing] = useState<Editing>();
  useEffect(() => {
    if (addStop) setEditing({ kind: 'stop' });
  }, [addStop]);
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const number = new Intl.NumberFormat(locale);
  const route = tripRoute(trip);
  const summary = [
    trip.stops.length ? format(messages.trips.stopsCount, { count: trip.stops.length }) : undefined,
    trip.flights.length
      ? format(messages.trips.flightsCount, { count: trip.flights.length })
      : undefined,
  ]
    .filter(Boolean)
    .join(' · ');

  const moveStop = (index: number, by: -1 | 1) => {
    const stops = [...trip.stops];
    const [stop] = stops.splice(index, 1);
    if (!stop) return;
    stops.splice(index + by, 0, stop);
    void onChange({ stops });
  };
  const stopMenu = (stop: TripStop, index: number) =>
    showMenu(stop.place ?? name(stop.countryCode), undefined, [
      { text: messages.trips.edit, onPress: () => setEditing({ kind: 'stop', id: stop.id }) },
      ...(index > 0 ? [{ text: messages.trips.up, onPress: () => moveStop(index, -1) }] : []),
      ...(index < trip.stops.length - 1
        ? [{ text: messages.trips.down, onPress: () => moveStop(index, 1) }]
        : []),
      {
        text: messages.trips.remove,
        style: 'destructive' as const,
        onPress: () => {
          const before = trip.stops;
          void onChange({ stops: before.filter((s) => s.id !== stop.id) }).then((ok) => {
            if (ok)
              onRemoved(
                format(messages.trips.removedStop, { country: name(stop.countryCode) }),
                () => void onChange({ stops: before }),
              );
          });
        },
      },
      { text: messages.trips.cancel, style: 'cancel' as const },
    ]);
  const flightMenu = (flight: Flight) =>
    showMenu(`${flight.from} → ${flight.to}`, undefined, [
      { text: messages.trips.edit, onPress: () => setEditing({ kind: 'flight', id: flight.id }) },
      {
        text: messages.trips.remove,
        style: 'destructive',
        onPress: () => {
          const before = trip.flights;
          void onChange({ flights: before.filter((f) => f.id !== flight.id) }).then((ok) => {
            if (ok)
              onRemoved(
                format(messages.trips.removedFlight, { route: `${flight.from} → ${flight.to}` }),
                () => void onChange({ flights: before }),
              );
          });
        },
      },
      { text: messages.trips.cancel, style: 'cancel' },
    ]);

  const more = (label: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8}>
      <Text style={[styles.body, { color: colors.textMuted }]} accessible={false}>
        ⋯
      </Text>
    </Pressable>
  );

  return (
    // Collapsible like the other cards (2026-12-10 design); open while a form is in it, and while
    // the trip has no route yet.
    <Card
      title={messages.trips.route}
      summary={summary || undefined}
      collapsible
      initiallyOpen={route.length === 0}
      forceOpen={Boolean(editing)}
    >
      {route.length === 0 && !editing ? (
        <Text style={[styles.body, { color: colors.textMuted }]}>{messages.trips.noRoute}</Text>
      ) : null}
      {route.map((entry) => {
        if (entry.kind === 'flight') {
          const { flight } = entry;
          if (editing?.kind === 'flight' && editing.id === flight.id)
            return (
              <FlightForm
                key={flight.id}
                initial={flight}
                onCancel={() => setEditing(undefined)}
                onSave={(next) =>
                  onChange({ flights: trip.flights.map((f) => (f.id === flight.id ? next : f)) })
                }
                onDone={() => setEditing(undefined)}
              />
            );
          const km = flightKm(flight.from, flight.to);
          const label = [
            `${flight.from} → ${flight.to}`,
            flight.date ? formatDateRange(locale, flight.date) : undefined,
            flight.flightNumber,
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <View key={flight.id} style={styles.row}>
              <View style={[styles.badge, { backgroundColor: colors.surfaceMuted }]}>
                <Text style={[styles.small, { color: colors.accentText }]} accessible={false}>
                  ✈
                </Text>
              </View>
              <View style={styles.text}>
                <Text style={[styles.body, { color: colors.text }]}>{label}</Text>
                <Text style={[styles.small, { color: colors.textMuted }]}>
                  {[
                    flight.airline,
                    flight.departTime && flight.arriveTime
                      ? `${flight.departTime} – ${flight.arriveTime}`
                      : flight.departTime,
                    // As on the web: terminal and gate.
                    flight.terminal
                      ? format(messages.flight.terminalShort, { value: flight.terminal })
                      : undefined,
                    flight.gate
                      ? format(messages.flight.gateShort, { value: flight.gate })
                      : undefined,
                    km
                      ? format(messages.trips.km, { count: number.format(Math.round(km)) })
                      : undefined,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
              {more(format(messages.trips.actions, { item: label }), () => flightMenu(flight))}
            </View>
          );
        }
        const { stop, index } = entry;
        if (editing?.kind === 'stop' && editing.id === stop.id)
          return (
            <StopForm
              key={stop.id}
              initial={stop}
              onCancel={() => setEditing(undefined)}
              onSave={(next) =>
                onChange({ stops: trip.stops.map((s) => (s.id === stop.id ? next : s)) })
              }
              onDone={() => setEditing(undefined)}
            />
          );
        return (
          <View key={stop.id} style={styles.row}>
            <View style={[styles.badge, { backgroundColor: colors.primary }]}>
              <Text style={[styles.small, { color: colors.onPrimary }]}>{index + 1}</Text>
            </View>
            <View style={styles.text}>
              <Text style={[styles.title, { color: colors.accentText }]}>
                {stop.place ?? name(stop.countryCode)}
              </Text>
              <Text style={[styles.small, { color: colors.textMuted }]}>
                {[
                  stop.place ? name(stop.countryCode) : undefined,
                  formatDateRange(locale, stop.arrival, stop.departure),
                  stop.transport ? messages.trips.transports[stop.transport] : undefined,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
            {more(
              format(messages.trips.actions, { item: stop.place ?? name(stop.countryCode) }),
              () => stopMenu(stop, index),
            )}
          </View>
        );
      })}

      {editing?.kind === 'stop' && !editing.id ? (
        <StopForm
          onCancel={() => setEditing(undefined)}
          onSave={(next) => onChange({ stops: [...trip.stops, next] })}
          onDone={() => setEditing(undefined)}
        />
      ) : editing?.kind === 'flight' && !editing.id ? (
        <FlightForm
          onCancel={() => setEditing(undefined)}
          onSave={(next) => onChange({ flights: [...trip.flights, next] })}
          onDone={() => setEditing(undefined)}
        />
      ) : !editing ? (
        <View style={styles.actions}>
          {trip.stops.length < STOPS_MAX ? (
            <Button
              label={`+ ${messages.trips.addStop}`}
              onPress={() => setEditing({ kind: 'stop' })}
            />
          ) : null}
          {trip.flights.length < FLIGHTS_MAX ? (
            <Button
              label={`+ ${messages.trips.addFlight}`}
              kind="text"
              onPress={() => setEditing({ kind: 'flight' })}
            />
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

/** A stop: its country (searched), place, dates and how the traveller came. */
export function StopForm({
  initial,
  onCancel,
  onSave,
  onDone,
}: {
  initial?: TripStop;
  onCancel: () => void;
  onSave: (stop: TripStop) => Promise<boolean>;
  onDone: () => void;
}) {
  const { messages, locale } = useI18n();
  const { colors } = useTheme();
  const [country, setCountry] = useState<CountryCode | undefined>(initial?.countryCode);
  const [place, setPlace] = useState(initial?.place ?? '');
  const [arrival, setArrival] = useState(initial?.arrival);
  const [departure, setDeparture] = useState(initial?.departure);
  const [transport, setTransport] = useState<TransportKind | undefined>(initial?.transport);
  const [error, setError] = useState<string>();
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const submit = async () => {
    if (!country) return;
    if (arrival && departure && departure < arrival) return setError(messages.trips.endBeforeStart);
    const ok = await onSave({
      id: initial?.id ?? newId(),
      countryCode: country,
      ...(place.trim() ? { place: place.trim() } : {}),
      ...(arrival ? { arrival } : {}),
      ...(departure ? { departure } : {}),
      ...(transport ? { transport } : {}),
    });
    if (ok) onDone();
    else setError(messages.trips.saveFailed);
  };
  return (
    <Sheet
      visible
      title={initial ? messages.trips.editStop : messages.trips.addStop}
      dirty={
        country !== initial?.countryCode ||
        place !== (initial?.place ?? '') ||
        arrival !== initial?.arrival ||
        departure !== initial?.departure ||
        transport !== initial?.transport
      }
      onClose={onCancel}
      actions={
        <SheetActions
          cancelLabel={messages.trips.cancel}
          onCancel={onCancel}
          saveLabel={messages.trips.save}
          onSave={() => submit()}
          disabled={!country}
        />
      }
    >
      <SearchField<Country>
        label={messages.trips.country}
        placeholder={messages.trips.countryPlaceholder}
        chosen={country ? name(country) : undefined}
        search={searchMarkable}
        keyOf={(c) => c.code}
        labelOf={(c) => c.name[locale]}
        onChoose={(c) => setCountry(c.code)}
      />
      <TextInput
        value={place}
        onChangeText={setPlace}
        placeholder={messages.trips.placePlaceholder}
        placeholderTextColor={colors.textPlaceholder}
        accessibilityLabel={messages.trips.place}
        maxLength={STOP_PLACE_MAX_LENGTH}
        style={[styles.input, { backgroundColor: colors.background, color: colors.text }]}
      />
      <DateRangeField
        startLabel={messages.trips.arrival}
        endLabel={messages.trips.departure}
        start={arrival}
        end={departure}
        onChange={(range) => {
          setArrival(range.start);
          setDeparture(range.end);
        }}
        clearLabel={messages.trips.clearDate}
      />
      <SheetLabel>{messages.trips.transport}</SheetLabel>
      <ChoiceGrid
        label={messages.trips.transport}
        options={TRANSPORT_KINDS}
        value={transport}
        onChange={(kind) => setTransport(kind === transport ? undefined : kind)}
        labelOf={(kind) => messages.trips.transports[kind]}
        iconOf={(kind) => TRANSPORT_ICON[kind]}
      />
      {error ? (
        <Text style={[styles.small, { color: colors.dangerText }]} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </Sheet>
  );
}

/** A flight: airports (searched), date, number, airline and local times (Phase 3.5 spec §5.6). */
export function FlightForm({
  initial,
  onCancel,
  onSave,
  onDone,
}: {
  initial?: Flight;
  onCancel: () => void;
  onSave: (flight: Flight) => Promise<boolean>;
  onDone: () => void;
}) {
  const { messages } = useI18n();
  const { colors } = useTheme();
  const [from, setFrom] = useState(initial?.from);
  const [to, setTo] = useState(initial?.to);
  const [date, setDate] = useState(initial?.date);
  const [flightNumber, setFlightNumber] = useState(initial?.flightNumber ?? '');
  const [airline, setAirline] = useState(initial?.airline ?? '');
  const [departTime, setDepartTime] = useState(initial?.departTime);
  const [arriveTime, setArriveTime] = useState(initial?.arriveTime);
  const [terminal, setTerminal] = useState(initial?.terminal ?? '');
  const [gate, setGate] = useState(initial?.gate ?? '');
  const [seat, setSeat] = useState(initial?.seat ?? '');
  const [pnr, setPnr] = useState(initial?.pnr ?? '');
  const [error, setError] = useState<string>();
  /** As on the web: a flight from an airport to itself is not saved. */
  const same = Boolean(from && to && from === to);
  const airportLabel = (a: Airport) => `${a.code} · ${a.city} · ${a.name}`;
  const shown = (code?: string) => {
    const airport = code ? getAirport(code) : undefined;
    return airport ? `${airport.code} · ${airport.city}` : code;
  };
  const detected = airline.trim() ? undefined : airlineOfFlightNumber(flightNumber);
  const airlineHits = AIRLINES.some((a) => a.name === airline.trim())
    ? []
    : searchAirlines(airline, 3);
  const input = [styles.input, { backgroundColor: colors.background, color: colors.text }];
  const submit = async () => {
    if (!from || !to || same) return;
    const number = flightNumber.replace(/\s+/g, '').toUpperCase();
    if (number && !/^[A-Z0-9]{1,8}$/.test(number)) return setError(messages.flight.badNumber);
    const seatCode = seat.replace(/\s+/g, '').toUpperCase();
    const pnrCode = pnr.replace(/\s+/g, '').toUpperCase();
    const ok = await onSave({
      ...(initial ?? {}),
      id: initial?.id ?? newId(),
      from,
      to,
      ...(date ? { date } : { date: undefined }),
      ...(number ? { flightNumber: number } : { flightNumber: undefined }),
      // An empty airline is taken from the flight number when we know it (TK → Turkish Airlines).
      ...(airline.trim() || detected
        ? { airline: airline.trim() || detected?.name }
        : { airline: undefined }),
      ...(departTime ? { departTime } : { departTime: undefined }),
      ...(arriveTime ? { arriveTime } : { arriveTime: undefined }),
      ...(terminal.trim() ? { terminal: terminal.trim() } : { terminal: undefined }),
      ...(gate.trim() ? { gate: gate.trim() } : { gate: undefined }),
      ...(seatCode ? { seat: seatCode } : { seat: undefined }),
      ...(pnrCode ? { pnr: pnrCode } : { pnr: undefined }),
    });
    if (ok) onDone();
    else setError(messages.trips.saveFailed);
  };
  return (
    <Sheet
      visible
      title={initial ? messages.trips.edit : messages.trips.addFlight}
      dirty={
        from !== initial?.from ||
        to !== initial?.to ||
        date !== initial?.date ||
        flightNumber !== (initial?.flightNumber ?? '') ||
        airline !== (initial?.airline ?? '') ||
        seat !== (initial?.seat ?? '') ||
        pnr !== (initial?.pnr ?? '')
      }
      onClose={onCancel}
      actions={
        <SheetActions
          cancelLabel={messages.trips.cancel}
          onCancel={onCancel}
          saveLabel={messages.trips.save}
          onSave={() => submit()}
          disabled={!from || !to || same}
        />
      }
    >
      <SearchField<Airport>
        label={messages.trips.from}
        placeholder={messages.trips.airportPlaceholder}
        chosen={shown(from)}
        search={(q) => searchAirports(q)}
        keyOf={(a) => a.code}
        labelOf={airportLabel}
        onChoose={(a) => setFrom(a.code)}
      />
      <SearchField<Airport>
        label={messages.trips.to}
        placeholder={messages.trips.airportPlaceholder}
        chosen={shown(to)}
        search={(q) => searchAirports(q)}
        keyOf={(a) => a.code}
        labelOf={airportLabel}
        onChoose={(a) => setTo(a.code)}
      />
      <DateField
        label={messages.trips.flightDate}
        value={date}
        onChange={setDate}
        clearLabel={messages.trips.clearDate}
      />
      <TextInput
        value={flightNumber}
        onChangeText={setFlightNumber}
        placeholder={messages.trips.flightNumberPlaceholder}
        placeholderTextColor={colors.textPlaceholder}
        accessibilityLabel={messages.trips.flightNumber}
        autoCapitalize="characters"
        style={input}
      />
      <TextInput
        value={airline}
        onChangeText={setAirline}
        placeholder={detected?.name ?? messages.flight.airlinePlaceholder}
        placeholderTextColor={detected ? colors.text : colors.textPlaceholder}
        accessibilityLabel={messages.flight.airline}
        style={input}
      />
      {airlineHits.map((hit) => (
        // Pick a known airline (owner, 2026-12-11); its site shows on the boarding pass.
        <Pressable
          key={hit.code}
          accessibilityRole="button"
          onPress={() => setAirline(hit.name)}
          style={[styles.hit, { borderColor: colors.border }]}
        >
          <Text style={[styles.hitCode, { color: colors.textMuted }]}>{hit.code}</Text>
          <Text style={[styles.hitName, { color: colors.text }]}>{hit.name}</Text>
        </Pressable>
      ))}
      <View style={styles.times}>
        <TextInput
          value={terminal}
          onChangeText={setTerminal}
          maxLength={GATE_MAX_LENGTH}
          placeholder={messages.flight.terminal}
          placeholderTextColor={colors.textPlaceholder}
          accessibilityLabel={messages.flight.terminal}
          style={[...input, styles.half]}
        />
        <TextInput
          value={gate}
          onChangeText={setGate}
          maxLength={GATE_MAX_LENGTH}
          placeholder={messages.flight.gate}
          placeholderTextColor={colors.textPlaceholder}
          accessibilityLabel={messages.flight.gate}
          style={[...input, styles.half]}
        />
      </View>
      <View style={styles.times}>
        <TextInput
          value={seat}
          onChangeText={setSeat}
          maxLength={SEAT_MAX_LENGTH}
          placeholder={messages.flight.seat}
          placeholderTextColor={colors.textPlaceholder}
          accessibilityLabel={messages.flight.seat}
          autoCapitalize="characters"
          style={[...input, styles.half]}
        />
        <TextInput
          value={pnr}
          onChangeText={(v) => setPnr(v.replace(/[^A-Za-z0-9]/g, ''))}
          maxLength={PNR_MAX_LENGTH}
          placeholder={messages.flight.pnr}
          placeholderTextColor={colors.textPlaceholder}
          accessibilityLabel={messages.flight.pnr}
          autoCapitalize="characters"
          autoCorrect={false}
          style={[...input, styles.half]}
        />
      </View>
      {same ? (
        <Text style={[styles.small, { color: colors.dangerText }]} accessibilityRole="alert">
          {messages.trips.sameAirport}
        </Text>
      ) : null}
      <View style={styles.times}>
        <TimeField label={messages.flight.departTime} value={departTime} onChange={setDepartTime} />
        <TimeField label={messages.flight.arriveTime} value={arriveTime} onChange={setArriveTime} />
      </View>
      <Text style={[styles.small, { color: colors.textMuted }]}>{messages.flight.localTimes}</Text>
      {error ? (
        <Text style={[styles.small, { color: colors.dangerText }]} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  hit: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  hitCode: { ...nativeTextStyles.labelMd, width: 24 },
  hitName: nativeTextStyles.bodyMd,
  row: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.sm + nativeSpacing.xs },
  badge: {
    width: nativeSpacing.lg + nativeSpacing.xs,
    height: nativeSpacing.lg + nativeSpacing.xs,
    borderRadius: nativeRadii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: nativeSpacing.xs / 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: nativeSpacing.sm },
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
  half: { flex: 1 },
  times: { flexDirection: 'row', gap: nativeSpacing.sm },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: nativeSpacing.sm },
  title: nativeTextStyles.titleMd,
  label: nativeTextStyles.labelMd,
  body: nativeTextStyles.bodyMd,
  small: nativeTextStyles.labelSm,
});
