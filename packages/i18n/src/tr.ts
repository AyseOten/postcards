/** Turkish strings. This is the default locale and the source of truth for message keys. */
export const tr = {
  app: {
    name: 'Postcards',
    tagline: 'Seyahat dünyan tek bir yerde',
  },
  home: {
    comingSoon: 'Haritan çok yakında burada.',
  },
  theme: {
    label: 'Tema',
    system: 'Sistem',
    light: 'Açık',
    dark: 'Koyu',
  },
  /** Traveler titles; keys are TravelerTitleId in @postcards/core (SPEC.md §5.4). */
  titles: {
    ready: 'Yola çıkmaya hazır',
    'weekend-explorer': 'Hafta Sonu Kâşifi',
    'passport-collector': 'Pasaport Koleksiyoncusu',
    'border-hunter': 'Sınır Avcısı',
    'world-traveler': 'Dünya Gezgini',
    'legendary-nomad': 'Efsane Göçebe',
  },
  /** Count and continent collections; region collections use `regions`. */
  collections: {
    'first-5': 'İlk 5 Ülke',
    'first-10': 'İlk 10 Ülke',
    'first-25': 'İlk 25 Ülke',
    'first-50': 'İlk 50 Ülke',
    'all-continents': 'Bütün Kıtalar',
  },
  /** Passport collection regions; keys are the region ids in @postcards/core. */
  regions: {
    mediterranean: 'Akdeniz',
    balkans: 'Balkanlar',
    nordic: 'İskandinavya ve Kuzey',
    'southeast-asia': 'Güneydoğu Asya',
    'south-america': 'Güney Amerika',
  },
} as const;
