import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { MarkStatus } from '@postcards/core';
import { STATUS_ICON_PATHS } from '@postcards/tokens';

/** Check, house and star, the same icons as the web (2026-12-10: not "G Y İ"). Decorative. */
export function StatusIcon({
  status,
  color,
  size,
}: {
  status: MarkStatus;
  color: ColorValue;
  size: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessible={false}
    >
      <Path d={STATUS_ICON_PATHS[status]} />
    </Svg>
  );
}
