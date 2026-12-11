import {
  nativeMinTapSize,
  nativeRadii,
  nativeSpacing,
  nativeFontFamily,
  nativeTextStyles,
  nativeWeight,
  px,
} from './native';
import { radii, spacing, textStyles } from './scale';

describe('Native tokens (Phase 6 spec §3)', () => {
  it('turns px strings into numbers and refuses other units', () => {
    expect(px('16px')).toBe(16);
    expect(px('0.5px')).toBe(0.5);
    expect(() => px('1rem')).toThrow('Not a px value');
    expect(() => px('50%')).toThrow();
  });

  it('keeps every key of the web scales, with the same sizes', () => {
    expect(Object.keys(nativeSpacing)).toEqual(Object.keys(spacing));
    expect(Object.keys(nativeRadii)).toEqual(Object.keys(radii));
    expect(Object.keys(nativeTextStyles)).toEqual(Object.keys(textStyles));
    expect(nativeSpacing.md).toBe(16);
    expect(nativeRadii.full).toBe(9999);
    expect(nativeMinTapSize).toBe(44);
  });

  it('turns letter spacing in em into points for the font size', () => {
    expect(nativeTextStyles.displayLg).toEqual({
      fontSize: 40,
      lineHeight: 48,
      fontWeight: '800',
      letterSpacing: -0.8,
      fontFamily: 'PlusJakartaSans-800',
    });
    expect(nativeTextStyles.bodyMd.letterSpacing).toBe(0);
  });

  it('gives every text style the brand font file of its weight (2026-12-11)', () => {
    for (const style of Object.values(nativeTextStyles)) {
      expect(style.fontFamily).toBe(nativeFontFamily[style.fontWeight]);
    }
    expect(nativeWeight('700')).toEqual({ fontWeight: '700', fontFamily: 'PlusJakartaSans-700' });
  });
});
