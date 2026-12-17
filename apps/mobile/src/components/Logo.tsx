// The UniEnable "Open arms" mark (startingkit/design/logo/logo.svg), drawn with react-native-svg.
// Decoration only: the word "UniEnable" next to it is what screen readers read.
import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { C } from '../theme';

/** Props of Logo. */
export interface LogoProps {
  /** Width and height in logical units. Figma: 42. */
  size?: number;
}

/**
 * The logo mark.
 * @param props - The size.
 * @returns The mark, hidden from screen readers.
 */
export function Logo({ size = 42 }: LogoProps): React.JSX.Element {
  return (
    <Svg width={size} height={size} viewBox="0 0 176 176" accessible={false} importantForAccessibility="no-hide-descendants">
      <Rect width={176} height={176} rx={40} fill={C.logoBlue} />
      <Circle cx={88} cy={51.3} r={16.5} fill={C.logoTeal} />
      <Path d="M47.7 80.7 V95.3 A40.3 40.3 0 0 0 128.3 95.3 V80.7" fill="none" stroke={C.paper} strokeWidth={20.2} strokeLinecap="round" />
    </Svg>
  );
}
