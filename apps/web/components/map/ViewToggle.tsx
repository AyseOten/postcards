'use client';

import { useMessages } from '../I18nProvider';
import styles from './ViewToggle.module.css';

export type MapMode = 'flat' | 'globe';

const ICONS: Record<MapMode, string> = {
  // A folded map.
  flat: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
  // A globe with a meridian and the equator.
  globe:
    'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9M12 3c-2.5 2.5-3.8 5.5-3.8 9s1.3 6.5 3.8 9',
};

/** "Düz | Küre" switch in the map's top corner (SPEC.md §5.1). */
export function ViewToggle({
  mode,
  onChange,
}: {
  mode: MapMode;
  onChange: (mode: MapMode) => void;
}) {
  const messages = useMessages();
  const label = { flat: messages.map.viewFlat, globe: messages.map.viewGlobe };
  return (
    <div
      className={styles.toggle}
      role="group"
      aria-label={messages.map.view}
      onPointerDown={(event) => event.stopPropagation()}
    >
      {(['flat', 'globe'] as const).map((option) => (
        <button
          key={option}
          type="button"
          className={styles.option}
          aria-pressed={mode === option}
          onClick={(event) => {
            event.stopPropagation();
            onChange(option);
          }}
        >
          <svg
            viewBox="0 0 24 24"
            width="1.05em"
            height="1.05em"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
          >
            <path d={ICONS[option]} />
          </svg>
          {label[option]}
        </button>
      ))}
    </div>
  );
}
