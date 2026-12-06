import type { RatingCategory } from '@postcards/core';

/** 24×24 line icons drawn in currentColor, one per rating category (Phase 2 spec §5.2). */
const PATHS: Record<RatingCategory, string> = {
  // a shopping bag
  shopping: 'M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8',
  // two mountains and a sun
  nature: 'M3 19l6-9 4 6 2-3 6 6zM17 5.5a1.5 1.5 0 1 0 0 .01',
  // a bowl with chopsticks
  food: 'M4 12h16a8 8 0 0 1-16 0zM13 3l-3 8M18 4l-4 7',
  // a classical building
  culture: 'M3 9l9-5 9 5zM5 9v8M9.5 9v8M14.5 9v8M19 9v8M3 20h18',
  // a coin
  budget:
    'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17zM14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1.2 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5v1.5M12 16v1.5',
  // a tram
  transport:
    'M7 4h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM5 11h14M9 14h.01M15 14h.01M8 17l-2 3M16 17l2 3',
  // a stroller
  kids: 'M3.5 5h2.5l2 7h11a7 7 0 0 0-7-7v7M8 12l1.5 4.5h7L18 12M9.5 19.5a1.5 1.5 0 1 0 0 .01M16 19.5a1.5 1.5 0 1 0 0 .01',
  // sparkles
  cleanliness:
    'M10 4l1.5 4.5L16 10l-4.5 1.5L10 16l-1.5-4.5L4 10l4.5-1.5zM18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8z',
  // a shield with a check
  safety: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6zM9 12l2 2 4-4',
};

/** Decorative: the category name is always shown next to it. */
export function RatingIcon({ category }: { category: RatingCategory }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1.25em"
      height="1.25em"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[category]} />
    </svg>
  );
}
