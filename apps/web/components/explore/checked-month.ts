/** "Aralık 2026" from "2026-12", for "Son kontrol: …" under Postcards' own content. */
export function checkedMonth(checked: string, locale: string): string {
  const [year, month] = checked.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1, 15)),
  );
}
