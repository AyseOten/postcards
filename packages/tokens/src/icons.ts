/**
 * 24×24 outline icon paths shared by web and mobile, drawn with a 1.8 stroke in the text
 * colour. Decorative: the tab name is always shown next to them.
 */
export const TAB_ICON_PATHS = {
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
  trips: 'M21 3 3 10.5l7 2.5 2.5 7L21 3zM10 13l4.5-4.5',
  explore: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',
  friends:
    'M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7zM2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.8c1.8.8 3 2.6 3.5 5.2',
  passport:
    'M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM6 3v18M12 8.5a3 3 0 1 0 0 6a3 3 0 1 0 0-6zM10 17.5h4',
} as const;

export type TabIconKey = keyof typeof TAB_ICON_PATHS;

/** Check (visited), house (lived), star (wishlist): the mark statuses' outline icons. */
export const STATUS_ICON_PATHS = {
  visited: 'M5 12.5l4.5 4.5L19 7.5',
  lived: 'M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5',
  wishlist: 'M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z',
} as const;

/** The trip cards' title icons (2026-12-10 web design), shared with the phone. */
export const CARD_ICON_PATHS = {
  checklist: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  payments: 'M3 7h18v10H3zM3 10h18M7 14h3',
  weather:
    'M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  bookings:
    'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 6v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-6zM10 5v14',
  documents: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
} as const;

export type CardIconKey = keyof typeof CARD_ICON_PATHS;
