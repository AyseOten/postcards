'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { LABEL_MIN_ZOOM } from '../labels';
import {
  centre,
  fitView,
  fullView,
  homeView,
  MAX_ZOOM,
  MIN_ZOOM,
  panBy,
  reshape,
  sameView,
  toViewBox,
  zoomAt,
  zoomOf,
  type Size,
  type View,
} from '@postcards/core/map-view';

/** Movement (px) after which a press is a drag, not a tap (SPEC.md §5.1). */
const TAP_SLOP = 8;
const LONG_PRESS_MS = 500;
const BUTTON_ZOOM = 1.6;

/** Where the start view is centred when the map fills a taller box: Türkiye (SPEC.md §3). */
const FOCUS_CODE = 'TR';

/** Label visibility is updated when the scale changes by more than this factor. */
const LABEL_STEP = Math.log(1.12);

/**
 * Shows the names that fit at the current scale: a name shows when the country is at least as
 * wide on screen as the name (data-min, from WorldMap). Runs only when the scale crosses a step,
 * not on every frame of a pan.
 */
function showLabels(element: HTMLElement, svg: Element, view: View, zoom: number) {
  const pxPerUnit = element.clientWidth / view.width;
  if (pxPerUnit > 0) element.style.setProperty('--map-unit', String(1 / pxPerUnit));
  const level =
    zoom < LABEL_MIN_ZOOM ? 'off' : String(Math.floor(Math.log(pxPerUnit) / LABEL_STEP));
  if (element.dataset.labelLevel === level) return;
  element.dataset.labelLevel = level;
  for (const label of svg.querySelectorAll<SVGTextElement>('g[data-labels] text')) {
    const show = level !== 'off' && pxPerUnit >= Number(label.dataset.min);
    label.toggleAttribute('data-show', show);
  }
}

/**
 * Writes a view straight to the map SVG (no React render) and returns the zoom, or undefined
 * when the map is not in the page yet.
 */
function paint(
  canvas: RefObject<HTMLDivElement | null>,
  view: View,
  world: Size,
  box: number,
): number | undefined {
  const element = canvas.current;
  const svg = element?.querySelector('svg[data-map="flat"]');
  if (!element || !svg) return undefined;
  const zoom = zoomOf(view, world, box);
  svg.setAttribute('viewBox', toViewBox(view));
  // The box's shape is set by CSS; the viewBox already has the same shape.
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  // Drawings laid over the map (the compare page's dream routes) move with it.
  for (const overlay of element.querySelectorAll('svg[data-map-overlay]'))
    overlay.setAttribute('viewBox', toViewBox(view));
  element.style.setProperty('--zoom', String(zoom));
  showLabels(element, svg, view, zoom);
  // A grab cursor only when part of the world is out of view, so dragging does something.
  const pannable = view.width < world.width - 0.5 || view.height < world.height - 0.5;
  element.setAttribute('data-pannable', String(pannable));
  return zoom;
}

interface ControlState {
  canZoomIn: boolean;
  canZoomOut: boolean;
  /** True while the start view is shown. */
  atHome: boolean;
}

interface Options {
  /** Called on a long press (touch or pen) on the map, with the element under the finger. */
  onLongPress: (target: Element, clientX: number, clientY: number) => void;
  /** False while another view (the globe) handles the gestures. */
  enabled?: boolean;
}

/**
 * Zoom and pan for the server-rendered map SVG inside `canvas` (SPEC.md §5.1). Only the map
 * zooms: pinch and wheel are captured here, so the page does not zoom. The viewBox and a
 * `--zoom` variable are set directly on the elements; the SVG itself never re-renders.
 */
export function useMapViewport(
  canvas: RefObject<HTMLDivElement | null>,
  world: Size,
  { onLongPress, enabled = true }: Options,
) {
  const worldRatio = world.width / world.height;
  /**
   * The current view lives in a ref and is written straight to the SVG, so wheel, drag and
   * pinch never re-render React. Only the button states below are React state, and they
   * change rarely (React skips the render when they stay the same).
   */
  const viewRef = useRef<View>(fullView(world, worldRatio));
  /** Width / height of the map box on screen. */
  const boxRef = useRef(worldRatio);
  /** The start view for the current box; the reset button is disabled while it is shown. */
  const homeRef = useRef<View>(fullView(world, worldRatio));
  const [controls, setControls] = useState<ControlState>({
    canZoomIn: true,
    canZoomOut: false,
    atHome: true,
  });
  const longPress = useRef(onLongPress);
  const active = useRef(enabled);
  useEffect(() => {
    longPress.current = onLongPress;
    active.current = enabled;
  });
  /** Centre of the start view on tall boxes; replaced by Türkiye's centre once measured. */
  const focus = useRef({ x: world.width * 0.58, y: world.height * 0.35 });
  /** The zoom last drawn, for the wheel (the React state above may lag a frame). */
  const zoomRef = useRef(MIN_ZOOM);
  /** True after a drag, pinch or long press, so the click that follows is ignored. */
  const suppressClick = useRef(false);

  const update = useCallback(
    (next: View) => {
      viewRef.current = next;
      const zoom = paint(canvas, next, world, boxRef.current);
      if (zoom === undefined) return;
      zoomRef.current = zoom;
      const state: ControlState = {
        canZoomIn: zoom < MAX_ZOOM - 0.001,
        canZoomOut: zoom > MIN_ZOOM + 0.001,
        atHome: sameView(next, homeRef.current),
      };
      setControls((prev) =>
        prev.canZoomIn === state.canZoomIn &&
        prev.canZoomOut === state.canZoomOut &&
        prev.atHome === state.atHome
          ? prev
          : state,
      );
    },
    [canvas, world],
  );

  // Draw the first view once the SVG is in the page.
  useEffect(() => {
    update(viewRef.current);
  }, [update]);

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
        const tr = element.querySelector<SVGGraphicsElement>(`[data-code="${FOCUS_CODE}"]`);
        try {
          const b = tr?.getBBox();
          if (b && b.width) focus.current = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
        } catch {
          // getBBox is not available everywhere (e.g. tests); keep the default focus.
        }
        const start = homeView(world, next, focus.current);
        homeRef.current = start;
        update(start);
        return;
      }
      if (Math.abs(next - boxRef.current) > 0.001) {
        const from = boxRef.current;
        boxRef.current = next;
        homeRef.current = homeView(world, next, focus.current);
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
    const svg = () => element.querySelector<SVGSVGElement>('svg[data-map="flat"]');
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
      if (!active.current) return;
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
      if (!active.current) return;
      // Scrolling down over a map that is already fully zoomed out scrolls the page instead of
      // being swallowed (2026-12-09: the map "stuck" on its start view and the page would not
      // move). A pinch (ctrl + wheel) still never zooms the page.
      if (!event.ctrlKey && event.deltaY > 0 && zoomRef.current <= MIN_ZOOM + 0.001) return;
      event.preventDefault();
      // Lines (Firefox) and pages become pixels; a trackpad pinch arrives as ctrl + wheel with
      // small steps, so it gets a stronger factor. Each step is capped so a fast flick stays smooth.
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
      const speed = event.ctrlKey ? 0.012 : 0.004;
      const delta = Math.max(-120, Math.min(120, event.deltaY * unit));
      const factor = Math.exp(-delta * speed);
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

  const actions = useMemo(
    () => ({
      zoomIn: () =>
        update(
          zoomAt(viewRef.current, world, boxRef.current, BUTTON_ZOOM, centre(viewRef.current)),
        ),
      zoomOut: () =>
        update(
          zoomAt(viewRef.current, world, boxRef.current, 1 / BUTTON_ZOOM, centre(viewRef.current)),
        ),
      /** Shows a box of the map (a searched country), as close as fits (see fitView). */
      focusOn: (bounds: { x: number; y: number; width: number; height: number }) =>
        update(fitView(bounds, world, boxRef.current)),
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

  return { ...controls, ...actions };
}
