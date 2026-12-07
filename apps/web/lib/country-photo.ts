import type { CountryPhoto } from '@postcards/core/facts';

/** Smaller copies for phones: Commons serves thumbnails 960, 1280 and 1920 px wide. */
export function photoSrcSet(photo: CountryPhoto): string | undefined {
  const match = /\/(\d+)px-[^/]+$/.exec(photo.url);
  if (!match) return undefined;
  return [960, 1280, 1920]
    .filter((width) => width <= photo.width)
    .map((width) => `${photo.url.replace(`/${match[1]}px-`, `/${width}px-`)} ${width}w`)
    .join(', ');
}

/** A Commons copy `width` px wide (or the original when smaller): 960 for cards, 500 for stamps. */
export function cardPhoto(photo: CountryPhoto, width: 960 | 500 = 960): string {
  const match = /\/(\d+)px-[^/]+$/.exec(photo.url);
  if (!match || photo.width <= width) return photo.url;
  return photo.url.replace(`/${match[1]}px-`, `/${width}px-`);
}
