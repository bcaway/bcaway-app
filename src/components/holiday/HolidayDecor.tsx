import React from 'react';
import { View, StyleProp, ViewStyle } from 'react-native';
import Svg, { Path, Circle, Rect, Defs, Pattern } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';

/**
 * Crisp diagonal candy-cane stripe accent bar for the top of cards or headers.
 */
export function CandyCaneStripe({
  height = 5,
  style,
}: {
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { isDark } = useTheme();
  const red = isDark ? '#EF4444' : '#C81E2B';
  const green = isDark ? '#22C55E' : '#15803D';
  const white = isDark ? '#E2F1FF' : '#FFFFFF';

  return (
    <View style={[{ width: '100%', height, overflow: 'hidden' }, style]} pointerEvents="none">
      <Svg width="100%" height={height}>
        <Defs>
          <Pattern
            id="candyPattern"
            width={24}
            height={24}
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <Rect x={0} y={0} width={8} height={24} fill={red} />
            <Rect x={8} y={0} width={6} height={24} fill={white} />
            <Rect x={14} y={0} width={4} height={24} fill={green} />
            <Rect x={18} y={0} width={6} height={24} fill={white} />
          </Pattern>
        </Defs>
        <Rect x={0} y={0} width="100%" height={height} fill="url(#candyPattern)" />
      </Svg>
    </View>
  );
}

/**
 * Vector holly sprig ornament (2 evergreen leaves + 3 crimson berries).
 */
export function HollySprig({ size = 22 }: { size?: number }) {
  const { isDark } = useTheme();
  const leaf1 = isDark ? '#22C55E' : '#15803D';
  const leaf2 = isDark ? '#16A34A' : '#166534';
  const berry = isDark ? '#F87171' : '#DC2626';

  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Path
        d="M5 17 C7 10, 14 9, 17 15 C12 18, 8 20, 5 17 Z"
        fill={leaf1}
      />
      <Path
        d="M27 17 C25 10, 18 9, 15 15 C20 18, 24 20, 27 17 Z"
        fill={leaf2}
      />
      <Circle cx={13} cy={17} r={3.2} fill={berry} />
      <Circle cx={19} cy={17} r={3.2} fill={berry} />
      <Circle cx={16} cy={13} r={3.4} fill={berry} />
      <Circle cx={15} cy={12} r={0.9} fill="#FFFFFF" opacity={0.8} />
    </Svg>
  );
}

/**
 * Soft snow-drift trim along the top edge of a card or panel.
 */
export function SnowCapTrim({ style }: { style?: StyleProp<ViewStyle> }) {
  const { isDark } = useTheme();
  const snowColor = isDark ? 'rgba(224, 242, 254, 0.16)' : '#EAF4FF';

  return (
    <View style={[{ width: '100%', height: 10, overflow: 'hidden' }, style]} pointerEvents="none">
      <Svg width="100%" height={10} viewBox="0 0 320 10" preserveAspectRatio="none">
        <Path
          d="M0 0 L320 0 L320 5 Q295 10 270 5 Q245 0 220 6 Q190 10 160 5 Q130 0 100 6 Q70 10 40 5 Q20 1 0 6 Z"
          fill={snowColor}
        />
      </Svg>
    </View>
  );
}
