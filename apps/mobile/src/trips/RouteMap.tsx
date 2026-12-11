import { memo, useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { getMapShapes, getPlaceName, type CountryCode, type Trip } from '@postcards/core';
import { flightKm, tripRouteMap } from '@postcards/core/airports';
import { format } from '@postcards/i18n';
import { nativeRadii, nativeSpacing, nativeTextStyles, nativeWeight } from '@postcards/tokens';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';

const SHAPES = getMapShapes();

/** The world under the route: drawn again only when the trip's countries or the theme change. */
const Land = memo(function Land({
  countries,
  unit,
  land,
  border,
  trip,
}: {
  countries: string;
  unit: number;
  land: string;
  border: string;
  trip: string;
}) {
  const inTrip = new Set(countries.split(','));
  return (
    <G>
      {SHAPES.map((shape) => (
        <Path
          key={`${shape.kind}-${shape.code}`}
          d={shape.d}
          fill={inTrip.has(shape.code) ? trip : land}
          fillOpacity={inTrip.has(shape.code) ? 0.35 : 1}
          stroke={border}
          strokeWidth={unit * 0.12}
          strokeLinejoin="round"
        />
      ))}
    </G>
  );
});

/**
 * The small route map on a trip's page (Phase 3 spec §5.5), as on the web: the world map cropped
 * to the route, the trip's countries filled, flights as arcs, ground legs dashed and the stops
 * numbered. Not interactive; the route card below holds the details. Hidden when nothing can be
 * placed.
 */
export function RouteMap({
  trip,
  cover,
}: {
  trip: Trip;
  /**
   * The trip page's cover (2026-12-10 design): full width, this tall, no corners; the page's sheet
   * overlaps its bottom, so the distance pill sits higher.
   */
  cover?: { height: number; overlap: number };
}) {
  const { messages, locale } = useI18n();
  const theme = useTheme();
  const { colors } = theme;
  const { width: windowWidth } = useWindowDimensions();
  // The frame takes the box's shape, so a full-screen map shows the whole route (2026-12-11).
  const ratio = cover ? windowWidth / Math.max(cover.height, 1) : 16 / 9;
  const map = useMemo(() => tripRouteMap(trip, ratio), [trip, ratio]);
  if (!map) return null;

  const countries = [...new Set<CountryCode>(trip.stops.map((s) => s.countryCode))];
  const name = (code: CountryCode) => getPlaceName(code)?.[locale] ?? code;
  const route = [
    ...trip.stops.map((s) => name(s.countryCode)),
    ...(trip.stops.length === 0 ? map.flights.map((f) => `${f.from}–${f.to}`) : []),
  ].join(' → ');
  const u = map.unit;
  // Airports close together (Narita and Haneda) share one label: "NRT · HND".
  const labels: { x: number; y: number; text: string }[] = [];
  for (const airport of map.airports) {
    const near = labels.find((l) => Math.hypot(l.x - airport.x, l.y - airport.y) < u * 6);
    if (near) near.text = `${near.text} · ${airport.code}`;
    else labels.push({ x: airport.x, y: airport.y, text: airport.code });
  }
  // "IST → NRT · 8.981 km" under the map, from the first flight.
  const first = trip.flights[0];
  const firstKm = first ? flightKm(first.from, first.to) : undefined;
  const caption = first
    ? [
        `${first.from} → ${first.to}`,
        firstKm !== undefined
          ? format(messages.trips.km, { count: firstKm.toLocaleString(locale) })
          : undefined,
      ]
        .filter(Boolean)
        .join(' · ')
    : undefined;

  return (
    <View
      style={[
        cover ? { height: cover.height } : [styles.figure, { borderColor: colors.border }],
        { backgroundColor: colors.mapOcean, overflow: 'hidden' },
      ]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={format(messages.trips.routeMap, { route })}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={map.viewBox}
        preserveAspectRatio="xMidYMid slice"
        testID="route-map"
      >
        <Land
          countries={countries.join(',')}
          unit={u}
          land={colors.mapLand}
          border={colors.mapLandBorder}
          trip={theme.status.visited.mapFill}
        />
        {map.legs.map((leg, i) => (
          <Line
            key={`leg-${i}`}
            x1={leg.x1}
            y1={leg.y1}
            x2={leg.x2}
            y2={leg.y2}
            stroke={colors.textMuted}
            strokeWidth={u * 0.45}
            strokeDasharray={[u * 1.2, u]}
            strokeLinecap="round"
          />
        ))}
        {map.flights.map((flight) => (
          <Path
            key={flight.id}
            d={flight.d}
            fill="none"
            stroke={colors.primary}
            strokeWidth={u * 0.5}
            strokeLinecap="round"
          />
        ))}
        {map.airports.map((airport) => (
          <Circle
            key={airport.code}
            cx={airport.x}
            cy={airport.y}
            r={u * 0.8}
            fill={colors.primary}
          />
        ))}
        {map.stops.map((stop) => (
          <G key={`${stop.code}-${stop.n}`}>
            <Circle
              cx={stop.x}
              cy={stop.y}
              r={u * 2}
              fill={theme.status.visited.mapFill}
              stroke={colors.surface}
              strokeWidth={u * 0.4}
            />
            <SvgText
              x={stop.x}
              y={stop.y + u * 0.8}
              fontSize={u * 2.2}
              fontWeight="700"
              textAnchor="middle"
              fill={colors.onPrimary}
            >
              {String(stop.n)}
            </SvgText>
          </G>
        ))}
        {/* Airport codes last, so stops never cover them. */}
        {labels.map((label) =>
          // A halo first, then the code on it (react-native-svg has no paint-order).
          [true, false].map((halo) => (
            <SvgText
              key={`${label.text}-${halo ? 'halo' : 'text'}`}
              x={label.x}
              y={label.y - u * 2.6}
              fontSize={u * 2.4}
              fontWeight="700"
              textAnchor="middle"
              fill={halo ? colors.surface : colors.text}
              {...(halo
                ? { stroke: colors.surface, strokeWidth: u * 0.5, strokeLinejoin: 'round' as const }
                : {})}
            >
              {label.text}
            </SvgText>
          )),
        )}
      </Svg>
      {caption ? (
        <Text
          style={[
            styles.caption,
            { backgroundColor: colors.surface, color: colors.text },
            cover ? { bottom: cover.overlap + nativeSpacing.sm + nativeSpacing.xs } : null,
          ]}
          accessible={false}
        >
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  figure: {
    aspectRatio: 16 / 9,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: nativeRadii.xl,
  },
  caption: {
    ...nativeTextStyles.labelSm,
    position: 'absolute',
    bottom: nativeSpacing.sm,
    ...nativeWeight('700'),
    borderRadius: nativeRadii.sm,
    overflow: 'hidden',
    paddingHorizontal: nativeSpacing.sm + nativeSpacing.xs / 2,
    paddingVertical: nativeSpacing.xs / 2,
    start: nativeSpacing.md,
  },
});
