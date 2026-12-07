import type { ReactElement } from 'react';

/**
 * Hand-drawn stamp pictures, by country code (ADR 0025). Empty for now: every stamp shows the
 * country's outline. A drawing added here replaces the outline on that country's stamp.
 *
 * Rules for a drawing: one color (it is drawn with `currentColor`, the stamp's ink), lines only,
 * 0 0 100 100 viewBox, no religious or political symbols (crosses, crescents, crowns, emblems
 * other than the flag), our own work or an open licence that allows commercial use.
 */
export const STAMP_ILLUSTRATIONS: Readonly<Partial<Record<string, () => ReactElement>>> = {};
