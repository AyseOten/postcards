import {
  getMapDots,
  getMapFrame,
  getMapLabels,
  getMapShapes,
  getMapViewBox,
  getPlaceName,
} from '@postcards/core';
import { DEFAULT_LOCALE, getMessages, type Locale } from '@postcards/i18n';
import styles from './WorldMap.module.css';

/** Label text size on screen, and the average width of one character at that size. */
export const LABEL_FONT_PX = 11;
const CHAR_PX = 6.4;

/**
 * How many screen pixels one map unit must be before a name fits inside its country: the
 * name's estimated width divided by the country's width. The viewport compares this with the
 * current scale (SPEC.md §5.1: names appear as you zoom in).
 */
export function labelThreshold(name: string, width: number): number {
  const textPx = Array.from(name).length * CHAR_PX + 8;
  return Number((textPx / width).toFixed(3));
}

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
          // A name for screen readers without the browser's hover tooltip; the visible
          // names are the labels below (SPEC.md §5.1).
          role="img"
          aria-label={name(shape.code)}
        />
      ))}
      {getMapDots().map((dot) => (
        <g
          key={dot.code}
          data-code={dot.code}
          data-kind="markable"
          role="img"
          aria-label={name(dot.code)}
        >
          {/* A larger invisible circle makes small countries easier to tap. */}
          <circle data-hit cx={dot.x} cy={dot.y} r={10} />
          <circle data-dot cx={dot.x} cy={dot.y} r={3.5} />
        </g>
      ))}
      {/* Names, hidden until they fit (the viewport sets data-show). Decorative: every
          place already has an aria-label. */}
      <g data-labels aria-hidden="true">
        {getMapLabels().map((label) => (
          <text
            key={label.code}
            x={label.x}
            y={label.y}
            data-min={labelThreshold(name(label.code), label.width)}
            data-dot={label.width <= 2 || undefined}
          >
            {name(label.code)}
          </text>
        ))}
      </g>
    </svg>
  );
}
