import { TAB_ICON_PATHS } from '@postcards/tokens';
import type { TabId } from '../../lib/tabs';

/** The shared outline icons, drawn in currentColor. Decorative: the tab name is always shown. */
const PATHS: Record<TabId, string> = TAB_ICON_PATHS;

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
