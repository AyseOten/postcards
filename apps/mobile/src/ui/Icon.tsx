import type { ComponentProps } from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

export type IconName = ComponentProps<typeof MaterialIcons>['name'];

/**
 * An icon from the Material set (the owner's Stitch designs use Material Symbols; 2026-12-11:
 * the app had letters like "⋯" and "▾" instead of icons). Decorative: the button or row around it
 * carries the label.
 */
export function Icon({ name, size = 18, color }: { name: IconName; size?: number; color: string }) {
  return (
    <MaterialIcons
      name={name}
      size={size}
      color={color}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
