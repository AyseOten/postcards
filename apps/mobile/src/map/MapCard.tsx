import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';
import {
  getMapShapes,
  getPlaceName,
  MARK_STATUSES,
  type CountryCode,
  type CountryMark,
  type MarkStatus,
} from '@postcards/core';
import { format } from '@postcards/i18n';
import { nativeMinTapSize, nativeRadii, nativeSpacing, nativeTextStyles } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { UndoToast } from './UndoToast';
import { WorldMap, type WorldMapHandle } from './WorldMap';

const CARD_PADDING = nativeSpacing.md - nativeSpacing.xs;
const KINDS = new Map(getMapShapes().map((s) => [s.code, s]));

interface Props {
  byCode: ReadonlyMap<CountryCode, CountryMark>;
  setStatus: (code: CountryCode, status: MarkStatus) => Promise<void>;
  remove: (code: CountryCode) => Promise<void>;
  restore: (code: CountryCode, previous: CountryMark | undefined) => Promise<void>;
  saveFailed: boolean;
}

/**
 * The map card of the Harita tab (the owner's Stitch design for mobile): the map with zoom
 * buttons and the legend, then the selected country with its three statuses, then "Sadece
 * gezdiklerim". A tap on a country only selects it; a status is chosen with a second tap
 * (2026-12-06: "önce sor", after accidental marks on phones). Tapping the chosen status again
 * removes the mark; every change can be undone for five seconds (ADR 0009).
 */
export function MapCard({ byCode, setStatus, remove, restore, saveFailed }: Props) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { width, height } = useWindowDimensions();
  // No fixed size: about square on a phone, never taller than half the screen.
  const mapHeight = Math.round(Math.min(width * 0.85, height * 0.5));
  const map = useRef<WorldMapHandle>(null);
  const [selected, setSelected] = useState<CountryCode>();
  const [beenOnly, setBeenOnly] = useState(false);
  const [undo, setUndo] = useState<{ code: CountryCode; previous?: CountryMark; text: string }>();

  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const statusName: Record<MarkStatus, string> = {
    visited: messages.status.visited,
    lived: messages.status.lived,
    wishlist: messages.status.wishlistShort,
  };

  const choose = async (code: CountryCode, status: MarkStatus) => {
    const previous = byCode.get(code);
    if (previous?.status === status) {
      await remove(code);
      setUndo({ code, previous, text: format(messages.map.removed, { place: name(code) }) });
      return;
    }
    await setStatus(code, status);
    setUndo({
      code,
      previous,
      text: format(messages.map.marked, { place: name(code), status: statusName[status] }),
    });
  };

  const clearUndo = useCallback(() => setUndo(undefined), []);
  const shape = selected ? KINDS.get(selected) : undefined;
  const mark = selected ? byCode.get(selected) : undefined;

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
        <WorldMap
          ref={map}
          theme={theme}
          byCode={byCode}
          selected={selected}
          beenOnly={beenOnly}
          onSelect={setSelected}
          label={messages.map.label}
          // The card's inner width: the page margins and the card padding on each side.
          initialSize={{
            width: width - 2 * (nativeSpacing.marginMobile + CARD_PADDING),
            height: mapHeight,
          }}
        />
        <View style={[styles.zoomGroup, { backgroundColor: colors.surface }]}>
          {button(messages.map.zoomIn, '+', () => map.current?.zoomIn())}
          {button(messages.map.zoomOut, '−', () => map.current?.zoomOut())}
          {button(messages.map.zoomReset, '⌂', () => map.current?.reset())}
        </View>
        <View
          style={[styles.legend, { backgroundColor: colors.surface }]}
          accessibilityLabel={messages.map.legend}
        >
          {MARK_STATUSES.filter((s) => !beenOnly || s !== 'wishlist').map((s) => (
            <View key={s} style={styles.legendItem}>
              <View style={[styles.swatch, { backgroundColor: theme.status[s].mapFill }]} />
              <Text style={[styles.small, { color: colors.text }]}>{statusName[s]}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={[styles.selection, { backgroundColor: colors.background }]}>
        {!selected || !shape ? (
          <Text style={[styles.small, { color: colors.textMuted }]}>{messages.map.hintTouch}</Text>
        ) : shape.kind !== 'markable' ? (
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
              <Text style={[styles.title, { color: colors.accentText }]} accessibilityRole="header">
                {name(selected)}
              </Text>
              <Text
                style={[styles.chip, { color: colors.text, backgroundColor: colors.surfaceMuted }]}
              >
                {mark ? statusName[mark.status] : messages.map.unmarked}
              </Text>
            </View>
            <View style={styles.statuses}>
              {MARK_STATUSES.map((s) => {
                const on = mark?.status === s;
                return (
                  <Pressable
                    key={s}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => void choose(selected, s)}
                    style={[
                      styles.status,
                      {
                        backgroundColor: on ? theme.status[s].chipBackground : colors.surface,
                        borderColor: on ? theme.status[s].mapStroke : colors.border,
                      },
                    ]}
                  >
                    <View style={[styles.swatch, { backgroundColor: theme.status[s].mapFill }]} />
                    <Text
                      style={[styles.label, { color: on ? theme.status[s].chipText : colors.text }]}
                    >
                      {statusName[s]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.small, { color: colors.textMuted }]}>
              {messages.map.panelHint}
            </Text>
          </>
        )}
      </View>

      {saveFailed ? (
        <Text style={[styles.small, { color: colors.dangerText }]} accessibilityRole="alert">
          {messages.map.saveError}
        </Text>
      ) : null}
      {undo ? (
        <UndoToast
          message={undo.text}
          onDone={clearUndo}
          onUndo={() => {
            void restore(undo.code, undo.previous);
            setUndo(undefined);
          }}
        />
      ) : null}

      <View style={styles.footer}>
        <Switch
          value={beenOnly}
          onValueChange={setBeenOnly}
          accessibilityLabel={messages.map.beenOnly}
          trackColor={{ true: theme.status.visited.mapStroke, false: colors.surfaceMuted }}
        />
        <Text style={[styles.label, { color: colors.text }]}>{messages.map.beenOnly}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: nativeRadii.xl,
    padding: nativeSpacing.md - nativeSpacing.xs,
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
  footer: { flexDirection: 'row', alignItems: 'center', gap: nativeSpacing.sm },
});
