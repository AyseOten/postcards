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
  language: {
    label: 'Language',
  },
  theme: {
    label: 'Theme',
    system: 'System',
    light: 'Light',
    dark: 'Dark',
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
