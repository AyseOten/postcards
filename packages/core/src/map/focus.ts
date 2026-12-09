import { getMarkableByContinent, type Continent } from '../countries';
import { MAP_LABELS, MAP_VIEWBOX } from './map.generated';

export interface MapBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

const byCode = new Map(MAP_LABELS.map((label) => [label.code, label]));

/** The value at a share (0–1) of a sorted list. */
const at = (sorted: readonly number[], share: number) =>
  sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(share * (sorted.length - 1))))] ?? 0;

/**
 * The part of the flat map to show for a continent (2026-12-09: tapping a continent in the list
 * moves the map there). The box around its countries' main parts, leaving out the few that lie
 * far from the rest (Russia stretching Europe to the Pacific, overseas islands), plus a margin.
 */
export function continentBox(continent: Continent): MapBox | undefined {
  const labels = getMarkableByContinent(continent)
    .map((country) => byCode.get(country.code))
    .filter((label) => label !== undefined);
  // Antarctica has no label point: the bottom band of the map.
  if (labels.length === 0)
    return continent === 'AN'
      ? {
          x: 0,
          y: MAP_VIEWBOX.height * 0.82,
          width: MAP_VIEWBOX.width,
          height: MAP_VIEWBOX.height * 0.18,
        }
      : undefined;
  const xs = labels.map((l) => l.x).sort((a, b) => a - b);
  const ys = labels.map((l) => l.y).sort((a, b) => a - b);
  // With many countries, keep the middle 90% of centres; a few (Oceania, Antarctica) all count.
  const trim = labels.length >= 10 ? 0.05 : 0;
  const [x0, x1, y0, y1] = [at(xs, trim), at(xs, 1 - trim), at(ys, trim), at(ys, 1 - trim)];
  // Islands across the date line sit at the other edge of the map: keep those near the middle.
  const middle = at(xs, 0.5);
  const kept = labels.filter(
    (l) =>
      l.x >= x0 &&
      l.x <= x1 &&
      l.y >= y0 &&
      l.y <= y1 &&
      Math.abs(l.x - middle) <= MAP_VIEWBOX.width * 0.25,
  );
  const left = Math.min(...kept.map((l) => l.x - l.width / 2));
  const right = Math.max(...kept.map((l) => l.x + l.width / 2));
  const top = Math.min(...kept.map((l) => l.y - l.width * 0.35));
  const bottom = Math.max(...kept.map((l) => l.y + l.width * 0.35));
  const margin = Math.max(right - left, bottom - top) * 0.08;
  const x = Math.max(0, left - margin);
  const y = Math.max(0, top - margin);
  return {
    x,
    y,
    width: Math.min(MAP_VIEWBOX.width, right + margin) - x,
    height: Math.min(MAP_VIEWBOX.height, bottom + margin) - y,
  };
}
