import { listMarkable } from '@postcards/core';
import { getCountryFacts } from '@postcards/core/facts';
import type { CardPhoto } from '../components/explore/ExploreView';
import type { StopPhoto } from '../components/trips/StopCard';
import { cardPhoto, photoSrcSet } from './country-photo';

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

/**
 * A photo per markable country for the trip page's stop cards (2026-12-10 design), with the
 * credit its licence asks for (ADR 0022): about 50 kB, since the trip itself is on the device and
 * the server cannot know its countries.
 */
export function stopPhotos(): Record<string, StopPhoto> {
  const photos: Record<string, StopPhoto> = {};
  for (const country of listMarkable()) {
    const photo = getCountryFacts(country.code).photo;
    if (!photo) continue;
    const srcSet = photoSrcSet(photo);
    photos[country.code] = {
      src: cardPhoto(photo, 960),
      ...(srcSet ? { srcSet } : {}),
      ...(photo.focus ? { focus: photo.focus } : {}),
      author: photo.author,
      licence: photo.licence,
      page: photo.page,
    };
  }
  return photos;
}
