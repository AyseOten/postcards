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
}

function nativeText(style: TextStyle): NativeTextStyle {
  const fontSize = px(style.fontSize);
  const em = style.letterSpacing === '0' ? 0 : Number(style.letterSpacing.replace(/em$/, ''));
  return {
    fontSize,
    lineHeight: px(style.lineHeight),
    fontWeight: style.fontWeight as NativeTextStyle['fontWeight'],
    letterSpacing: Math.round(em * fontSize * 100) / 100,
  };
}

export const nativeSpacing = numbers(spacing);
export const nativeRadii = numbers(radii);
export const nativeMinTapSize = px(minTapSize);
export const nativeTextStyles = Object.fromEntries(
  Object.entries(textStyles).map(([k, v]) => [k, nativeText(v)]),
) as Record<keyof typeof textStyles, NativeTextStyle>;
