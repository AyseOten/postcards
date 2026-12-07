import type { CountryPhoto } from '@postcards/core/facts';

/**
 * A landscape photo sits beside the country on wide screens; a thin Wikivoyage banner (about
 * 7:1) runs across the top instead, because cropping it to a rectangle would lose most of it.
 */
export function photoShape(photo?: CountryPhoto): 'photo' | 'banner' | undefined {
  if (!photo) return undefined;
  return photo.width / photo.height > 3 ? 'banner' : 'photo';
}

/** Smaller copies for phones: Commons serves thumbnails 960, 1280 and 1920 px wide. */
export function photoSrcSet(photo: CountryPhoto): string | undefined {
  const match = /\/(\d+)px-[^/]+$/.exec(photo.url);
  if (!match) return undefined;
  return [960, 1280, 1920]
    .filter((width) => width <= photo.width)
    .map((width) => `${photo.url.replace(`/${match[1]}px-`, `/${width}px-`)} ${width}w`)
    .join(', ');
}
