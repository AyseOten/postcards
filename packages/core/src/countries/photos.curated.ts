import type { CountryCode } from '../types';

/**
 * Hand-picked Unsplash photos (ADR 0030), shown instead of the Commons photo. Each one was
 * downloaded once, resized and is served from our own site (`apps/web/public/photos/`):
 * `<code>.jpg` up to 1600 px wide for the country page and `<code>-640.jpg` for cards.
 * `id` is the photo's id on unsplash.com, `author` the photographer's name for the credit.
 */
export interface CuratedPhoto {
  id: string;
  author: string;
  width: number;
  height: number;
}

export const CURATED_PHOTOS: Readonly<Partial<Record<CountryCode, CuratedPhoto>>> = {
  DE: { id: 'QJCdvy0_9sg', author: 'Nikolai Kolosov', width: 1600, height: 1200 },
  JP: { id: 'riZUikNDy4Q', author: 'Nathan Guan', width: 1600, height: 1066 },
  PT: { id: 'ifwpVvpk3oY', author: 'Pascal Bernardon', width: 1600, height: 937 },
  GR: { id: 'CD4Bpfzj5ro', author: 'Ken Cheung', width: 1600, height: 900 },
};
