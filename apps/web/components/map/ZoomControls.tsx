'use client';

import { useMessages } from '../I18nProvider';
import styles from './ZoomControls.module.css';

const ICONS = {
  in: 'M12 5v14M5 12h14',
  out: 'M5 12h14',
  // A house: back to the start view.
  reset: 'M4 11l8-7 8 7M6 9.5V20h12V9.5',
};

interface ZoomControlsProps {
  canZoomIn: boolean;
  canZoomOut: boolean;
  /** True while the start view is shown; the reset button is then disabled. */
  atHome: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}

/** + / − / back to start, in the corner of the map (SPEC.md §5.1). */
export function ZoomControls({
  canZoomIn,
  canZoomOut,
  atHome,
  onZoomIn,
  onZoomOut,
  onReset,
}: ZoomControlsProps) {
  const messages = useMessages();
  const button = (
    key: keyof typeof ICONS,
    label: string,
    onClick: () => void,
    disabled: boolean,
  ) => (
    <button
      type="button"
      className={styles.button}
      data-key={key}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
    >
      <svg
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
        <path d={ICONS[key]} />
      </svg>
    </button>
  );
  return (
    <div className={styles.controls} onPointerDown={(event) => event.stopPropagation()}>
      {button('in', messages.map.zoomIn, onZoomIn, !canZoomIn)}
      {button('out', messages.map.zoomOut, onZoomOut, !canZoomOut)}
      {button('reset', messages.map.zoomReset, onReset, atHome)}
    </div>
  );
}
