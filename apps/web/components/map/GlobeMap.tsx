'use client';

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import {
  GLOBE_HOME,
  GLOBE_MAX_ZOOM,
  GLOBE_MIN_ZOOM,
  projectGlobe,
  rotateBy,
  zoomGlobe,
  type GlobeView,
} from '@postcards/core/globe';
import { useMessages } from '../I18nProvider';
import styles from './GlobeMap.module.css';
import { LABEL_MIN_ZOOM, labelTextPx } from './labels';
import mapStyles from './WorldMap.module.css';
import type { PlaceInfo } from './places';
import { ZoomControls } from './ZoomControls';

const TAP_SLOP = 8;
const LONG_PRESS_MS = 500;
const BUTTON_ZOOM = 1.5;
/** The globe turns into place over this many ms when it opens or goes back home. */
const SPIN_MS = 900;

interface GlobeMapProps {
  places: Record<string, PlaceInfo>;
  /** Called on a long press (touch or pen), like the flat map. */
  onLongPress: (target: Element, clientX: number, clientY: number) => void;
}

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The world as a globe (SPEC.md §5.1, ADR 0017). Same places, colors and taps as the flat map:
 * paths carry data-code, so MapView's click and status styles work unchanged. Drag turns the
 * globe; wheel, pinch and the buttons zoom.
 */
export function GlobeMap({ places, onLongPress }: GlobeMapProps) {
  const messages = useMessages();
  const box = useRef<HTMLDivElement>(null);
  const shadeId = useId();
  const [view, setView] = useState<GlobeView>({
    centre: { ...GLOBE_HOME },
    zoom: 1,
    width: 0,
    height: 0,
  });
  const viewRef = useRef(view);
  const frame = useRef<number | undefined>(undefined);
  const longPress = useRef(onLongPress);
  useEffect(() => {
    longPress.current = onLongPress;
  });
  /** True after a drag, pinch or long press: the click that follows is swallowed. */
  const dragged = useRef(false);

  /** Keeps the latest view and draws it on the next animation frame. */
  const show = useCallback((next: GlobeView) => {
    viewRef.current = next;
    if (frame.current !== undefined) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = undefined;
      setView(viewRef.current);
    });
  }, []);

  /** Turns the globe to `centre` with an ease-out spin (instantly with reduced motion). */
  const spinTo = useCallback(
    (centre: { lon: number; lat: number }, zoom = viewRef.current.zoom) => {
      const from = viewRef.current;
      if (reducedMotion()) {
        show({ ...from, centre, zoom });
        return;
      }
      // Go the short way round.
      let dLon = centre.lon - from.centre.lon;
      if (dLon > 180) dLon -= 360;
      if (dLon < -180) dLon += 360;
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / SPIN_MS);
        const e = 1 - (1 - t) ** 3;
        show({
          ...viewRef.current,
          centre: {
            lon: from.centre.lon + dLon * e,
            lat: from.centre.lat + (centre.lat - from.centre.lat) * e,
          },
          zoom: from.zoom + (zoom - from.zoom) * e,
        });
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    [show],
  );

  // Follow the box size; on the first measure, spin in from the west to Türkiye.
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    let first = true;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      if (!width || !height) return;
      if (first) {
        first = false;
        viewRef.current = {
          ...viewRef.current,
          width,
          height,
          centre: { lon: GLOBE_HOME.lon - 120, lat: 10 },
        };
        setView(viewRef.current);
        spinTo({ ...GLOBE_HOME });
        return;
      }
      show({ ...viewRef.current, width, height });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [show, spinTo]);

  // Drag, pinch, long press and wheel.
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const pointers = new Map<number, { x: number; y: number }>();
    let start: { x: number; y: number } | undefined;
    let moved = false;
    let pinch = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const clearTimer = () => {
      if (timer) clearTimeout(timer);
      timer = undefined;
    };
    const distance = () => {
      const [a, b] = [...pointers.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };

    function down(event: PointerEvent) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) {
        start = { x: event.clientX, y: event.clientY };
        moved = false;
        dragged.current = false;
        if (event.pointerType !== 'mouse') {
          const target = event.target as Element;
          timer = setTimeout(() => {
            dragged.current = true;
            longPress.current(target, event.clientX, event.clientY);
          }, LONG_PRESS_MS);
        }
      } else if (pointers.size === 2) {
        clearTimer();
        moved = true;
        pinch = distance();
      }
    }
    function move(event: PointerEvent) {
      const last = pointers.get(event.pointerId);
      if (!last) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2) {
        const next = distance();
        if (pinch > 0 && next > 0) show(zoomGlobe(viewRef.current, next / pinch));
        pinch = next;
        return;
      }
      if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > TAP_SLOP) {
        moved = true;
        clearTimer();
      }
      if (moved) show(rotateBy(viewRef.current, event.clientX - last.x, event.clientY - last.y));
    }
    function up(event: PointerEvent) {
      pointers.delete(event.pointerId);
      clearTimer();
      if (moved) dragged.current = true;
      if (pointers.size < 2) pinch = 0;
    }
    function wheel(event: WheelEvent) {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
      const delta = Math.max(-120, Math.min(120, event.deltaY * unit));
      show(zoomGlobe(viewRef.current, Math.exp(-delta * (event.ctrlKey ? 0.012 : 0.004))));
    }
    // A click after a drag is not a tap: stop it before MapView sees it.
    function click(event: MouseEvent) {
      if (dragged.current) {
        dragged.current = false;
        event.stopPropagation();
      }
    }

    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    element.addEventListener('pointerleave', up);
    element.addEventListener('wheel', wheel, { passive: false });
    element.addEventListener('click', click, true);
    return () => {
      clearTimer();
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      element.removeEventListener('pointerleave', up);
      element.removeEventListener('wheel', wheel);
      element.removeEventListener('click', click, true);
    };
  }, [show]);

  useEffect(
    () => () => {
      if (frame.current !== undefined) cancelAnimationFrame(frame.current);
    },
    [],
  );

  const drawn = useMemo(() => (view.width ? projectGlobe(view) : undefined), [view]);
  const atHome =
    Math.abs(view.centre.lon - GLOBE_HOME.lon) < 0.5 &&
    Math.abs(view.centre.lat - GLOBE_HOME.lat) < 0.5 &&
    view.zoom === 1;

  return (
    <div ref={box} className={styles.globe}>
      {drawn && (
        <svg
          className={mapStyles.map}
          viewBox={`0 0 ${view.width} ${view.height}`}
          role="group"
          data-map="globe"
          aria-label={messages.map.globeLabel}
          // The globe's units are screen pixels, so labels need no scaling.
          style={{ '--map-unit': 1 } as CSSProperties}
        >
          <defs>
            <radialGradient id={shadeId} cx="35%" cy="30%" r="75%">
              <stop offset="0%" className={styles.light} />
              <stop offset="55%" className={styles.middle} />
              <stop offset="100%" className={styles.rim} />
            </radialGradient>
          </defs>
          <path data-sphere d={drawn.sphere} />
          <path data-graticule d={drawn.graticule} />
          {drawn.shapes.map((shape) => (
            <path
              key={shape.code}
              d={shape.d}
              data-code={shape.code}
              data-kind={shape.kind}
              data-small={shape.small}
              role="img"
              aria-label={places[shape.code]?.name ?? shape.code}
            />
          ))}
          {drawn.dots.map((dot) => (
            <g
              key={dot.code}
              data-code={dot.code}
              data-kind="markable"
              role="img"
              aria-label={places[dot.code]?.name ?? dot.code}
            >
              <circle data-hit cx={dot.x} cy={dot.y} r={10} />
              <circle data-dot cx={dot.x} cy={dot.y} r={3.5} />
            </g>
          ))}
          <path className={styles.shade} d={drawn.sphere} fill={`url(#${shadeId})`} />
          {/* Names that fit, above the shading so they stay readable (SPEC.md §5.1). */}
          <g data-labels aria-hidden="true">
            {drawn.labels.map((label) => {
              const name = places[label.code]?.name ?? label.code;
              const show = view.zoom >= LABEL_MIN_ZOOM && label.width >= labelTextPx(name);
              return show ? (
                <text key={label.code} x={label.x} y={label.y} data-show>
                  {name}
                </text>
              ) : null;
            })}
          </g>
        </svg>
      )}
      <ZoomControls
        canZoomIn={view.zoom < GLOBE_MAX_ZOOM - 0.001}
        canZoomOut={view.zoom > GLOBE_MIN_ZOOM + 0.001}
        atHome={atHome}
        onZoomIn={() => show(zoomGlobe(viewRef.current, BUTTON_ZOOM))}
        onZoomOut={() => show(zoomGlobe(viewRef.current, 1 / BUTTON_ZOOM))}
        onReset={() => spinTo({ ...GLOBE_HOME }, 1)}
      />
    </div>
  );
}
