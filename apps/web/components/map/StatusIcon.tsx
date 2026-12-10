import type { MarkStatus } from '@postcards/core';
import { STATUS_ICON_PATHS } from '@postcards/tokens';

/** 24×24 outline icons drawn in currentColor, shared with the phone (packages/tokens). */
const PATHS: Record<MarkStatus, string> = STATUS_ICON_PATHS;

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
