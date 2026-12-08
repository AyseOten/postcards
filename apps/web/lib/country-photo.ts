import type { CountryPhoto } from '@postcards/core/facts';

/** Smaller copies for phones: Commons serves thumbnails 960, 1280 and 1920 px wide. */
export function photoSrcSet(photo: CountryPhoto): string | undefined {
  // Our own Unsplash copies (ADR 0030): a 640 px card copy and the full one.
  if (photo.url.startsWith('/photos/'))
    return `${photo.url.replace(/\.jpg$/, '-640.jpg')} 640w, ${photo.url} ${photo.width}w`;
  const match = /\/(\d+)px-[^/]+$/.exec(photo.url);
  if (!match) return undefined;
  return [960, 1280, 1920]
    .filter((width) => width <= photo.width)
    .map((width) => `${photo.url.replace(`/${match[1]}px-`, `/${width}px-`)} ${width}w`)
    .join(', ');
}

/** A Commons copy `width` px wide (or the original when smaller): 960 for cards, 500 for stamps. */
export function cardPhoto(photo: CountryPhoto, width: 960 | 500 = 960): string {
  if (photo.url.startsWith('/photos/')) return photo.url.replace(/\.jpg$/, '-640.jpg');
  const match = /\/(\d+)px-[^/]+$/.exec(photo.url);
  if (!match || photo.width <= width) return photo.url;
  return photo.url.replace(`/${match[1]}px-`, `/${width}px-`);
}
