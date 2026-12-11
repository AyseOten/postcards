import type { ImageSourcePropType } from 'react-native';
import photo_de from '../assets/photos/de.jpg';
import photo_de_640 from '../assets/photos/de-640.jpg';
import photo_gr from '../assets/photos/gr.jpg';
import photo_gr_640 from '../assets/photos/gr-640.jpg';
import photo_jp from '../assets/photos/jp.jpg';
import photo_jp_640 from '../assets/photos/jp-640.jpg';
import photo_pt from '../assets/photos/pt.jpg';
import photo_pt_640 from '../assets/photos/pt-640.jpg';

/**
 * The country photos the web serves from its own folder (/photos/…, ADR 0030), bundled with the
 * app (2026-12-11: the phone could not reach them, so the stop photo stayed empty). Commons photos
 * keep their web address.
 */
const LOCAL: Record<string, ImageSourcePropType> = {
  '/photos/de.jpg': photo_de,
  '/photos/de-640.jpg': photo_de_640,
  '/photos/gr.jpg': photo_gr,
  '/photos/gr-640.jpg': photo_gr_640,
  '/photos/jp.jpg': photo_jp,
  '/photos/jp-640.jpg': photo_jp_640,
  '/photos/pt.jpg': photo_pt,
  '/photos/pt-640.jpg': photo_pt_640,
};

/** An Image source for a photo address from the country facts. */
export function photoSource(url: string): ImageSourcePropType {
  return LOCAL[url] ?? { uri: url };
}
