import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { getStampShape, isRareCountry, type CountryCode } from '@postcards/core';
import {
  nativeRadii,
  nativeSpacing,
  nativeTextStyles,
  STAMP_INKS,
  type StampInkKey,
  nativeWeight,
} from '@postcards/tokens';
import { StatusIcon } from '../StatusIcon';
import { useTheme } from '../theme';

function hashCode(code: string): number {
  let hash = 0;
  for (const char of code) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return hash;
}

/** The stamp's ink, the same for a country every time, as on the web (ADR 0025). */
export function stampInk(code: string): StampInkKey {
  return STAMP_INKS[(hashCode(code) * 7 + code.charCodeAt(1)) % STAMP_INKS.length] ?? 'sky';
}

/**
 * A passport stamp on the phone (Phase 1 spec §5.5, ADR 0025; the owner's Stitch passport):
 * a pastel paper with a perforated edge in one ink, the country's outline, the name, wavy lines
 * and a round postmark with the first-visit year. Rare countries get a thin gold edge; a country
 * not been to yet is a faded grey stamp. The top line uses the name in capitals: the phone's
 * engine has no Intl.DisplayNames for the web's native names.
 */
export function Stamp({
  code,
  name,
  year,
  lived = false,
  state = 'visited',
  size = 104,
}: {
  code: CountryCode;
  name: string;
  year?: number;
  lived?: boolean;
  state?: 'visited' | 'unvisited';
  /** Width in points; the stamp is a little taller than wide. */
  size?: number;
}) {
  const theme = useTheme();
  const { colors } = theme;
  const ink =
    state === 'visited'
      ? theme.stamp[stampInk(code)]
      : { paper: colors.surfaceMuted, ink: colors.textMuted };
  const shape = getStampShape(code);
  const rare = state === 'visited' && isRareCountry(code);
  const scale = size / 104;

  return (
    <View
      style={[
        styles.stamp,
        {
          width: size,
          height: size * 1.25,
          backgroundColor: ink.paper,
          borderColor: rare ? colors.rareEdge : ink.ink,
          opacity: state === 'visited' ? 1 : 0.7,
        },
      ]}
      accessible={false}
    >
      <View style={[styles.inner, { borderColor: ink.ink }]}>
        <Text style={[styles.top, { color: ink.ink, fontSize: 8 * scale }]} numberOfLines={1}>
          {name.toLocaleUpperCase('tr')}
        </Text>
        <View style={styles.picture}>
          {shape ? (
            <Svg
              width="80%"
              height="100%"
              viewBox={shape.viewBox}
              preserveAspectRatio="xMidYMid meet"
            >
              <Path
                d={shape.d}
                fill="none"
                stroke={ink.ink}
                strokeWidth={1.4}
                vectorEffect="non-scaling-stroke"
              />
            </Svg>
          ) : (
            <Text style={[styles.code, { color: ink.ink, fontSize: 18 * scale }]}>{code}</Text>
          )}
        </View>
        <Text style={[styles.waves, { color: ink.ink, fontSize: 8 * scale }]}>〰〰〰〰</Text>
        <Text style={[styles.name, { color: ink.ink, fontSize: 9 * scale }]} numberOfLines={1}>
          {name.toLocaleUpperCase('tr')}
        </Text>
      </View>
      {state === 'visited' ? (
        <View
          style={[
            styles.postmark,
            {
              borderColor: ink.ink,
              width: 30 * scale,
              height: 30 * scale,
              borderRadius: 15 * scale,
            },
          ]}
        >
          {lived ? <StatusIcon status="lived" color={ink.ink} size={9 * scale} /> : null}
          <Text style={[styles.mark, { color: ink.ink, fontSize: 7.5 * scale }]}>
            {year ?? code}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stamp: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: nativeRadii.sm,
    padding: nativeSpacing.xs,
  },
  inner: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 2,
    paddingHorizontal: 4,
    paddingVertical: 3,
    alignItems: 'center',
  },
  top: {
    ...nativeTextStyles.labelSm,
    ...nativeWeight('700'),
    alignSelf: 'flex-start',
    maxWidth: '70%',
  },
  picture: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center' },
  code: { ...nativeWeight('800') },
  waves: { letterSpacing: -1, opacity: 0.6 },
  name: { ...nativeTextStyles.labelSm, ...nativeWeight('700') },
  postmark: {
    position: 'absolute',
    top: 4,
    right: 4,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-12deg' }],
  },
  mark: { ...nativeWeight('700') },
});
