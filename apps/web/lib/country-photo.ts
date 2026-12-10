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

/** A copy for cards and stamps; shared with the phone (packages/core). */
export { cardPhoto } from '@postcards/core/facts';
