import { useEffect, useState, type RefObject } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Link } from 'expo-router';
import {
  flagEmoji,
  getMapShapes,
  getMarkable,
  getPlaceName,
  isSchengen,
  MARK_STATUSES,
  type CountryCode,
  type CountryMark,
  type MarkStatus,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { StatusIcon } from '../StatusIcon';
import { useStatusNames } from './useMarking';
import { storage } from '../repositories';
import { Icon } from '../ui/Icon';
import { WorldMap, type MapGesture, type WorldMapHandle } from './WorldMap';
import { GlobeMap, type GlobeGesture, type GlobeMapHandle } from './GlobeMap';

/** Thin, so the map gets the room (2026-12-10: "haritaya çok yer kalması gerek"). */
/** Set once the map's first-visit tip was closed or a country was chosen. */
const TIP_KEY = 'postcards.tips.mapTap.v1';
const tipSeen = () => {
  try {
    return storage.getItem(TIP_KEY) === '1';
  } catch {
    return true;
  }
};
const markTipSeen = () => {
  try {
    storage.setItem(TIP_KEY, '1');
  } catch {
    // The tip may show again; nothing else depends on it.
  }
};

const CARD_PADDING = nativeSpacing.xs + nativeSpacing.xs / 2;
const KINDS = new Map(getMapShapes().map((s) => [s.code, s]));

interface Props {
  byCode: ReadonlyMap<CountryCode, CountryMark>;
  selected: CountryCode | undefined;
  onSelect: (code: CountryCode | undefined) => void;
  /** A status for a country; the chosen one again removes the mark (see `useMarking`). */
  onChoose: (code: CountryCode, status: MarkStatus) => void;
  saveFailed: boolean;
  /** Lets the list move the map (continents, search results). */
  mapRef: RefObject<WorldMapHandle | null>;
  /** The fingers on the map, made by the page so its scrolling waits for them. */
  gesture: MapGesture;
  /** The list's status filter: only these countries are coloured on the map. */
  only?: MarkStatus;
  /** "Düz" or "Küre" (2026-12-11), kept by the page. */
  mode: MapMode;
  onMode: (mode: MapMode) => void;
  globeRef: RefObject<GlobeMapHandle | null>;
  globeGesture: GlobeGesture;
}

export type MapMode = 'flat' | 'globe';

/**
 * The map card of the Harita tab (the owner's Stitch design for mobile): the map with zoom
 * buttons and the legend, then the selected country with its three statuses, then "Sadece
 * gezdiklerim". A tap on a country only selects it; a status is chosen with a second tap
 * (2026-12-06: "önce sor", after accidental marks on phones). Tapping the chosen status again
 * removes the mark (2026-12-11: no "Geri al" bar on the map, the owner found it busy).
 */
export function MapCard({
  byCode,
  selected,
  onSelect,
  onChoose,
  saveFailed,
  mapRef: map,
  gesture,
  only,
  mode,
  onMode,
  globeRef,
  globeGesture,
}: Props) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { width, height } = useWindowDimensions();
  // No fixed size: about square on a phone, never taller than 55% of the screen.
  const mapHeight = Math.round(Math.min(width * 0.95, height * 0.55));
  const [beenOnly, setBeenOnly] = useState(false);
  const [tip, setTip] = useState(() => !tipSeen());
  const closeTip = () => {
    setTip(false);
    markTipSeen();
  };
  // Choosing a country is the lesson learned: the tip goes for good.
  if (tip && selected) closeTip();

  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const statusName = useStatusNames();
  const shape = selected ? KINDS.get(selected) : undefined;
  const mark = selected ? byCode.get(selected) : undefined;
  const continent = selected ? getMarkable(selected)?.continent : undefined;
  const [touched, setTouched] = useState(false);
  /**
   * Every choice closes the card after a short moment to see it (2026-12-11, the owner: "1-2
   * sn'de gitsin", "yıl seçmeden gitmiyor").
   */
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(() => {
      setClosing(false);
      onSelect(undefined);
    }, 700);
    return () => clearTimeout(timer);
  }, [closing, onSelect]);
  useEffect(() => setClosing(false), [selected]);
  const choose = (code: CountryCode, status: MarkStatus) => {
    onChoose(code, status);
    // Every choice closes the card after a moment; the year waits for later (owner, 2026-12-11:
    // "yıl seçmeden gitmiyor"). Tapping the country again shows the year row.
    setClosing(true);
  };

  const button = (label: string, glyph: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.zoom, { backgroundColor: colors.surface }]}
    >
      <Text style={[styles.zoomText, { color: colors.accentText }]} accessible={false}>
        {glyph}
      </Text>
    </Pressable>
  );

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <View style={[styles.map, { height: mapHeight, backgroundColor: colors.mapOcean }]}>
        {mode === 'globe' ? (
          <GlobeMap
            ref={globeRef}
            gesture={globeGesture}
            theme={theme}
            byCode={byCode}
            selected={selected}
            beenOnly={beenOnly}
            {...(only ? { only } : {})}
            label={messages.map.globeLabel}
            initialSize={{
              width: width - 2 * (nativeSpacing.marginMobile + CARD_PADDING),
              height: mapHeight,
            }}
          />
        ) : (
          <WorldMap
            ref={map}
            gesture={gesture}
            theme={theme}
            byCode={byCode}
            selected={selected}
            beenOnly={beenOnly}
            only={only}
            onSelect={(code) => {
              // The first-step banner goes as soon as the map is touched (2026-12-11, the owner).
              setTouched(true);
              if (tip) closeTip();
              onSelect(code);
            }}
            label={messages.map.label}
            // The card's inner width: the page margins and the card padding on each side.
            initialSize={{
              width: width - 2 * (nativeSpacing.marginMobile + CARD_PADDING),
              height: mapHeight,
            }}
          />
        )}
        <View style={[styles.zoomGroup, { backgroundColor: colors.surface }]}>
          {/* The globe only turns (owner, 2026-12-11): it keeps just "Başa dön". */}
          {mode === 'flat' ? (
            <>
              {button(messages.map.zoomIn, '+', () => map.current?.zoomIn())}
              {button(messages.map.zoomOut, '−', () => map.current?.zoomOut())}
            </>
          ) : null}
          {button(messages.map.zoomReset, '⌂', () =>
            mode === 'globe' ? globeRef.current?.reset() : map.current?.reset(),
          )}
        </View>
        {/* "Düz | Küre", as on the web (2026-12-11). */}
        <View
          style={[styles.modes, { backgroundColor: colors.surface }]}
          accessibilityRole="radiogroup"
        >
          {(['flat', 'globe'] as const).map((m) => {
            const on = m === mode;
            return (
              <Pressable
                key={m}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => onMode(m)}
                hitSlop={4}
                style={[styles.mode, on ? { backgroundColor: colors.primary } : null]}
              >
                <Text style={[styles.small, { color: on ? colors.onPrimary : colors.text }]}>
                  {m === 'flat' ? messages.map.viewFlat : messages.map.viewGlobe}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {/* First visit only: how the map works, then never again (2026-12-10, like an intro). */}
        {byCode.size === 0 && !touched ? (
          // Until the first mark (SPEC.md §5.16), as on the web: a friendly first step.
          <View style={[styles.tip, { backgroundColor: colors.primary }]} accessibilityRole="text">
            <Text style={[styles.label, styles.tipText, { color: colors.onPrimary }]}>
              {messages.map.emptyTitle} · {messages.map.emptyTouch}
            </Text>
          </View>
        ) : tip ? (
          <View style={[styles.tip, { backgroundColor: colors.primary }]} accessibilityRole="alert">
            <Text style={[styles.label, styles.tipText, { color: colors.onPrimary }]}>
              {messages.map.hintTouch}
            </Text>
            <Pressable accessibilityRole="button" onPress={closeTip} hitSlop={8}>
              <Text style={[styles.label, { color: colors.onPrimary }]}>{messages.map.close}</Text>
            </Pressable>
          </View>
        ) : null}
        <View
          style={[styles.legend, { backgroundColor: colors.surface }]}
          accessibilityLabel={messages.map.legend}
        >
          {MARK_STATUSES.filter(
            (s) => (!beenOnly || s !== 'wishlist') && (!only || s === only),
          ).map((s) => (
            <View key={s} style={styles.legendItem}>
              <View style={[styles.swatch, { backgroundColor: theme.status[s].mapFill }]} />
              <Text style={[styles.small, { color: colors.text }]}>{statusName[s]}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* "Sadece gördüklerim" as a checkbox under the map (owner, 2026-12-11: on the map it
          looked like a legend). */}
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: beenOnly }}
        accessibilityLabel={messages.map.beenOnly}
        onPress={() => setBeenOnly((v) => !v)}
        style={styles.beenOnly}
      >
        <View
          style={[
            styles.box,
            beenOnly
              ? { backgroundColor: colors.primary, borderColor: colors.primary }
              : { borderColor: colors.controlBorder },
          ]}
        >
          {beenOnly ? <Icon name="check" size={14} color={colors.onPrimary} /> : null}
        </View>
        <Text style={[styles.small, { color: colors.text }]}>{messages.map.beenOnly}</Text>
      </Pressable>

      {selected && shape ? (
        <View style={[styles.selection, { backgroundColor: colors.background }]}>
          {shape.kind !== 'markable' ? (
            <Text style={[styles.body, { color: colors.text }]}>
              {shape.kind === 'territory' && shape.belongsTo
                ? format(messages.map.territory, {
                    place: name(shape.code),
                    owner: name(shape.belongsTo),
                  })
                : format(messages.map.disputed, { place: name(shape.code) })}
            </Text>
          ) : (
            <>
              <View style={styles.selectedHead}>
                <Text
                  style={[styles.title, { color: colors.accentText }]}
                  accessibilityRole="header"
                >
                  {flagEmoji(selected) ? `${flagEmoji(selected)} ` : ''}
                  {name(selected)}
                </Text>
                <Text
                  style={[
                    styles.chip,
                    { color: colors.text, backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  {mark ? statusName[mark.status] : messages.map.unmarked}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={messages.map.closeCard}
                  onPress={() => onSelect(undefined)}
                  hitSlop={8}
                  style={styles.close}
                >
                  <Text style={[styles.label, { color: colors.textMuted }]}>✕</Text>
                </Pressable>
              </View>
              {/* The continent and Schengen, as in the web's country detail. */}
              <View style={styles.meta}>
                {continent ? (
                  <Text style={[styles.small, { color: colors.textMuted }]}>
                    {messages.continents[continent]}
                  </Text>
                ) : null}
                {isSchengen(selected) ? (
                  <Text
                    style={[
                      styles.small,
                      styles.metaChip,
                      { color: colors.text, backgroundColor: colors.surfaceMuted },
                    ]}
                  >
                    {messages.detail.schengen}
                  </Text>
                ) : null}
              </View>
              <View style={styles.statuses}>
                {MARK_STATUSES.map((s) => {
                  const on = mark?.status === s;
                  return (
                    <Pressable
                      key={s}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      onPress={() => choose(selected, s)}
                      style={[
                        styles.status,
                        {
                          backgroundColor: on ? theme.status[s].chipBackground : colors.surface,
                          borderColor: on ? theme.status[s].mapStroke : colors.border,
                        },
                      ]}
                    >
                      <StatusIcon
                        status={s}
                        color={on ? theme.status[s].chipText : theme.status[s].mapStroke}
                        size={nativeTextStyles.bodyMd.fontSize}
                      />
                      <Text
                        style={[
                          styles.label,
                          { color: on ? theme.status[s].chipText : colors.text },
                        ]}
                      >
                        {statusName[s]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {/* No year here for now (owner, 2026-12-11): the card closes right after a
                  choice, so a year row would feel missed. "Bu yıl" and the country page keep it. */}
              {/* As on the web's country card: the country's own page in Keşfet. */}
              <Link href={`/country/${selected}`} asChild>
                <Pressable accessibilityRole="link" style={styles.pageLink}>
                  <Text style={[styles.label, { color: colors.accentText }]}>
                    {messages.countryPage.open} ›
                  </Text>
                </Pressable>
              </Link>
            </>
          )}
        </View>
      ) : null}

      {saveFailed ? (
        <Text style={[styles.small, { color: colors.dangerText }]} accessibilityRole="alert">
          {messages.map.saveError}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  close: {
    marginStart: 'auto',
    minWidth: nativeMinTapSize - nativeSpacing.sm,
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageLink: { minHeight: nativeMinTapSize, justifyContent: 'center', alignSelf: 'flex-start' },
  card: {
    borderRadius: nativeRadii.xl,
    padding: CARD_PADDING,
    gap: nativeSpacing.sm,
  },
  map: { borderRadius: nativeRadii.lg, overflow: 'hidden' },
  zoomGroup: {
    position: 'absolute',
    top: nativeSpacing.sm,
    end: nativeSpacing.sm,
    borderRadius: nativeRadii.base,
    padding: nativeSpacing.xs / 2,
    gap: nativeSpacing.xs / 2,
  },
  zoom: {
    width: nativeMinTapSize - nativeSpacing.sm,
    height: nativeMinTapSize - nativeSpacing.sm,
    borderRadius: nativeRadii.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomText: nativeTextStyles.headlineSm,
  legend: {
    position: 'absolute',
    bottom: nativeSpacing.sm,
    start: nativeSpacing.sm,
    flexDirection: 'row',
    gap: nativeSpacing.sm,
    borderRadius: nativeRadii.base,
    paddingHorizontal: nativeSpacing.sm,
    paddingVertical: nativeSpacing.xs,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.xs },
  swatch: { width: nativeSpacing.sm, height: nativeSpacing.sm, borderRadius: nativeRadii.full },
  selection: {
    borderRadius: nativeRadii.lg,
    padding: nativeSpacing.sm + nativeSpacing.xs,
    gap: nativeSpacing.sm,
  },
  selectedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
    flexWrap: 'wrap',
  },
  title: nativeTextStyles.titleMd,
  chip: {
    ...nativeTextStyles.labelSm,
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm,
    paddingVertical: nativeSpacing.xs / 2,
    overflow: 'hidden',
  },
  statuses: { flexDirection: 'row', gap: nativeSpacing.sm },
  status: {
    flex: 1,
    minHeight: nativeMinTapSize,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: nativeSpacing.xs,
    borderRadius: nativeRadii.md,
    borderWidth: 1,
    paddingHorizontal: nativeSpacing.xs,
  },
  label: nativeTextStyles.labelMd,
  small: nativeTextStyles.labelSm,
  body: nativeTextStyles.bodyMd,
  tip: {
    position: 'absolute',
    bottom: nativeSpacing.xl + nativeSpacing.md,
    start: nativeSpacing.sm,
    end: nativeSpacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
    borderRadius: nativeRadii.md,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
    paddingVertical: nativeSpacing.sm,
  },
  tipText: { flex: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.sm },
  metaChip: {
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm,
    paddingVertical: nativeSpacing.xs / 2,
    overflow: 'hidden',
  },
  yearRow: { gap: nativeSpacing.xs },
  years: { gap: nativeSpacing.xs },
  year: {
    borderRadius: nativeRadii.full,
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs,
    minHeight: nativeMinTapSize - nativeSpacing.sm,
    justifyContent: 'center',
  },
  modes: {
    position: 'absolute',
    bottom: nativeSpacing.sm,
    end: nativeSpacing.sm,
    flexDirection: 'row',
    padding: 3,
    gap: 2,
    borderRadius: nativeRadii.full,
  },
  mode: {
    minHeight: 28,
    justifyContent: 'center',
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
    borderRadius: nativeRadii.full,
  },
  beenOnly: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: nativeSpacing.sm,
    paddingHorizontal: nativeSpacing.sm,
  },
  box: {
    width: 20,
    height: 20,
    borderRadius: nativeRadii.sm + 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
