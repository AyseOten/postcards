import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
} from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Svg, { Circle, Path } from 'react-native-svg';
import type { CountryCode, CountryMark, MarkStatus } from '@postcards/core';
import {
  GLOBE_HOME,
  placeCentre,
  projectGlobe,
  rotateBy,
  type GlobeView,
} from '@postcards/core/globe';
import type { Theme } from '@postcards/tokens';

export interface GlobeMapHandle {
  reset(): void;
  /** Turns the globe to a country (found in the list). */
  turnTo(code: CountryCode): void;
}

/** What the page's gestures drive; set by the globe while it is shown. */
interface GlobeTarget {
  start(): void;
  drag(dx: number, dy: number, end: boolean): void;
}

/**
 * The globe's finger, made by the page (like the flat map's) so its scrolling waits for it: one
 * finger turns the globe. Nothing else (owner, 2026-12-11: "sadece dönsün, yakınlaşma seçme
 * olmasın"). It runs on the JS thread, where the globe is projected.
 */
export function useGlobeGesture() {
  const target = useRef<GlobeTarget | null>(null);
  const gesture = usePanGesture({
    runOnJS: true,
    minDistance: 6,
    onActivate: () => target.current?.start(),
    onUpdate: (e) => target.current?.drag(e.translationX, e.translationY, false),
    onDeactivate: (e) => target.current?.drag(e.translationX, e.translationY, true),
  });
  return { gesture, target };
}
export type GlobeGesture = ReturnType<typeof useGlobeGesture>;

/**
 * The map as a globe on the phone (owner, 2026-12-11: "küre görünümü"), drawn from the same pure
 * projection as the web (`@postcards/core/globe`). It only turns: no zoom and no tap to choose
 * (the flat map and the list do that), so the two views never get mixed up. While the finger
 * moves, a lighter outline is drawn (a quarter of the points); the full one follows when it stops.
 * The country chosen in the list is outlined and the globe turns to it.
 */
export function GlobeMap({
  theme,
  byCode,
  selected,
  beenOnly,
  only,
  label,
  initialSize,
  gesture,
  ref,
}: {
  theme: Theme;
  byCode: ReadonlyMap<CountryCode, CountryMark>;
  selected: CountryCode | undefined;
  beenOnly: boolean;
  only?: MarkStatus;
  label: string;
  initialSize: { width: number; height: number };
  gesture: GlobeGesture;
  ref?: Ref<GlobeMapHandle>;
}) {
  const [size, setSize] = useState(initialSize);
  const [view, setView] = useState<GlobeView>(() => ({
    centre: GLOBE_HOME,
    zoom: 1,
    width: initialSize.width,
    height: initialSize.height,
  }));
  const [moving, setMoving] = useState(false);
  const base = useRef(view);
  const latest = useRef(view);
  latest.current = view;
  const frame = useRef<number | undefined>(undefined);
  const pending = useRef<GlobeView | undefined>(undefined);

  useEffect(() => {
    setView((v) => ({ ...v, width: size.width, height: size.height }));
  }, [size.width, size.height]);

  /** One redraw per screen frame, however often the finger reports. */
  const show = useCallback((next: GlobeView) => {
    pending.current = next;
    if (frame.current !== undefined) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = undefined;
      if (pending.current) setView(pending.current);
    });
  }, []);
  useEffect(
    () => () => {
      if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    },
    [],
  );

  useEffect(() => {
    gesture.target.current = {
      start: () => {
        base.current = latest.current;
        setMoving(true);
      },
      drag: (dx, dy, end) => {
        const next = rotateBy(base.current, dx, dy);
        if (!end) return show(next);
        pending.current = undefined;
        setView(next);
        setMoving(false);
      },
    };
    return () => {
      gesture.target.current = null;
    };
  }, [gesture.target, show]);

  useImperativeHandle(
    ref,
    () => ({
      reset: () => setView((v) => ({ ...v, centre: GLOBE_HOME })),
      turnTo: (code) => {
        const centre = placeCentre(code);
        if (centre) setView((v) => ({ ...v, centre }));
      },
    }),
    [],
  );

  const projected = useMemo(() => projectGlobe(view, { quick: moving }), [view, moving]);
  const { colors } = theme;
  const paint = (code: CountryCode) => {
    const mark = byCode.get(code);
    if (!mark || (beenOnly && mark.status === 'wishlist') || (only && mark.status !== only)) {
      return { fill: colors.mapLand, stroke: colors.mapLandBorder };
    }
    const status = theme.status[mark.status];
    return { fill: status.mapFill, stroke: status.mapStroke };
  };
  const chosen = projected.shapes.find((s) => s.code === selected);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) setSize({ width, height });
  };

  return (
    <GestureDetector gesture={gesture.gesture}>
      <View
        style={styles.fill}
        onLayout={onLayout}
        accessible
        accessibilityRole="image"
        accessibilityLabel={label}
        collapsable={false}
      >
        <Svg width={size.width} height={size.height} testID="globe">
          <Path d={projected.sphere} fill={colors.mapOcean} stroke={colors.mapLandBorder} />
          {moving ? null : (
            <Path
              d={projected.graticule}
              fill="none"
              stroke={colors.mapGraticule}
              strokeWidth={0.5}
            />
          )}
          {projected.shapes.map((shape) => {
            const { fill, stroke } =
              shape.kind === 'markable'
                ? paint(shape.code)
                : { fill: colors.mapUnavailable, stroke: colors.mapLandBorder };
            return (
              <Path
                key={`${shape.kind}-${shape.code}`}
                d={shape.d}
                fill={fill}
                stroke={stroke}
                strokeWidth={shape.small ? 0.4 : 0.6}
                testID={`globe-${shape.code}`}
              />
            );
          })}
          {projected.dots.map((dot) => {
            const { fill, stroke } = paint(dot.code);
            return (
              <Circle
                key={dot.code}
                cx={dot.x}
                cy={dot.y}
                r={3.5}
                fill={fill}
                stroke={stroke}
                strokeWidth={0.8}
              />
            );
          })}
          {chosen ? (
            <Path
              d={chosen.d}
              fill={chosen.kind === 'markable' ? paint(chosen.code).fill : colors.mapUnavailable}
              stroke={colors.text}
              strokeWidth={2}
            />
          ) : null}
        </Svg>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
