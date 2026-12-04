import type { MarkStatus } from '@postcards/core';

/** 24×24 outline icons drawn in currentColor: check (visited), house (lived), star (wishlist). */
const PATHS: Record<MarkStatus, string> = {
  visited: 'M5 12.5l4.5 4.5L19 7.5',
  lived: 'M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5',
  wishlist:
    'M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z',
};

/** Decorative: the status name is always shown next to it. */
export function StatusIcon({ status, className }: { status: MarkStatus; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="1.1em"
      height="1.1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[status]} />
    </svg>
  );
}
