/**
 * Map zoom and pan as pure math on the SVG viewBox (SPEC.md §5.1).
 * `box` is the width / height ratio of the map's box on screen; the viewBox always has the same
 * ratio, so the map fills the box with no empty bands. Zoom 1× shows the whole world.
 */
export interface View {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

export const MIN_ZOOM = 1;
/** Deep enough for the smallest countries on a phone (Luxembourg, Malta): asked by the owner. */
export const MAX_ZOOM = 24;
/** The start view shows at least this share of the world's width. */
export const MIN_VISIBLE_WORLD = 0.7;

/** The whole world, fitted inside the box (ocean around it if the box has another shape). */
export function fullView(world: Size, box: number): View {
  const worldRatio = world.width / world.height;
  if (box < worldRatio) {
    const height = world.width / box;
    return { x: 0, y: (world.height - height) / 2, width: world.width, height };
  }
  const width = world.height * box;
  return { x: (world.width - width) / 2, y: 0, width, height: world.height };
}

/** The world filling the whole box, centred on `focus` as far as the edges allow. */
export function coverView(world: Size, box: number, focus: { x: number; y: number }): View {
  const worldRatio = world.width / world.height;
  const width = box < worldRatio ? world.height * box : world.width;
  return clampView(
    { x: focus.x - width / 2, y: focus.y - width / box / 2, width, height: width / box },
    world,
    box,
  );
}

/**
 * The start view, also used by the "back to start" button (SPEC.md §5.1).
 * - A box about as wide as the world (desktop): the whole world.
 * - A taller box (phones): filled, centred on `focus` (Türkiye), but always showing at least
 *   70% of the world's width, so the map can be dragged sideways from the start.
 */
export function homeView(world: Size, box: number, focus: { x: number; y: number }): View {
  if (box >= (world.width / world.height) * 0.9) return fullView(world, box);
  const cover = coverView(world, box, focus);
  const minWidth = world.width * MIN_VISIBLE_WORLD;
  if (cover.width >= minWidth) return cover;
  const height = minWidth / box;
  return clampView(
    { x: focus.x - minWidth / 2, y: focus.y - height / 2, width: minWidth, height },
    world,
    box,
  );
}

/** True when two views show the same area (within a fraction of a unit). */
export function sameView(a: View, b: View): boolean {
  return (
    Math.abs(a.x - b.x) < 0.5 &&
    Math.abs(a.y - b.y) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5
  );
}

export function zoomOf(view: View, world: Size, box: number): number {
  return fullView(world, box).width / view.width;
}

function clampAxis(start: number, size: number, extent: number): number {
  return size >= extent ? (extent - size) / 2 : Math.min(extent - size, Math.max(0, start));
}

/** Keeps the zoom within 1×–8× and the box over the world (centred when larger). */
export function clampView(view: View, world: Size, box: number): View {
  const full = fullView(world, box);
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, full.width / view.width));
  const width = full.width / zoom;
  const height = width / box;
  // Keep the centre when the size changes because of the clamp.
  const cx = view.x + view.width / 2;
  const cy = view.y + view.height / 2;
  return {
    x: clampAxis(cx - width / 2, width, world.width),
    y: clampAxis(cy - height / 2, height, world.height),
    width,
    height,
  };
}

/** Zooms by `factor` keeping the world point `at` under the same spot on screen. */
export function zoomAt(
  view: View,
  world: Size,
  box: number,
  factor: number,
  at: { x: number; y: number },
): View {
  const full = fullView(world, box);
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, (full.width / view.width) * factor));
  const width = full.width / zoom;
  const height = width / box;
  return clampView(
    {
      x: at.x - (at.x - view.x) * (width / view.width),
      y: at.y - (at.y - view.y) * (height / view.height),
      width,
      height,
    },
    world,
    box,
  );
}

/** Moves the box by a distance in world units. */
export function panBy(view: View, world: Size, box: number, dx: number, dy: number): View {
  return clampView({ ...view, x: view.x + dx, y: view.y + dy }, world, box);
}

/** Keeps zoom and centre when the box changes shape (window resize, rotation). */
export function reshape(view: View, world: Size, from: number, to: number): View {
  const zoom = zoomOf(view, world, from);
  const width = fullView(world, to).width / zoom;
  return clampView(
    {
      x: view.x + view.width / 2 - width / 2,
      y: view.y + view.height / 2 - width / to / 2,
      width,
      height: width / to,
    },
    world,
    to,
  );
}

export function centre(view: View): { x: number; y: number } {
  return { x: view.x + view.width / 2, y: view.y + view.height / 2 };
}

export function toViewBox(view: View): string {
  const r = (n: number) => Math.round(n * 100) / 100;
  return `${r(view.x)} ${r(view.y)} ${r(view.width)} ${r(view.height)}`;
}

/** Zoom used for a searched country: close enough to see it, never deeper than this. */
export const FOCUS_MAX_ZOOM = 16;

/**
 * A view that shows `bounds` (a country's box in map units) with room around it, as large as
 * the box allows but no deeper than `maxZoom` (tiny islands stay in context). Used when the
 * search finds a country (2026-12-08, tester's idea).
 */
export function fitView(
  bounds: { x: number; y: number; width: number; height: number },
  world: Size,
  box: number,
  maxZoom: number = FOCUS_MAX_ZOOM,
): View {
  const pad = 1.6;
  const full = fullView(world, box);
  const minWidth = full.width / Math.min(maxZoom, MAX_ZOOM);
  const width = Math.min(
    full.width,
    Math.max(minWidth, bounds.width * pad, bounds.height * pad * box),
  );
  const height = width / box;
  const cx = bounds.x + bounds.width / 2;
  const cy = bounds.y + bounds.height / 2;
  return clampView({ x: cx - width / 2, y: cy - height / 2, width, height }, world, box);
}

/**
 * A finger gesture on the phone, as the transform it put on the drawn map: screen point =
 * translate + scale × map point, with the origin at the box's top-left (Phase 6, 2026-12-10).
 */
export interface GestureTransform {
  scale: number;
  translateX: number;
  translateY: number;
}

/**
 * The view that shows what the fingers left on screen, kept inside the zoom limits and the
 * world. The phone moves a picture of the map while the fingers move (cheap), then draws this
 * view once when they lift (sharp).
 */
export function viewAfterGesture(
  view: View,
  screen: Size,
  gesture: GestureTransform,
  world: Size,
  box: number,
): View {
  const scale = gesture.scale > 0 ? gesture.scale : 1;
  const unit = view.width / screen.width;
  const moved: View = {
    x: view.x + (-gesture.translateX / scale) * unit,
    y: view.y + (-gesture.translateY / scale) * unit,
    width: view.width / scale,
    height: view.height / scale,
  };
  // zoomAt with factor 1 keeps the centre and applies the zoom limits and the world's edges.
  return zoomAt(moved, world, box, 1, centre(moved));
}

/** The gesture scales allowed from a view: the zoom limits (1×–24×) as a factor of now. */
export function gestureScaleLimits(view: View, world: Size, box: number): [number, number] {
  const zoom = zoomOf(view, world, box);
  return [MIN_ZOOM / zoom, MAX_ZOOM / zoom];
}

/**
 * The same transform for a platform that scales around the box's centre (React Native): the
 * translation that makes centre-based scaling put every map point where `gesture` says. Marked
 * as a worklet so the phone can run it on its UI thread; elsewhere the marker is a plain string.
 */
export function centredTransform(
  gesture: GestureTransform,
  box: Size,
): { translateX: number; translateY: number; scale: number } {
  'worklet';
  const { scale, translateX, translateY } = gesture;
  return {
    translateX: translateX - (box.width / 2) * (1 - scale),
    translateY: translateY - (box.height / 2) * (1 - scale),
    scale,
  };
}
