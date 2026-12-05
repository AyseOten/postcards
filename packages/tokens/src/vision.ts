import type { Hex } from './color';

/**
 * Color-vision simulation and color difference, to check that status colors stay apart for
 * people with color blindness (SPEC.md §5.1). Pure functions, no platform APIs.
 *
 * Simulation: Machado, Oliveira & Fernandes (2009), severity 1.0, applied in linear sRGB.
 * Difference: CIE76 ΔE in CIELAB (D65). Around 2.3 is "just noticeable"; above 10 two colors
 * read as clearly different.
 */
export const VISION_TYPES = ['normal', 'protanopia', 'deuteranopia', 'tritanopia'] as const;
export type VisionType = (typeof VISION_TYPES)[number];

type Matrix = readonly [number, number, number, number, number, number, number, number, number];

const MATRICES: Record<Exclude<VisionType, 'normal'>, Matrix> = {
  protanopia: [
    0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998,
  ],
  deuteranopia: [
    0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881,
  ],
  tritanopia: [
    1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039,
  ],
};

function rgb(hex: Hex): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}

const toLinear = (c: number) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Linear sRGB of a color as seen with the given vision type. */
function simulateLinear(hex: Hex, vision: VisionType): [number, number, number] {
  const [r, g, b] = rgb(hex).map(toLinear) as [number, number, number];
  if (vision === 'normal') return [r, g, b];
  const m = MATRICES[vision];
  return [
    clamp(m[0] * r + m[1] * g + m[2] * b),
    clamp(m[3] * r + m[4] * g + m[5] * b),
    clamp(m[6] * r + m[7] * g + m[8] * b),
  ];
}

/** CIELAB (D65) from linear sRGB. */
function lab([r, g, b]: [number, number, number]): [number, number, number] {
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [fx, fy, fz] = [f(x), f(y), f(z)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** CIE76 ΔE between two colors as seen with the given vision type. */
export function colorDifference(a: Hex, b: Hex, vision: VisionType = 'normal'): number {
  const [l1, a1, b1] = lab(simulateLinear(a, vision));
  const [l2, a2, b2] = lab(simulateLinear(b, vision));
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}
