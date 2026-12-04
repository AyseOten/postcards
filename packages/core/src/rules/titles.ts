/** Traveler titles by number of countries visited or lived in (SPEC.md §5.4). Names come from i18n. */
export const TRAVELER_TITLES = [
  { id: 'ready', minCountries: 0 }, // Yola çıkmaya hazır
  { id: 'weekend-explorer', minCountries: 1 }, // Hafta Sonu Kâşifi
  { id: 'passport-collector', minCountries: 5 }, // Pasaport Koleksiyoncusu
  { id: 'border-hunter', minCountries: 15 }, // Sınır Avcısı
  { id: 'world-traveler', minCountries: 30 }, // Dünya Gezgini
  { id: 'legendary-nomad', minCountries: 50 }, // Efsane Göçebe
] as const;

export type TravelerTitleId = (typeof TRAVELER_TITLES)[number]['id'];

/** The title for a number of countries visited or lived in. */
export function getTravelerTitle(countriesVisited: number): TravelerTitleId {
  if (!Number.isInteger(countriesVisited) || countriesVisited < 0) {
    throw new RangeError(`Expected a whole number ≥ 0, got ${countriesVisited}`);
  }
  let title: TravelerTitleId = 'ready';
  for (const candidate of TRAVELER_TITLES) {
    if (countriesVisited >= candidate.minCountries) title = candidate.id;
  }
  return title;
}
