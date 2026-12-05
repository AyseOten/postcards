import {
  getMapDots,
  getMapFrame,
  getMapShapes,
  getMapViewBox,
  getPlaceName,
} from '@postcards/core';
import { DEFAULT_LOCALE, getMessages, type Locale } from '@postcards/i18n';
import styles from './WorldMap.module.css';

/**
 * The world map as static SVG (ADR 0009). Rendered on the server: the 127 KB of path data goes
 * out as HTML, not as JavaScript. MapView adds clicks and colors on top via data-code.
 */
export function WorldMap({ locale = DEFAULT_LOCALE }: { locale?: Locale }) {
  const { width, height } = getMapViewBox();
  const name = (code: string) => getPlaceName(code)?.[locale] ?? code;
  const frame = getMapFrame();

  return (
    <svg
      className={styles.map}
      viewBox={`0 0 ${width} ${height}`}
      aria-label={getMessages(locale).map.label}
      role="group"
      data-map="flat"
    >
      {/* The globe's outline (the ocean) and a 10° grid: the map reads as an atlas. */}
      <path data-sphere d={frame.sphere} />
      <path data-graticule d={frame.graticule} />
      {getMapShapes().map((shape) => (
        <path
          key={shape.code}
          d={shape.d}
          data-code={shape.code}
          data-kind={shape.kind}
          data-small={shape.small}
        >
          <title>{name(shape.code)}</title>
        </path>
      ))}
      {getMapDots().map((dot) => (
        <g key={dot.code} data-code={dot.code} data-kind="markable">
          <title>{name(dot.code)}</title>
          {/* A larger invisible circle makes small countries easier to tap. */}
          <circle data-hit cx={dot.x} cy={dot.y} r={10} />
          <circle data-dot cx={dot.x} cy={dot.y} r={3.5} />
        </g>
      ))}
    </svg>
  );
}
