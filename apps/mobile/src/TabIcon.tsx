import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { TAB_ICON_PATHS, type TabIconKey } from '@postcards/tokens';

/** The same outline icons as the web's tab bar. Decorative: the label is always shown. */
export function TabIcon({
  tab,
  color,
  size,
}: {
  tab: TabIconKey;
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
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessible={false}
    >
      <Path d={TAB_ICON_PATHS[tab]} />
    </Svg>
  );
}
