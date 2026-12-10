'use client';

import { useMarks as useSharedMarks } from '@postcards/app';
import type { MarksRepository, TripsRepository } from '@postcards/data';
import { tripsRepository } from '../../lib/repositories';
import { useLocale } from '../I18nProvider';

/**
 * The shared `useMarks` (packages/app, ADR 0035) with the web's trips and language. Marking a
 * country "Gittim" adds an automatic trip there; pass null to turn that off.
 */
export function useMarks(
  repository: MarksRepository,
  trips: TripsRepository | null = tripsRepository,
) {
  return useSharedMarks(repository, trips, useLocale());
}
