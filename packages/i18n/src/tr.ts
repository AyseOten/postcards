/** Turkish strings. This is the default locale and the source of truth for message keys. */
export const tr = {
  app: {
    tagline: 'Seyahat dünyan tek bir yerde',
  },
  /** Mark statuses (SPEC.md §5.1, ADR 0003). `wishlistShort` is for chips and the legend. */
  status: {
    visited: 'Gittim',
    lived: 'Yaşadım',
    wishlist: 'Gitmek istiyorum',
    wishlistShort: 'İstiyorum',
  },
  map: {
    label: 'Dünya haritası',
    unmarked: 'İşaretlenmedi',
    /** Accessible name of a place on the map, e.g. "Japonya, Gittim". */
    placeLabel: '{place}, {status}',
    panelHint: 'Bir durum seç; seçili olana tekrar dokunursan kaldırılır.',
    change: 'Değiştir',
    hintMouse: 'Tıkla: Gittim · Sağ tık: diğer seçenekler',
    hintTouch: 'Dokun: Gittim · Basılı tut: diğer seçenekler',
    zoomIn: 'Yakınlaştır',
    zoomOut: 'Uzaklaştır',
    zoomReset: 'Bütün dünya',
    undo: 'Geri al',
    marked: '{place} · {status}',
    removed: '{place} kaldırıldı',
    close: 'Kapat',
    territory: '{place} · {owner} toprağı · işaretlenemez',
    disputed: '{place} · tartışmalı bölge · işaretlenemez',
    saveError: 'Kaydedilemedi. Tekrar dene.',
    legend: 'Lejant',
  },
  nav: {
    label: 'Ana menü',
    map: 'Harita',
    trips: 'Seyahatler',
    explore: 'Keşfet',
    friends: 'Arkadaşlar',
    passport: 'Pasaport',
  },
  /** "Coming soon" screens for tabs that are not built yet (SPEC.md §5.13). */
  comingSoon: {
    badge: 'Yakında',
    trips: 'Seyahatlerin yıl yıl bir zaman çizelgesinde: uçuşlar, rotalar ve geri sayım.',
    explore: 'Her ülke için kısa bir rehber ve "neler alınır" listeleri.',
    friends:
      'Haritanı bir arkadaşınla karşılaştır: ortak ülkeler ve birlikte gidebileceğiniz yerler.',
    passport: 'İstatistiklerin, damgaların ve koleksiyonların burada olacak.',
  },
  settings: {
    title: 'Ayarlar',
  },
  /** Country list under the map (SPEC.md §5.3). */
  list: {
    title: 'Ülkeler',
    summary: '{count} ülke · Dünya %{percent}',
    expand: 'Listeyi aç',
    collapse: 'Listeyi kapat',
    filter: 'Filtre',
    all: 'Tümü',
    visited: 'Gittiklerim',
    lived: 'Yaşadıklarım',
    wishlist: 'Gitmek istediklerim',
    search: 'Ülke ara',
    searchPlaceholder: 'Ülke ara…',
    noResults: 'Sonuç yok',
    progress: '{visited}/{total}',
    toggle: '{place}: {status}',
  },
  /** Continent names; keys are the continent codes in @postcards/core. */
  continents: {
    AF: 'Afrika',
    AN: 'Antarktika',
    AS: 'Asya',
    EU: 'Avrupa',
    NA: 'Kuzey Amerika',
    OC: 'Okyanusya',
    SA: 'Güney Amerika',
  },
  language: {
    label: 'Dil',
    switchTo: 'Dili değiştir: {language}',
  },
  theme: {
    label: 'Tema',
    system: 'Otomatik',
    light: 'Gündüz',
    dark: 'Gece',
    toDark: 'Gece moduna geç',
    toLight: 'Gündüz moduna geç',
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
