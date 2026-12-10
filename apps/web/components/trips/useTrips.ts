'use client';

import { useTrips as useSharedTrips } from '@postcards/app';
import type { MarksRepository, TripsRepository } from '@postcards/data';
import { marksRepository } from '../../lib/repositories';

/**
 * The shared `useTrips` (packages/app, ADR 0035) with the web's marks: first-visit years follow
 * the trips; pass null to turn that off.
 */
export function useTrips(
  repository: TripsRepository,
  marks: MarksRepository | null = marksRepository,
) {
  return useSharedTrips(repository, marks);
}
