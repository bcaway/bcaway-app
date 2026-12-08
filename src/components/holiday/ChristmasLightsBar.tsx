import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing, Platform } from 'react-native';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { useTheme } from '../../context/ThemeContext';

interface ChristmasLightsBarProps {
  compact?: boolean;
}

const BULBS = [
  { x: 24, y: 15, color: '#EF4444' }, // Red
  { x: 64, y: 20, color: '#22C55E' }, // Green
  { x: 104, y: 15, color: '#FBBF24' }, // Gold
  { x: 144, y: 20, color: '#38BDF8' }, // Frost Blue
  { x: 184, y: 15, color: '#EF4444' }, // Red
  { x: 224, y: 20, color: '#22C55E' }, // Green
  { x: 264, y: 15, color: '#FBBF24' }, // Gold
  { x: 304, y: 20, color: '#38BDF8' }, // Frost Blue
  { x: 344, y: 15, color: '#EF4444' }, // Red
  { x: 384, y: 20, color: '#22C55E' }, // Green
];

const USE_NATIVE = Platform.OS !== 'web';

/**
 * Draped string of twinkling Christmas fairy lights along the top edge.
 */
export function ChristmasLightsBar({ compact = false }: ChristmasLightsBarProps) {
  const { isDark } = useTheme();
  const twinkle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(twinkle, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(twinkle, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE,
        }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [twinkle]);

  const evenOpacity = twinkle.interpolate({
    inputRange: [0, 1],
    outputRange: [0.65, 1],
  });

  const oddOpacity = twinkle.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.6],
  });

  const wireColor = isDark ? '#2B4C3E' : '#3F6251';
  const height = compact ? 26 : 32;

  return (
    <View style={[styles.wrapper, { height }]} pointerEvents="none">
      <Svg
        width="100%"
        height={height}
        viewBox="0 0 408 32"
        preserveAspectRatio="none"
      >
        {/* Garland cord */}
        <Path
          d="M0 7 Q44 19 84 12 Q124 22 164 12 Q204 22 244 12 Q284 22 324 12 Q364 22 408 9"
          fill="none"
          stroke={wireColor}
          strokeWidth={2}
        />
        {BULBS.map((bulb, i) => (
          <React.Fragment key={i}>
            {/* Socket */}
            <Rect
              x={bulb.x - 2.5}
              y={bulb.y - 6}
              width={5}
              height={4}
              rx={1}
              fill={wireColor}
            />
            {/* Soft glow halo */}
            <Circle
              cx={bulb.x}
              cy={bulb.y + 3}
              r={isDark ? 9 : 7}
              fill={bulb.color}
              opacity={isDark ? 0.24 : 0.16}
            />
          </React.Fragment>
        ))}
      </Svg>

      {/* Animated twinkling bulb cores */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: evenOpacity }]}>
        <Svg width="100%" height={height} viewBox="0 0 408 32" preserveAspectRatio="none">
          {BULBS.filter((_, i) => i % 2 === 0).map((bulb, i) => (
            <React.Fragment key={i}>
              <Circle cx={bulb.x} cy={bulb.y + 3} r={4.5} fill={bulb.color} />
              <Circle cx={bulb.x - 1.2} cy={bulb.y + 1.5} r={1.3} fill="#FFFFFF" opacity={0.85} />
            </React.Fragment>
          ))}
        </Svg>
      </Animated.View>

      <Animated.View style={[StyleSheet.absoluteFill, { opacity: oddOpacity }]}>
        <Svg width="100%" height={height} viewBox="0 0 408 32" preserveAspectRatio="none">
          {BULBS.filter((_, i) => i % 2 === 1).map((bulb, i) => (
            <React.Fragment key={i}>
              <Circle cx={bulb.x} cy={bulb.y + 3} r={4.5} fill={bulb.color} />
              <Circle cx={bulb.x - 1.2} cy={bulb.y + 1.5} r={1.3} fill="#FFFFFF" opacity={0.85} />
            </React.Fragment>
          ))}
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    overflow: 'hidden',
  },
});
