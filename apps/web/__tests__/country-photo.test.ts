import type { CountryPhoto } from '@postcards/core/facts';
import { cardPhoto, photoSrcSet } from '../lib/country-photo';

const photo = (url: string, width: number, height: number): CountryPhoto => ({
  url,
  page: 'https://commons.wikimedia.org/wiki/File:X.jpg',
  author: 'A',
  licence: 'CC BY-SA 4.0',
  width,
  height,
});

const thumb = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/X.jpg/1920px-X.jpg';

describe('country photo', () => {
  it('offers the smaller Commons thumbnails for phones', () => {
    expect(photoSrcSet(photo(thumb, 1920, 1280))).toBe(
      [
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/X.jpg/960px-X.jpg 960w',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/X.jpg/1280px-X.jpg 1280w',
        'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/X.jpg/1920px-X.jpg 1920w',
      ].join(', '),
    );
  });

  it('leaves an original file (no thumbnail) as it is', () => {
    const original = 'https://upload.wikimedia.org/wikipedia/commons/5/51/X_banner.jpg';
    expect(photoSrcSet(photo(original, 1800, 260))).toBeUndefined();
  });

  it('uses the 960 px copy for a country card, or the original when it is smaller', () => {
    expect(cardPhoto(photo(thumb, 1920, 1280))).toBe(
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/X.jpg/960px-X.jpg',
    );
    const original = 'https://upload.wikimedia.org/wikipedia/commons/5/51/X_banner.jpg';
    expect(cardPhoto(photo(original, 1800, 260))).toBe(original);
    const small = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/X.jpg/800px-X.jpg';
    expect(cardPhoto(photo(small, 800, 600))).toBe(small);
    expect(cardPhoto(photo(thumb, 1920, 1280), 500)).toBe(
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/42/X.jpg/500px-X.jpg',
    );
  });
});
