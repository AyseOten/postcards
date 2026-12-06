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
    zoomReset: 'Başa dön',
    undo: 'Geri al',
    marked: '{place} · {status}',
    removed: '{place} kaldırıldı',
    close: 'Kapat',
    territory: '{place} · {owner} toprağı · işaretlenemez',
    disputed: '{place} · tartışmalı bölge · işaretlenemez',
    saveError: 'Kaydedilemedi. Tekrar dene.',
    legend: 'Lejant',
    view: 'Harita görünümü',
    beenOnly: 'Sadece gezdiklerim',
    beenLegend: 'Gezdiklerim',
    viewFlat: 'Düz',
    viewGlobe: 'Küre',
    globeLabel: 'Dünya küresi',
    /** Empty map (SPEC.md §5.16): a friendly first step instead of a bare map. */
    emptyTitle: 'İlk ülkeni ekle',
    emptyMouse: 'Gittiğin bir ülkeye tıkla',
    emptyTouch: 'Gittiğin bir ülkeye dokun',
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
  },
  settings: {
    title: 'Ayarlar',
  },
  /** Pasaport tab (SPEC.md §5.5). */
  /** Celebrations after a mark (SPEC.md §5.10). */
  celebrate: {
    /** Added to the toast after a new country, e.g. "Japonya · Gittim · 24. ülke!". */
    newCountry: '{text} · {count}. ülke!',
    continent: '{count}. kıta açıldı',
    collection: 'Koleksiyon tamamlandı',
    title: 'Yeni unvan',
    titleName: '{title} oldun!',
    also: 'Ayrıca',
    continue: 'Devam',
  },
  passport: {
    title: 'Pasaportum',
    firstTrip: 'İlk yolculuk',
    numbers: 'Sayılarla',
    mostContinent: 'En çok gezdiğin kıta',
    latest: 'Son eklenen',
    livedCount: 'Yaşadığın ülke',
    wishlistCount: 'Hayal listesi',
    stamps: 'Damgalar',
    filter: 'Kıtaya göre',
    all: 'Tümü',
    emptyStamps: 'İlk damganı haritadan kazan',
    toMap: 'Haritaya git',
    special: 'Özel damgalar',
    polar: 'Kutup Damgası',
    polarNote: 'Antarktika · ülke sayılmaz',
    collections: 'Koleksiyonlar',
    progress: '{current}/{total}',
    completedOn: '{date} tamamlandı',
    missing: 'Sıradakiler',
    more: '+{count}',
  },
  /** Travel summary above the map (SPEC.md §5.4). Labels sit under big numbers. */
  stats: {
    label: 'Seyahat özetin',
    title: 'Unvanın',
    countries: 'Ülke',
    world: 'Dünya',
    worldValue: '%{percent}',
    continents: 'Kıta',
    continentsValue: '{count}/{total}',
  },
  /** Country detail (SPEC.md §5.2): opens from "Detay" in the status menu. */
  detail: {
    open: 'Detay',
    close: 'Kapat',
    status: 'Durum',
    schengen: 'Schengen ülkesi',
    stamp: 'Pasaport damgan',
    noStamp: 'Gittiğinde damgan burada olacak',
    year: 'İlk ziyaret yılı',
    yearNone: 'Seçilmedi',
    note: 'Not',
    notePlaceholder: 'Bu ülkeden aklında kalan bir an…',
    noteCount: '{count}/{max}',
    noteTooLong: 'Not en fazla {max} karakter olabilir.',
    saved: 'Kaydedildi',
  },
  /** "Bu yıl" card under the map: what was added to the map this calendar year. */
  year: {
    title: 'Bu yıl',
    subtitle: '{year} yılında ilk kez gittiğin ülkeler',
    newCountries: 'Yeni ülke',
    none: 'Bu yıl ilk kez gittiğin bir ülke yok.',
    byMarkedYear:
      'Yılını seçmediğin {count} ülke, haritaya eklediğin yıla göre sayıldı. Ülkeye dokunup "Detay"dan yılı değiştirebilirsin.',
  },
  /** Country list under the map (SPEC.md §5.3). */
  list: {
    title: 'Ülkeler',
    expand: 'Listeyi aç',
    collapse: 'Listeyi kapat',
    filter: 'Filtre',
    all: 'Tümü',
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
    schengen: 'Schengen Bölgesi',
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
