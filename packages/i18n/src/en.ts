import type { Messages } from './types';

export const en: Messages = {
  app: {
    tagline: 'Your travel world in one place',
  },
  status: {
    visited: 'Visited',
    lived: 'Lived',
    wishlist: 'Want to go',
    wishlistShort: 'Want to go',
  },
  map: {
    label: 'World map',
    unmarked: 'Not marked',
    placeLabel: '{place}, {status}',
    panelHint: 'Pick a status; tap the selected one again to remove it.',
    tapHint: 'Tap a country to change its status',
    undo: 'Undo',
    marked: '{place} · {status}',
    removed: '{place} removed',
    close: 'Close',
    territory: '{place} · territory of {owner} · cannot be marked',
    disputed: '{place} · disputed area · cannot be marked',
    saveError: 'Could not save. Try again.',
    legend: 'Legend',
  },
  nav: {
    label: 'Main',
    map: 'Map',
    trips: 'Trips',
    explore: 'Explore',
    friends: 'Friends',
    passport: 'Passport',
  },
  comingSoon: {
    badge: 'Coming soon',
    trips: 'Your trips on a timeline, year by year: flights, routes and countdowns.',
    explore: 'A quick guide and "what to buy" lists for every country.',
    friends: 'Compare maps with a friend: shared countries and places to go together.',
    passport: 'Your stats, stamps and collections will live here.',
  },
  settings: {
    title: 'Settings',
  },
  language: {
    label: 'Language',
  },
  theme: {
    label: 'Theme',
    system: 'Auto',
    light: 'Light',
    dark: 'Dark',
    toDark: 'Switch to dark mode',
    toLight: 'Switch to light mode',
  },
  titles: {
    ready: 'Ready to Go',
    'weekend-explorer': 'Weekend Explorer',
    'passport-collector': 'Passport Collector',
    'border-hunter': 'Border Hunter',
    'world-traveler': 'World Traveler',
    'legendary-nomad': 'Legendary Nomad',
  },
  collections: {
    'first-5': 'First 5 Countries',
    'first-10': 'First 10 Countries',
    'first-25': 'First 25 Countries',
    'first-50': 'First 50 Countries',
    'all-continents': 'All Continents',
  },
  regions: {
    mediterranean: 'Mediterranean',
    balkans: 'Balkans',
    nordic: 'Scandinavia & Nordics',
    'southeast-asia': 'Southeast Asia',
    'south-america': 'South America',
  },
};
