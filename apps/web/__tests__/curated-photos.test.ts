import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { getCountryFacts } from '@postcards/core/facts';
import { CURATED_PHOTOS } from '../../../packages/core/src/countries/photos.curated';
import { cardPhoto, photoSrcSet } from '../lib/country-photo';

describe('hand-picked Unsplash photos (ADR 0030)', () => {
  it('ships both copies of every curated photo in public/photos', () => {
    for (const code of Object.keys(CURATED_PHOTOS)) {
      const lc = code.toLowerCase();
      for (const file of [`${lc}.jpg`, `${lc}-640.jpg`]) {
        expect([code, existsSync(join(__dirname, '..', 'public', 'photos', file))]).toEqual([
          code,
          true,
        ]);
      }
    }
  });

  it('uses the small copy on cards and offers both to the browser', () => {
    const photo = getCountryFacts('JP').photo;
    if (!photo) throw new Error('Japan has a photo');
    expect(cardPhoto(photo)).toBe('/photos/jp-640.jpg');
    expect(photoSrcSet(photo)).toBe(`/photos/jp-640.jpg 640w, /photos/jp.jpg ${photo.width}w`);
  });
});
