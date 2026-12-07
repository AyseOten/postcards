/**
 * A country's name in its own main language, for the top of its stamp (2026-12-08, after the
 * Stitch album: "ITALIA", "日本", "ΕΛΛΑΔΑ"). Uses the browser's own locale data (CLDR's likely
 * language for the region), so nothing is downloaded. Undefined when the data is missing.
 */
export function nativeCountryName(code: string): { name: string; lang: string } | undefined {
  try {
    const lang = new Intl.Locale(`und-${code}`).maximize().language;
    const name = new Intl.DisplayNames([lang], { type: 'region', fallback: 'none' }).of(code);
    if (!name || name === code) return undefined;
    return { name: name.toLocaleUpperCase(lang), lang };
  } catch {
    return undefined;
  }
}
