/**
 * When a country's name shows on the map (SPEC.md §5.1), shared by the flat map and the globe:
 * never at the start view, and only once the country is at least as wide on screen as its name.
 */

/** Names appear only once the map is zoomed in past the start view. */
export const LABEL_MIN_ZOOM = 1.5;

/** Average width of one character at the label size (11 px, bold), plus a little room. */
const CHAR_PX = 6.4;
const PADDING_PX = 8;

/** Estimated width of a name on screen, in pixels. */
export function labelTextPx(name: string): number {
  return Array.from(name).length * CHAR_PX + PADDING_PX;
}

/**
 * Flat map: how many screen pixels one map unit must be before the name fits inside a country
 * `width` map units wide. The viewport compares this with the current scale.
 */
export function labelThreshold(name: string, width: number): number {
  return Number((labelTextPx(name) / width).toFixed(3));
}
