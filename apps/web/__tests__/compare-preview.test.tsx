import { getMessages } from '@postcards/i18n';
import { themes } from '@postcards/tokens';
import { generateMetadata } from '../app/[lang]/friends/compare/page';
import { previewFontSize, previewMap, previewText } from '../lib/og/compare-preview';

jest.mock('next/headers', () => ({
  headers: async () =>
    new Map([
      ['host', 'preview.example'],
      ['x-forwarded-proto', 'https'],
    ]),
}));

const tr = getMessages('tr');

describe('compare link preview (SPEC.md §5.12)', () => {
  it('says how many countries the friend has been to, without Antarctica', () => {
    const text = previewText(tr, { v: '1', n: 'Can', c: 'TR,JP,AQ,ZZ' });
    expect(text).toMatchObject({
      title: 'Can 2 ülke gezdi.',
      question: 'Sen kaç tane?',
      cta: tr.compare.ogCta,
      been: ['AQ', 'JP', 'TR'],
    });
  });

  it('uses "Arkadaşın" without a nickname and general text for a broken link', () => {
    expect(previewText(tr, { v: '1', c: 'JP' }).title).toBe('Arkadaşın 1 ülke gezdi.');
    expect(previewText(tr, { c: 'JP' })).toMatchObject({ title: tr.compare.ogGeneral, been: [] });
  });

  it('shrinks the text for long titles so it never overflows', () => {
    expect(previewFontSize('Can 2 ülke gezdi.')).toBe(58);
    expect(previewFontSize('Bartholomew Montgome has been to 2 countries.')).toBe(40);
  });

  it('paints only the friend’s countries in the compare color', () => {
    const svg = Buffer.from(previewMap(['JP']).split(',')[1] ?? '', 'base64').toString();
    const them = themes.light.compare.them.mapFill;
    expect(svg.match(new RegExp(`fill="${them}"`, 'g'))).toHaveLength(1);
    expect(svg).toContain('viewBox="0 0 1000 520"');
  });
});

describe('compare page metadata', () => {
  const props = (query: Record<string, string>) => ({
    params: Promise.resolve({ lang: 'tr' }),
    searchParams: Promise.resolve(query),
  });

  it('points the preview image at this site with the same codes, and is not indexed', async () => {
    const meta = await generateMetadata(props({ v: '1', n: 'Can', c: 'TR,JP', w: 'IS' }));
    expect(meta.title).toBe('Can 2 ülke gezdi. Sen kaç tane?');
    expect(meta.robots).toEqual({ index: false, follow: false });
    const images = meta.openGraph?.images as { url: string; alt: string }[];
    expect(images[0]?.url).toBe(
      'https://preview.example/api/og/compare?lang=tr&v=1&n=Can&c=JP,TR&w=IS',
    );
    expect(images[0]?.alt).toBe(tr.compare.ogAlt.replace('{name}', 'Can').replace('{count}', '2'));
  });

  it('has no preview image for a broken link', async () => {
    const meta = await generateMetadata(props({ c: 'JP' }));
    expect(meta.title).toBe(tr.compare.broken);
    expect(meta.openGraph).toBeUndefined();
  });
});
