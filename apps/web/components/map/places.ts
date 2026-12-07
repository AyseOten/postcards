import { getMapDots, getMapShapes, getPlaceName, type MapShapeKind } from '@postcards/core';
import type { Locale } from '@postcards/i18n';

export interface PlaceInfo {
  name: string;
  kind: MapShapeKind;
  /** For territories: name of the country they belong to. */
  owner?: string;
  /** Too small for a shape: drawn as a dot, and its stamp has no outline. */
  dot?: true;
}

/**
 * Names and kinds of everything on the map, keyed by code. Built on the server and passed to
 * the client component, so the client does not need the country data or map geometry.
 */
export function buildPlaces(locale: Locale): Record<string, PlaceInfo> {
  const name = (code: string) => getPlaceName(code)?.[locale] ?? code;
  const places: Record<string, PlaceInfo> = {};
  for (const shape of getMapShapes()) {
    places[shape.code] = {
      name: name(shape.code),
      kind: shape.kind,
      ...(shape.belongsTo ? { owner: name(shape.belongsTo) } : {}),
    };
  }
  for (const dot of getMapDots()) {
    places[dot.code] = { name: name(dot.code), kind: 'markable', dot: true };
  }
  return places;
}
