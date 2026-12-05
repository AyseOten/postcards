import { listMarkable, type Country } from '../countries';

/**
 * Folds text for matching: lower case with Turkish rules, accents removed, dotless ı → i.
 * "İSTANBUL", "Istanbul" and "istanbul" all become "istanbul"; "Côte" becomes "cote".
 */
export function foldForSearch(text: string): string {
  return text
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * Markable places matching a query in any language or alias (SPEC.md §5.3).
 * Names that start with the query come first, then names containing it; ties keep list order.
 */
export function searchMarkable(query: string): readonly Country[] {
  const q = foldForSearch(query);
  if (!q) return [];
  const scored: { country: Country; score: number; index: number }[] = [];
  listMarkable().forEach((country, index) => {
    const names = [...Object.values(country.name), ...country.aliases].map(foldForSearch);
    const score = names.some((n) => n.startsWith(q))
      ? 0
      : names.some((n) => n.split(' ').some((word) => word.startsWith(q)))
        ? 1
        : names.some((n) => n.includes(q))
          ? 2
          : -1;
    if (score >= 0) scored.push({ country, score, index });
  });
  return scored.sort((a, b) => a.score - b.score || a.index - b.index).map((s) => s.country);
}
