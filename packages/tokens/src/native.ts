/**
 * The same scales as numbers, for React Native's StyleSheet (Phase 6 spec §3): the web reads
 * CSS strings ("16px"), the phone needs density-independent numbers (16).
 */
import { minTapSize, radii, spacing, textStyles, type TextStyle } from './scale';

/** "16px" → 16. Throws on any other unit, so a new token in rem or % cannot slip through. */
export function px(value: string): number {
  const match = /^(-?\d+(?:\.\d+)?)px$/.exec(value);
  if (!match) throw new Error(`Not a px value: ${value}`);
  return Number(match[1]);
}

function numbers<K extends string>(scale: Readonly<Record<K, string>>): Record<K, number> {
  return Object.fromEntries(Object.entries(scale).map(([k, v]) => [k, px(v as string)])) as Record<
    K,
    number
  >;
}

export interface NativeTextStyle {
  fontSize: number;
  lineHeight: number;
  /** React Native takes the weight as a string, like CSS. */
  fontWeight: '400' | '500' | '600' | '700' | '800';
  /** In points: CSS "em" times the font size. */
  letterSpacing: number;
  /** The brand font file for this weight (see nativeFontFamily). */
  fontFamily: string;
}

type NativeWeight = NativeTextStyle['fontWeight'];

/**
 * Plus Jakarta Sans on the phone, one registered name per weight (2026-12-11: the phone used the
 * system font; the owner's designs use this one). React Native cannot pick a weight inside a
 * custom font family, so each weight is its own file; the app loads them under these names.
 */
export const nativeFontFamily: Record<NativeWeight, string> = {
  '400': 'PlusJakartaSans-400',
  '500': 'PlusJakartaSans-500',
  '600': 'PlusJakartaSans-600',
  '700': 'PlusJakartaSans-700',
  '800': 'PlusJakartaSans-800',
};

/** A weight with its font file, for styles that set their own weight. */
export function nativeWeight(weight: NativeWeight): {
  fontWeight: NativeWeight;
  fontFamily: string;
} {
  return { fontWeight: weight, fontFamily: nativeFontFamily[weight] };
}

function nativeText(style: TextStyle): NativeTextStyle {
  const fontSize = px(style.fontSize);
  const em = style.letterSpacing === '0' ? 0 : Number(style.letterSpacing.replace(/em$/, ''));
  return {
    fontSize,
    lineHeight: px(style.lineHeight),
    fontWeight: style.fontWeight as NativeTextStyle['fontWeight'],
    letterSpacing: Math.round(em * fontSize * 100) / 100,
    fontFamily: nativeFontFamily[style.fontWeight as NativeWeight],
  };
}

export const nativeSpacing = numbers(spacing);
export const nativeRadii = numbers(radii);
export const nativeMinTapSize = px(minTapSize);
/**
 * The phone's type scale, from the owner's Stitch mobile designs (2026-12-11: small labels were
 * bold and widely spaced, the page title too large). The web keeps its own scale.
 */
const MOBILE_TEXT: Partial<Record<keyof typeof textStyles, TextStyle>> = {
  headlineLg: { fontSize: '24px', lineHeight: '30px', fontWeight: '700', letterSpacing: '-0.0125em' },
  headlineSm: { fontSize: '20px', lineHeight: '26px', fontWeight: '700', letterSpacing: '-0.01em' },
  titleMd: { fontSize: '17px', lineHeight: '22px', fontWeight: '600', letterSpacing: '-0.006em' },
  bodyLg: { fontSize: '15px', lineHeight: '22px', fontWeight: '400', letterSpacing: '0' },
  bodyMd: { fontSize: '14px', lineHeight: '20px', fontWeight: '400', letterSpacing: '0' },
  labelMd: { fontSize: '12px', lineHeight: '16px', fontWeight: '600', letterSpacing: '0' },
  labelSm: { fontSize: '11px', lineHeight: '14px', fontWeight: '500', letterSpacing: '0.009em' },
};

export const nativeTextStyles = Object.fromEntries(
  Object.entries(textStyles).map(([k, v]) => [
    k,
    nativeText(MOBILE_TEXT[k as keyof typeof textStyles] ?? v),
  ]),
) as Record<keyof typeof textStyles, NativeTextStyle>;
