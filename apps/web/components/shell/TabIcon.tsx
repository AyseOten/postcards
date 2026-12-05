import type { TabId } from '../../lib/tabs';

/** 24×24 outline icons drawn in currentColor. Decorative: the tab name is always shown. */
const PATHS: Record<TabId, string> = {
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
  trips: 'M21 3 3 10.5l7 2.5 2.5 7L21 3zM10 13l4.5-4.5',
  explore: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',
  friends:
    'M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7zM2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.8c1.8.8 3 2.6 3.5 5.2',
  passport:
    'M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM6 3v18M12 8.5a3 3 0 1 0 0 6a3 3 0 1 0 0-6zM10 17.5h4',
};

export function TabIcon({ tab, size = '1.5em' }: { tab: TabId; size?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[tab]} />
    </svg>
  );
}
