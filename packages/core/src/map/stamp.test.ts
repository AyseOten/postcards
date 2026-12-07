import { getMapDots } from './index';
import { getStampShape } from './stamp';

const box = (viewBox: string) => viewBox.split(' ').map(Number) as [number, number, number, number];

describe('getStampShape (Phase 1 spec §5.5)', () => {
  it('frames a country outline with a little room around it', () => {
    const italy = getStampShape('IT');
    expect(italy?.d.startsWith('M')).toBe(true);
    const [, , w, h] = box(italy?.viewBox ?? '');
    expect(w).toBeGreaterThan(10);
    expect(h).toBeGreaterThan(w); // Italy is taller than wide.
  });

  it('leaves out faraway parts: the US stamp shows the lower 48, not Alaska and Hawaii', () => {
    const [x, , w, h] = box(getStampShape('US')?.viewBox ?? '');
    // Alaska reaches far west of x 150 on the map; the lower 48 start east of it.
    expect(x).toBeGreaterThan(150);
    expect(w / h).toBeGreaterThan(1.5);
  });

  it('keeps nearby islands: Sicily and Sardinia, Hokkaido, Corsica', () => {
    const rings = (code: string) => (getStampShape(code)?.d.match(/M/g) ?? []).length;
    expect(rings('IT')).toBeGreaterThan(2);
    expect(rings('JP')).toBeGreaterThan(2);
    expect(rings('FR')).toBe(2); // mainland and Corsica, not French Guiana
  });

  it('has no outline for places drawn as dots', () => {
    const dot = getMapDots()[0];
    expect(dot && getStampShape(dot.code)).toBeUndefined();
  });
});
