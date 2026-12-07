import { listMarkable } from '@postcards/core';
import { getCountryFacts } from '@postcards/core/facts';
import type { CardPhoto } from '../components/explore/ExploreView';
import { cardPhoto } from './country-photo';

/**
 * A small photo per markable country, for cards and stamps (ADR 0022). Server only: the facts
 * stay on the server and only these URLs go to the browser.
 */
export function countryPhotos(width: 960 | 500): Record<string, CardPhoto> {
  const photos: Record<string, CardPhoto> = {};
  for (const country of listMarkable()) {
    const photo = getCountryFacts(country.code).photo;
    if (photo) {
      photos[country.code] = {
        src: cardPhoto(photo, width),
        ...(photo.focus ? { focus: photo.focus } : {}),
      };
    }
  }
  return photos;
}
