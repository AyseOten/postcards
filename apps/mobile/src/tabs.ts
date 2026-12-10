import type { TabIconKey } from '@postcards/tokens';

/** The five tabs in the web's order (ARCHITECTURE.md §3, Phase 6 spec §5). */
export const TAB_ROUTES: readonly { name: string; tab: TabIconKey }[] = [
  { name: 'index', tab: 'map' },
  { name: 'trips', tab: 'trips' },
  { name: 'explore', tab: 'explore' },
  { name: 'friends', tab: 'friends' },
  { name: 'passport', tab: 'passport' },
];
