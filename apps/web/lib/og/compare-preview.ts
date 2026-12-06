import {
  countCountries,
  getMapDots,
  getMapFrame,
  getMapShapes,
  getMapViewBox,
  parseCompareQuery,
  type CountryCode,
} from '@postcards/core';
import { format, type Messages } from '@postcards/i18n';
import { themes } from '@postcards/tokens';

/** Link preview size (Open Graph): 1200×630. */
export const PREVIEW_SIZE = { width: 1200, height: 630 } as const;

/**
 * The world map as an SVG data URI, with the friend's countries in the compare "them" color
 * (SPEC.md §5.12). Light theme: previews are shown on white chat backgrounds.
 */
export function previewMap(been: readonly CountryCode[]): string {
  const { width, height } = getMapViewBox();
  const { colors, compare } = themes.light;
  const marked = new Set(been);
  const fill = (code: CountryCode, kind: string) =>
    marked.has(code)
      ? `fill="${compare.them.mapFill}" stroke="${compare.them.mapStroke}" stroke-width="1.2"`
      : `fill="${kind === 'markable' ? colors.mapLand : colors.mapUnavailable}" stroke="${colors.mapLandBorder}" stroke-width="0.6"`;
  const shapes = getMapShapes()
    .map((shape) => `<path d="${shape.d}" ${fill(shape.code, shape.kind)}/>`)
    .join('');
  // Small countries are dots on the map; only the friend's ones are drawn here.
  const dots = getMapDots()
    .filter((dot) => marked.has(dot.code))
    .map(
      (dot) =>
        `<circle cx="${dot.x}" cy="${dot.y}" r="5" fill="${compare.them.mapFill}" stroke="${compare.them.mapStroke}" stroke-width="1.2"/>`,
    )
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><path d="${getMapFrame().sphere}" fill="${colors.mapOcean}"/>${shapes}${dots}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

export interface PreviewText {
  /** "Can 6 ülke gezdi." or, for a broken link, a general invitation. */
  title: string;
  /** "Sen kaç tane?" */
  question: string;
  /** "Haritanı işaretle, karşılaştır" */
  cta: string;
  /** Font size for the title and question, smaller for long names so nothing overflows. */
  fontSize: number;
  been: readonly CountryCode[];
}

/** 58 px for short titles, down to 40 px for the longest (20-character nickname, English). */
export function previewFontSize(title: string): number {
  const length = Array.from(title).length;
  if (length <= 28) return 58;
  if (length <= 40) return 48;
  return 40;
}

/** What the preview says for a compare query. Never throws; a broken link gets general text. */
export function previewText(
  messages: Messages,
  query: Readonly<Record<string, string | readonly string[] | undefined>>,
): PreviewText {
  const result = parseCompareQuery(query);
  if (!result.ok) {
    const title = messages.compare.ogGeneral;
    return {
      title,
      question: messages.compare.ogQuestion,
      cta: messages.compare.ogCta,
      fontSize: previewFontSize(title),
      been: [],
    };
  }
  const { nickname, been } = result.profile;
  const title = format(messages.compare.ogTitle, {
    name: nickname || messages.compare.friend,
    count: countCountries(been),
  });
  return {
    title,
    question: messages.compare.ogQuestion,
    cta: messages.compare.ogCta,
    fontSize: previewFontSize(title),
    been,
  };
}
