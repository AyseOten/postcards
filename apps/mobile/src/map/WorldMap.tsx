import {
  memo,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type Ref,
} from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';
import Animated, {
  measure,
  useAnimatedRef,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import {
  getMapDots,
  getMapFrame,
  getMapLabels,
  getMapShapes,
  getMapViewBox,
  type CountryCode,
  type MarkStatus,
  type CountryMark,
  type MapBox,
} from '@postcards/core';
import {
  centredTransform,
  fitView,
  gestureScaleLimits,
  homeView,
  toViewBox,
  viewAfterGesture,
  zoomAt,
  type GestureTransform,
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
/** After a drag or pinch, taps on countries wait this long (ms). */
const TAP_QUIET_MS = 300;
/**
 * The map is drawn one box wider on every side than what shows, so a drag reveals map, not
 * empty ocean, before the fingers lift.
 */
const MARGIN = 1;

export interface WorldMapHandle {
  zoomIn(): void;
  zoomOut(): void;
  reset(): void;
  /** Shows a part of the map: a continent, or a country found in the list (2026-12-09). */
  focus(box: MapBox): void;
}

/**
 * The fingers on the map (2026-12-10: the first version re-drew 250 countries on every move,
 * froze, and lost the zoom when one finger lifted). One finger drags, two fingers pinch around
 * the point between them and drag at the same time. While they move, only a picture of the map
 * moves (on the UI thread); when the last finger lifts, the map is drawn once at the new view.
 * Created by the page so its scroll view can wait for the map (`requireToFail`).
 */
export function useMapGesture() {
  const scale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const limits = useSharedValue<[number, number]>([0.01, 100]);
  const live = useSharedValue(0);
  // Where the current drag or pinch started.
  const pan = useSharedValue({ x: 0, y: 0, ox: 0, oy: 0, fresh: true, on: false });
  const pinch = useSharedValue({ scale: 1, x: 0, y: 0, fx: 0, fy: 0, on: false });
  /** The map box's size on screen, for the centre the platform scales around. */
  const boxSize = useSharedValue({ width: 1, height: 1 });
  /** The map box, measured on the UI thread to place the fingers in it. */
  const boxRef = useAnimatedRef<View>();
  /**
   * The point between the two fingers, in the map box (2026-12-10, third report of the zoom
   * drifting): from the fingers' positions on the screen minus the box's position, so it does
   * not depend on which view the platform measures the pinch in.
   */
  const focal = useSharedValue<{ x: number; y: number } | null>(null);
  const between = (touches: readonly { absoluteX: number; absoluteY: number }[]) => {
    'worklet';
    const [a, b] = touches;
    if (!a || !b) return null;
    const box = measure(boxRef);
    if (!box) return null;
    return {
      x: (a.absoluteX + b.absoluteX) / 2 - box.pageX,
      y: (a.absoluteY + b.absoluteY) / 2 - box.pageY,
    };
  };
  const onEnd = useRef<(gesture: GestureTransform) => void>(() => undefined);
  /**
   * While fingers drag or pinch, and a moment after, a lifted finger is not a tap on a country
   * (2026-12-10: a pinch selected the country under one finger).
   */
  const busy = useRef({ on: false, until: 0 });
  const setBusy = (on: boolean) => {
    busy.current = { on, until: on ? 0 : Date.now() + TAP_QUIET_MS };
  };
  const canTap = useCallback(() => !busy.current.on && Date.now() > busy.current.until, []);
  const commit = (s: number, x: number, y: number) =>
    onEnd.current({ scale: s, translateX: x, translateY: y });

  const finish = () => {
    'worklet';
    live.value -= 1;
    if (live.value <= 0) {
      live.value = 0;
      scheduleOnRN(setBusy, false);
      scheduleOnRN(commit, scale.value, tx.value, ty.value);
    }
  };

  const panGesture = usePanGesture({
    testID: 'map-pan',
    minDistance: TAP_SLOP,
    cancelsJSResponder: true,
    onActivate: () => {
      'worklet';
      scheduleOnRN(setBusy, true);
      live.value += 1;
      pan.value = { x: tx.value, y: ty.value, ox: 0, oy: 0, fresh: true, on: true };
    },
    onUpdate: (event) => {
      'worklet';
      if (pinch.value.on) return;
      // After a pinch, the remaining finger drags on from where the pinch left the map.
      if (pan.value.fresh) {
        pan.value = {
          x: tx.value,
          y: ty.value,
          ox: event.translationX,
          oy: event.translationY,
          fresh: false,
          on: true,
        };
      }
      tx.value = pan.value.x + event.translationX - pan.value.ox;
      ty.value = pan.value.y + event.translationY - pan.value.oy;
    },
    onFinalize: () => {
      'worklet';
      // A tap never activated the drag: nothing to finish.
      if (!pan.value.on) return;
      pan.value = { ...pan.value, on: false };
      finish();
    },
  });

  const pinchGesture = usePinchGesture({
    testID: 'map-pinch',
    cancelsJSResponder: true,
    onBegin: () => {
      'worklet';
      scheduleOnRN(setBusy, true);
    },
    onTouchesDown: (event) => {
      'worklet';
      focal.value = between(event.allTouches);
    },
    onTouchesMove: (event) => {
      'worklet';
      const point = between(event.allTouches);
      if (point) focal.value = point;
    },
    onActivate: (event) => {
      'worklet';
      live.value += 1;
      const point = focal.value ?? { x: event.focalX, y: event.focalY };
      pinch.value = {
        scale: scale.value,
        x: tx.value,
        y: ty.value,
        fx: point.x,
        fy: point.y,
        on: true,
      };
    },
    onUpdate: (event) => {
      'worklet';
      const start = pinch.value;
      const point = focal.value ?? { x: event.focalX, y: event.focalY };
      const [min, max] = limits.value;
      const next = Math.min(max, Math.max(min, start.scale * event.scale));
      const ratio = next / start.scale;
      // Zoom around where the fingers started, and follow them as they move together.
      tx.value = start.fx - (start.fx - start.x) * ratio + (point.x - start.fx);
      ty.value = start.fy - (start.fy - start.y) * ratio + (point.y - start.fy);
      scale.value = next;
    },
    onFinalize: () => {
      'worklet';
      focal.value = null;
      if (!pinch.value.on) return;
      pinch.value = { ...pinch.value, on: false };
      pan.value = { ...pan.value, fresh: true };
      finish();
    },
  });

  const gesture = useSimultaneousGestures(panGesture, pinchGesture);
  return { gesture, scale, tx, ty, limits, boxSize, boxRef, onEnd, canTap };
}

export type MapGesture = ReturnType<typeof useMapGesture>;

interface Props {
  theme: Theme;
  byCode: ReadonlyMap<CountryCode, CountryMark>;
  selected: CountryCode | undefined;
  /** "Sadece gezdiklerim": wishlist countries are drawn as unmarked. */
  beenOnly: boolean;
  /** Only this status is coloured (the list's filter). */
  only?: MarkStatus;
  onSelect: (code: CountryCode) => void;
  /** Accessible name of the map (i18n). */
  label: string;
  /** The size to draw at before the first layout (then the measured one is used). */
  initialSize: { width: number; height: number };
  gesture: MapGesture;
  /** Lets the zoom buttons and the list drive the map. */
  ref?: Ref<WorldMapHandle>;
}

/**
 * The world map on the phone (Phase 6 spec §5): the same paths as the web from packages/core,
 * drawn with react-native-svg. The zoom limits and the start view are the web's
 * (`@postcards/core/map-view`).
 */
export function WorldMap({
  theme,
  byCode,
  selected,
  beenOnly,
  only,
  onSelect,
  label,
  initialSize,
  gesture,
  ref,
}: Props) {
  const [measured, setSize] = useState<{ width: number; height: number }>();
  const size = measured ?? initialSize;
  const box = size.width / size.height;
  const [view, setView] = useState<MapView>();
  const current = view ?? homeView(WORLD, box, HOME_FOCUS);
  const latest = useRef({ view: current, box, size });
  latest.current = { view: current, box, size };

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) setSize({ width, height });
  };
  useLayoutEffect(() => {
    gesture.boxSize.value = { width: size.width, height: size.height };
  }, [gesture.boxSize, size.width, size.height]);

  // Taps on countries only when no drag or pinch is going on.
  const { canTap } = gesture;
  const select = useCallback(
    (code: CountryCode) => {
      if (canTap()) onSelect(code);
    },
    [canTap, onSelect],
  );

  // The fingers lifted: draw the map where they left it.
  gesture.onEnd.current = (transform) => {
    const { view: v, box: b, size: s } = latest.current;
    setView(viewAfterGesture(v, s, transform, WORLD, b));
  };

  // Once the new view is drawn, the picture goes back to no transform, and the pinch limits
  // follow the new zoom. A layout effect, so both land in the same frame.
  const { scale, tx, ty, limits } = gesture;
  useLayoutEffect(() => {
    scale.value = 1;
    tx.value = 0;
    ty.value = 0;
    limits.value = gestureScaleLimits(current, WORLD, box);
  }, [current, box, scale, tx, ty, limits]);

  useImperativeHandle(ref, () => {
    const zoomBy = (factor: number) => {
      const { view: v, box: b } = latest.current;
      setView(zoomAt(v, WORLD, b, factor, { x: v.x + v.width / 2, y: v.y + v.height / 2 }));
    };
    return {
      zoomIn: () => zoomBy(BUTTON_ZOOM),
      zoomOut: () => zoomBy(1 / BUTTON_ZOOM),
      reset: () => setView(undefined),
      focus: (target: MapBox) => setView(fitView(target, WORLD, latest.current.box)),
    };
  }, []);

  // The gesture math uses screen = translate + scale × map point (top-left origin); React Native
  // scales around the box's centre (2026-12-10: the pinch zoomed somewhere else than between the
  // fingers), so the translation is adjusted.
  const { boxSize } = gesture;
  const moving = useAnimatedStyle(() => {
    const t = centredTransform(
      { scale: scale.value, translateX: tx.value, translateY: ty.value },
      boxSize.value,
    );
    return {
      transform: [{ translateX: t.translateX }, { translateY: t.translateY }, { scale: t.scale }],
    };
  });

  // The drawn area: the view plus one view on every side.
  const drawn = {
    x: current.x - current.width * MARGIN,
    y: current.y - current.height * MARGIN,
    width: current.width * (1 + 2 * MARGIN),
    height: current.height * (1 + 2 * MARGIN),
  };

  return (
    <GestureDetector gesture={gesture.gesture}>
      {/* Never flattened away: the fingers' positions must be measured on this fixed box, not on
          the moving picture inside it (2026-12-10: the zoom drifted sideways). */}
      <View
        ref={gesture.boxRef}
        testID="world-map"
        collapsable={false}
        style={styles.fill}
        onLayout={onLayout}
      >
        <Animated.View style={[styles.fill, moving]}>
          <Svg
            width={size.width * (1 + 2 * MARGIN)}
            height={size.height * (1 + 2 * MARGIN)}
            viewBox={toViewBox(drawn)}
            style={{
              position: 'absolute',
              left: -size.width * MARGIN,
              top: -size.height * MARGIN,
            }}
            accessibilityRole="image"
            accessibilityLabel={label}
          >
            <Countries
              theme={theme}
              byCode={byCode}
              selected={selected}
              beenOnly={beenOnly}
              only={only}
              onSelect={select}
            />
          </Svg>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

type CountriesProps = Pick<
  Props,
  'theme' | 'byCode' | 'selected' | 'beenOnly' | 'only' | 'onSelect'
>;

/** The drawing, kept apart so a new view does not re-render 250 paths in React. */
const Countries = memo(function Countries({
  theme,
  byCode,
  selected,
  beenOnly,
  only,
  onSelect,
}: CountriesProps) {
  const { colors } = theme;
  const paint = (code: CountryCode) => {
    const mark = byCode.get(code);
    if (!mark || (beenOnly && mark.status === 'wishlist') || (only && mark.status !== only)) {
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

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
