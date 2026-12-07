import type { CountryCode } from '../types';
import { MAP_SHAPES } from './map.generated';

/** A country's outline for a postage stamp: SVG path and the viewBox that frames it. */
export interface StampShape {
  d: string;
  /** "x y width height", with a little room around the outline. */
  viewBox: string;
}

/**
 * Countries whose stamp shows only the main land, because a large part far away would still fit
 * the general rule (Alaska next to the lower 48). Checked by hand, 2026-12-07.
 */
const MAIN_PART_ONLY: ReadonlySet<CountryCode> = new Set(['US']);

interface Part {
  d: string;
  area: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** Splits a map path ("M…L…Z M…") into its rings, with their area and bounds. */
function parts(d: string): Part[] {
  return (d.match(/M[^M]+/g) ?? []).map((ring) => {
    const numbers = (ring.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i + 1 < numbers.length; i += 2) {
      xs.push(numbers[i] as number);
      ys.push(numbers[i + 1] as number);
    }
    let twice = 0;
    for (let i = 0; i < xs.length; i += 1) {
      const j = (i + 1) % xs.length;
      twice += (xs[i] as number) * (ys[j] as number) - (xs[j] as number) * (ys[i] as number);
    }
    return {
      d: ring,
      area: Math.abs(twice) / 2,
      minX: Math.min(...xs),
      minY: Math.min(...ys),
      maxX: Math.max(...xs),
      maxY: Math.max(...ys),
    };
  });
}

/**
 * The outline drawn on a country's stamp (2026-12-07, product owner: "ikon gibi bir görsel"):
 * the country's main land and the parts near it, so faraway islands and territories (Alaska and
 * Hawaii, French Guiana) do not shrink it to a dot. Undefined for places drawn as dots on the
 * map; the stamp shows the flag then.
 */
export function getStampShape(code: CountryCode): StampShape | undefined {
  const shape = MAP_SHAPES.find((s) => s.code === code && s.kind === 'markable');
  if (!shape) return undefined;
  const all = parts(shape.d);
  const main = all.reduce((a, b) => (b.area > a.area ? b : a), all[0] as Part);
  if (!main) return undefined;
  const w = main.maxX - main.minX;
  const h = main.maxY - main.minY;
  const reach = Math.max(w, h) * 0.6;
  // A part counts when it lies wholly inside the main part's box grown by `reach`.
  const near = MAIN_PART_ONLY.has(code)
    ? [main]
    : all.filter(
        (p) =>
          p.minX >= main.minX - reach &&
          p.maxX <= main.maxX + reach &&
          p.minY >= main.minY - reach &&
          p.maxY <= main.maxY + reach,
      );
  const minX = Math.min(...near.map((p) => p.minX));
  const minY = Math.min(...near.map((p) => p.minY));
  const maxX = Math.max(...near.map((p) => p.maxX));
  const maxY = Math.max(...near.map((p) => p.maxY));
  const pad = Math.max(maxX - minX, maxY - minY) * 0.06;
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    d: near.map((p) => p.d).join(''),
    viewBox: [minX - pad, minY - pad, maxX - minX + 2 * pad, maxY - minY + 2 * pad]
      .map(round)
      .join(' '),
  };
}
