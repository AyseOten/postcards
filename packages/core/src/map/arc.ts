/** A point in map units (the flat map's SVG coordinates). */
export interface MapPoint {
  x: number;
  y: number;
}

/**
 * An SVG path from one point to another that bends towards the top of the map, like a flight
 * on a postcard (2026-12-08 design: dream routes on the compare map). The bend is a quarter of
 * the distance, so short hops stay flat and long ones arch. Same points, same path.
 */
export function arcPath(from: MapPoint, to: MapPoint): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const round = (n: number) => Math.round(n * 100) / 100;
  if (length === 0) return `M${round(from.x)} ${round(from.y)}`;
  // The normal that points up the map (smaller y).
  let nx = -dy / length;
  let ny = dx / length;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const bend = length * 0.25;
  const cx = (from.x + to.x) / 2 + nx * bend;
  const cy = (from.y + to.y) / 2 + ny * bend;
  return `M${round(from.x)} ${round(from.y)}Q${round(cx)} ${round(cy)} ${round(to.x)} ${round(to.y)}`;
}
