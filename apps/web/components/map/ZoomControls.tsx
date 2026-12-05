'use client';

import { useMessages } from '../I18nProvider';
import styles from './ZoomControls.module.css';

const ICONS = {
  in: 'M12 5v14M5 12h14',
  out: 'M5 12h14',
  reset:
    'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9M12 3c-2.5 2.5-3.8 5.5-3.8 9s1.3 6.5 3.8 9',
};

interface ZoomControlsProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}

/** + / − / whole world, in the corner of the map (SPEC.md §5.1). */
export function ZoomControls({ zoom, onZoomIn, onZoomOut, onReset }: ZoomControlsProps) {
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
        aria-hidden="true"
        focusable="false"
      >
        <path d={ICONS[key]} />
      </svg>
    </button>
  );
  return (
    <div className={styles.controls} onPointerDown={(event) => event.stopPropagation()}>
      {button('in', messages.map.zoomIn, onZoomIn, zoom >= 8)}
      {button('out', messages.map.zoomOut, onZoomOut, zoom <= 1)}
      {button('reset', messages.map.zoomReset, onReset, zoom <= 1)}
    </div>
  );
}
