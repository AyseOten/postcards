/**
 * React logic shared by the web and the phone (ADR 0035): the data hooks and the "data changed"
 * signal. It may use React, never the DOM or React Native, and gets its repositories as
 * arguments, so each app wires its own storage.
 */
export { notifyDataChanged, useDataVersion } from './data-changed';
export { checkedMonth } from './checked-month';
export { newId } from './id';
export { defaultHomeCurrency, money } from './money';
export { formatDateRange, formatShortRange, tripCountdown } from './trip-text';
export { useLists } from './useLists';
export { useMarks } from './useMarks';
export { useMemories } from './useMemories';
export { useRatings } from './useRatings';
export { useCommunityRatings } from './useCommunityRatings';
export { useBusy } from './useBusy';
export { useTrips } from './useTrips';
