'use client';

import { useEffect, useState } from 'react';
import type { CommunityScore, CountryCode } from '@postcards/core';
import type { CommunityRatingsRepository } from '@postcards/data';

/**
 * Everyone's averages for a country (Phase 2 spec §6). `undefined` while loading or offline: the
 * UI then shows no community line at all; [] means "not enough ratings yet".
 */
export function useCommunityRatings(
  repository: CommunityRatingsRepository,
  code: CountryCode,
): CommunityScore[] | undefined {
  const [state, setState] = useState<{ code: CountryCode; scores?: CommunityScore[] }>({ code });
  useEffect(() => {
    let active = true;
    repository.forCountry(code).then((scores) => {
      if (active) setState({ code, scores });
    });
    return () => {
      active = false;
    };
  }, [repository, code]);
  return state.code === code ? state.scores : undefined;
}
