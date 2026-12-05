'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import {
  centre,
  fullView,
  homeView,
  panBy,
  reshape,
  sameView,
  toViewBox,
  zoomAt,
  zoomOf,
  type Size,
  type View,
} from './view';

/** Movement (px) after which a press is a drag, not a tap (SPEC.md §5.1). */
const TAP_SLOP = 8;
const LONG_PRESS_MS = 500;
const BUTTON_ZOOM = 1.6;

/** Where the start view is centred when the map fills a taller box: Türkiye (SPEC.md §3). */
const FOCUS_CODE = 'TR';

interface Options {
  /** Called on a long press (touch or pen) on the map, with the element under the finger. */
  onLongPress: (target: Element, clientX: number, clientY: number) => void;
}

/**
 * Zoom and pan for the server-rendered map SVG inside `canvas` (SPEC.md §5.1). Only the map
 * zooms: pinch and wheel are captured here, so the page does not zoom. The viewBox and a
 * `--zoom` variable are set directly on the elements; the SVG itself never re-renders.
 */
export function useMapViewport(
  canvas: RefObject<HTMLDivElement | null>,
  world: Size,
  { onLongPress }: Options,
) {
  const worldRatio = world.width / world.height;
  const [view, setView] = useState<View>(() => fullView(world, worldRatio));
  const viewRef = useRef(view);
  /** Width / height of the map box on screen. */
  const boxRef = useRef(worldRatio);
  const [box, setBox] = useState(worldRatio);
  /** The start view for the current box; the reset button is disabled while it is shown. */
  const [home, setHome] = useState<View>(() => fullView(world, worldRatio));
  const longPress = useRef(onLongPress);
  useEffect(() => {
    longPress.current = onLongPress;
  });
  /** Centre of the start view on tall boxes; replaced by Türkiye's centre once measured. */
  const focus = useRef({ x: world.width * 0.58, y: world.height * 0.35 });
  /** True after a drag, pinch or long press, so the click that follows is ignored. */
  const suppressClick = useRef(false);

  const update = useCallback((next: View) => {
    viewRef.current = next;
    setView(next);
  }, []);

  useEffect(() => {
    const element = canvas.current;
    const svg = element?.querySelector('svg');
    if (!element || !svg) return;
    const zoom = zoomOf(view, world, boxRef.current);
    svg.setAttribute('viewBox', toViewBox(view));
    // The box's shape is set by CSS; the viewBox already has the same shape.
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    element.style.setProperty('--zoom', String(zoom));
    // A grab cursor only when part of the world is out of view, so dragging does something.
    const pannable = view.width < world.width - 0.5 || view.height < world.height - 0.5;
    element.setAttribute('data-pannable', String(pannable));
  }, [canvas, view, world]);

  // Follow the box's shape and start at the home view (see homeView).
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let first = true;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      if (!width || !height) return;
      const next = width / height;
      if (first) {
        first = false;
        boxRef.current = next;
        setBox(next);
        const tr = element.querySelector<SVGGraphicsElement>(`[data-code="${FOCUS_CODE}"]`);
        try {
          const b = tr?.getBBox();
          if (b && b.width) focus.current = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
        } catch {
          // getBBox is not available everywhere (e.g. tests); keep the default focus.
        }
        const start = homeView(world, next, focus.current);
        setHome(start);
        update(start);
        return;
      }
      if (Math.abs(next - boxRef.current) > 0.001) {
        const from = boxRef.current;
        boxRef.current = next;
        setBox(next);
        setHome(homeView(world, next, focus.current));
        update(reshape(viewRef.current, world, from, next));
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [canvas, world, worldRatio, update]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const svg = () => element.querySelector('svg');
    const pointers = new Map<number, { x: number; y: number }>();
    let start: { x: number; y: number } | undefined;
    let moved = false;
    let pinchDistance = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const toWorld = (clientX: number, clientY: number) => {
      const ctm = svg()?.getScreenCTM?.();
      if (!ctm) return centre(viewRef.current);
      const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
      return { x: p.x, y: p.y };
    };
    const unitsPerPixel = () => {
      const ctm = svg()?.getScreenCTM?.();
      return ctm && ctm.a ? 1 / ctm.a : 0;
    };
    const distance = () => {
      const [a, b] = [...pointers.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    const clearTimer = () => {
      if (timer) clearTimeout(timer);
      timer = undefined;
    };

    function down(event: PointerEvent) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) {
        start = { x: event.clientX, y: event.clientY };
        moved = false;
        suppressClick.current = false;
        if (event.pointerType !== 'mouse') {
          const target = event.target as Element;
          timer = setTimeout(() => {
            suppressClick.current = true;
            longPress.current(target, event.clientX, event.clientY);
          }, LONG_PRESS_MS);
        }
      } else if (pointers.size === 2) {
        clearTimer();
        moved = true;
        pinchDistance = distance();
      }
    }

    function move(event: PointerEvent) {
      const last = pointers.get(event.pointerId);
      if (!last) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pointers.size === 2) {
        const next = distance();
        if (pinchDistance > 0 && next > 0) {
          const [a, b] = [...pointers.values()];
          if (a && b) {
            const at = toWorld((a.x + b.x) / 2, (a.y + b.y) / 2);
            update(zoomAt(viewRef.current, world, boxRef.current, next / pinchDistance, at));
          }
        }
        pinchDistance = next;
        return;
      }

      if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > TAP_SLOP) {
        moved = true;
        clearTimer();
      }
      if (moved) {
        const k = unitsPerPixel();
        update(
          panBy(
            viewRef.current,
            world,
            boxRef.current,
            (last.x - event.clientX) * k,
            (last.y - event.clientY) * k,
          ),
        );
      }
    }

    function up(event: PointerEvent) {
      pointers.delete(event.pointerId);
      clearTimer();
      if (moved) suppressClick.current = true;
      if (pointers.size < 2) pinchDistance = 0;
    }

    function wheel(event: WheelEvent) {
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.0015);
      update(
        zoomAt(
          viewRef.current,
          world,
          boxRef.current,
          factor,
          toWorld(event.clientX, event.clientY),
        ),
      );
    }

    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    element.addEventListener('pointerleave', up);
    element.addEventListener('wheel', wheel, { passive: false });
    return () => {
      clearTimer();
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      element.removeEventListener('pointerleave', up);
      element.removeEventListener('wheel', wheel);
    };
  }, [canvas, world, update]);

  const controls = useMemo(
    () => ({
      zoomIn: () =>
        update(
          zoomAt(viewRef.current, world, boxRef.current, BUTTON_ZOOM, centre(viewRef.current)),
        ),
      zoomOut: () =>
        update(
          zoomAt(viewRef.current, world, boxRef.current, 1 / BUTTON_ZOOM, centre(viewRef.current)),
        ),
      /** Back to the start view (the whole world on desktop, Türkiye in the middle on phones). */
      reset: () => update(homeView(world, boxRef.current, focus.current)),
      /** True once after a drag, pinch or long press: the click that follows is not a tap. */
      takeSuppressedClick: () => {
        const suppressed = suppressClick.current;
        suppressClick.current = false;
        return suppressed;
      },
    }),
    [update, world],
  );

  return {
    zoom: zoomOf(view, world, box),
    atHome: sameView(view, home),
    ...controls,
  };
}
