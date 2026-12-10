import {
  memo,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type Ref,
} from 'react';
import { PanResponder, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import {
  getMapDots,
  getMapFrame,
  getMapLabels,
  getMapShapes,
  getMapViewBox,
  type CountryCode,
  type MapBox,
  type CountryMark,
} from '@postcards/core';
import {
  fitView,
  homeView,
  panBy,
  toViewBox,
  zoomAt,
  type View as MapView,
} from '@postcards/core/map-view';
import type { Theme } from '@postcards/tokens';

const WORLD = getMapViewBox();
const FRAME = getMapFrame();
const SHAPES = getMapShapes();
const DOTS = getMapDots();
/** The start view on a phone is centred on Türkiye (SPEC.md §3), as on the web. */
const HOME_FOCUS = getMapLabels().find((l) => l.code === 'TR') ?? {
  x: WORLD.width / 2,
  y: WORLD.height / 2,
};
/** Movement (pt) after which a touch is a drag, not a tap (SPEC.md §5.1). */
const TAP_SLOP = 8;
const BUTTON_ZOOM = 1.6;

export interface WorldMapHandle {
  zoomIn(): void;
  zoomOut(): void;
  reset(): void;
  /** Shows a part of the map: a continent, or a country found in the list (2026-12-09). */
  focus(box: MapBox): void;
}

interface Props {
  theme: Theme;
  byCode: ReadonlyMap<CountryCode, CountryMark>;
  selected: CountryCode | undefined;
  /** "Sadece gezdiklerim": wishlist countries are drawn as unmarked. */
  beenOnly: boolean;
  onSelect: (code: CountryCode) => void;
  /** Accessible name of the map (i18n). */
  label: string;
  /** The size to draw at before the first layout (then the measured one is used). */
  initialSize: { width: number; height: number };
  /** Lets the zoom buttons drive the map. */
  ref?: Ref<WorldMapHandle>;
}

/**
 * The world map on the phone (Phase 6 spec §5): the same paths as the web from packages/core,
 * drawn with react-native-svg. One finger pans, two fingers zoom, a tap selects a country; the
 * zoom limits and the start view are the web's (`@postcards/core/map-view`).
 */
export function WorldMap({
  theme,
  byCode,
  selected,
  beenOnly,
  onSelect,
  label,
  initialSize,
  ref,
}: Props) {
  const [measured, setSize] = useState<{ width: number; height: number }>();
  const size = measured ?? initialSize;
  const box = size.width / size.height;
  const [view, setView] = useState<MapView>();
  const current = view ?? homeView(WORLD, box, HOME_FOCUS);

  // The latest values for the gesture handlers, which are created once.
  const live = useRef({ view: current, box, size });
  live.current = { view: current, box, size };

  // Where the map is on screen, to turn the fingers' page positions into map positions.
  const container = useRef<ComponentRef<typeof View>>(null);
  const origin = useRef({ x: 0, y: 0 });
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) setSize({ width, height });
    container.current?.measureInWindow((x, y) => (origin.current = { x, y }));
  }, []);

  useImperativeHandle(ref, () => {
    const zoomBy = (factor: number) => {
      const { view: v, box: b } = live.current;
      if (!v) return;
      setView(zoomAt(v, WORLD, b, factor, { x: v.x + v.width / 2, y: v.y + v.height / 2 }));
    };
    return {
      zoomIn: () => zoomBy(BUTTON_ZOOM),
      zoomOut: () => zoomBy(1 / BUTTON_ZOOM),
      reset: () => setView(undefined),
      focus: (target: MapBox) => setView(fitView(target, WORLD, live.current.box)),
    };
  }, []);

  const gesture = useRef<{ start: MapView; distance?: number; mid?: { x: number; y: number } }>(
    undefined,
  );
  const responder = useMemo(
    () =>
      PanResponder.create({
        // Taps go to the countries; only a drag or a pinch is taken by the map.
        onMoveShouldSetPanResponder: (event, g) =>
          (event.nativeEvent?.touches?.length ?? 0) > 1 ||
          Math.abs(g.dx) > TAP_SLOP ||
          Math.abs(g.dy) > TAP_SLOP,
        onPanResponderGrant: () => {
          container.current?.measureInWindow((x, y) => (origin.current = { x, y }));
          const start = live.current.view;
          gesture.current = start ? { start } : undefined;
        },
        onPanResponderMove: (event, g) => {
          const state = gesture.current;
          const { box: b, size: s } = live.current;
          if (!state) return;
          const scale = state.start.width / s.width;
          const touches = event.nativeEvent.touches;
          if (touches.length >= 2 && touches[0] && touches[1]) {
            const [a, c] = [touches[0], touches[1]];
            const distance = Math.hypot(a.pageX - c.pageX, a.pageY - c.pageY);
            const mid = {
              x: (a.pageX + c.pageX) / 2 - origin.current.x,
              y: (a.pageY + c.pageY) / 2 - origin.current.y,
            };
            if (!state.distance || !state.mid) {
              state.distance = distance;
              state.mid = mid;
              return;
            }
            const at = {
              x: state.start.x + state.mid.x * scale,
              y: state.start.y + state.mid.y * scale,
            };
            setView(zoomAt(state.start, WORLD, b, distance / state.distance, at));
            return;
          }
          setView(panBy(state.start, WORLD, b, -g.dx * scale, -g.dy * scale));
        },
        onPanResponderRelease: () => {
          gesture.current = undefined;
        },
        onPanResponderTerminationRequest: () => false,
      }),
    [],
  );

  return (
    <View
      ref={container}
      testID="world-map"
      style={styles.fill}
      onLayout={onLayout}
      {...responder.panHandlers}
    >
      <Svg
        width={size.width}
        height={size.height}
        viewBox={toViewBox(current)}
        accessibilityRole="image"
        accessibilityLabel={label}
      >
        <Countries
          theme={theme}
          byCode={byCode}
          selected={selected}
          beenOnly={beenOnly}
          onSelect={onSelect}
        />
      </Svg>
    </View>
  );
}

type CountriesProps = Pick<Props, 'theme' | 'byCode' | 'selected' | 'beenOnly' | 'onSelect'>;

/** The drawing, kept apart so a pan (a new viewBox) does not re-render 250 paths. */
const Countries = memo(function Countries({
  theme,
  byCode,
  selected,
  beenOnly,
  onSelect,
}: CountriesProps) {
  const { colors } = theme;
  const paint = (code: CountryCode) => {
    const mark = byCode.get(code);
    if (!mark || (beenOnly && mark.status === 'wishlist')) {
      return { fill: colors.mapLand, stroke: colors.mapLandBorder };
    }
    const status = theme.status[mark.status];
    return { fill: status.mapFill, stroke: status.mapStroke };
  };
  const chosen = SHAPES.find((s) => s.code === selected);
  return (
    <G>
      <Path d={FRAME.sphere} fill={colors.mapOcean} />
      <Path
        d={FRAME.graticule}
        fill="none"
        stroke={colors.mapGraticule}
        strokeWidth={0.5}
        vectorEffect="non-scaling-stroke"
      />
      {SHAPES.map((shape) => {
        const markable = shape.kind === 'markable';
        const { fill, stroke } = markable
          ? paint(shape.code)
          : { fill: colors.mapUnavailable, stroke: colors.mapLandBorder };
        return (
          <Path
            key={shape.code}
            d={shape.d}
            fill={fill}
            stroke={stroke}
            strokeWidth={shape.small ? 0.4 : 0.6}
            vectorEffect="non-scaling-stroke"
            testID={`country-${shape.code}`}
            onPress={() => onSelect(shape.code)}
          />
        );
      })}
      {DOTS.map((dot) => {
        const { fill, stroke } = paint(dot.code);
        return (
          <G key={dot.code} testID={`country-${dot.code}`} onPress={() => onSelect(dot.code)}>
            {/* A larger invisible circle makes small countries easier to tap. */}
            <Circle cx={dot.x} cy={dot.y} r={10} fill="transparent" />
            <Circle cx={dot.x} cy={dot.y} r={3.5} fill={fill} stroke={stroke} strokeWidth={0.8} />
          </G>
        );
      })}
      {/* The selected country is drawn again on top with a strong outline ("lifted"). */}
      {chosen ? (
        <Path
          d={chosen.d}
          fill={chosen.kind === 'markable' ? paint(chosen.code).fill : colors.mapUnavailable}
          stroke={colors.text}
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
          onPress={() => onSelect(chosen.code)}
        />
      ) : null}
    </G>
  );
});

const styles = StyleSheet.create({ fill: { flex: 1 } });
