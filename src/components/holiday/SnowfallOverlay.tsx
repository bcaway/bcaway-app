import React, { useEffect, useMemo, useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Easing,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';

interface SnowfallOverlayProps {
  density?: 'light' | 'medium' | 'heavy';
}

interface FlakeConfig {
  id: number;
  xPercent: number;
  size: number;
  duration: number;
  delay: number;
  swayAmp: number;
  opacity: number;
  isIceBlue: boolean;
}

const USE_NATIVE = Platform.OS !== 'web';

function Snowflake({
  flake,
  screenWidth,
  screenHeight,
  isDark,
}: {
  flake: FlakeConfig;
  screenWidth: number;
  screenHeight: number;
  isDark: boolean;
}) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let mounted = true;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(flake.delay),
        Animated.timing(progress, {
          toValue: 1,
          duration: flake.duration,
          easing: Easing.linear,
          useNativeDriver: USE_NATIVE,
        }),
      ])
    );
    if (mounted) {
      anim.start();
    }
    return () => {
      mounted = false;
      anim.stop();
    };
  }, [flake.delay, flake.duration, progress]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-24, screenHeight + 24],
  });

  const translateX = progress.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: [0, flake.swayAmp, 0, -flake.swayAmp, 0],
  });

  const startX = (flake.xPercent / 100) * screenWidth;
  const color = flake.isIceBlue
    ? isDark
      ? '#BAE6FD'
      : '#93C5FD'
    : isDark
    ? '#FFFFFF'
    : '#DBEAFE';

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.flake,
        {
          left: startX,
          width: flake.size,
          height: flake.size,
          borderRadius: flake.size / 2,
          backgroundColor: color,
          opacity: isDark ? flake.opacity : Math.min(0.95, flake.opacity + 0.12),
          transform: [{ translateY }, { translateX }],
        },
      ]}
    />
  );
}

/**
 * Ambient falling snowfall layer. Always uses pointerEvents="none" so it
 * never blocks taps, scrolling, or form input.
 */
export function SnowfallOverlay({ density = 'medium' }: SnowfallOverlayProps) {
  const { width, height } = useWindowDimensions();
  const { isDark } = useTheme();

  const count = density === 'heavy' ? 28 : density === 'light' ? 12 : 20;

  const flakes = useMemo<FlakeConfig[]>(() => {
    const list: FlakeConfig[] = [];
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random spread so layout stays stable across renders
      const seed1 = ((i * 73 + 19) % 97) / 97;
      const seed2 = ((i * 41 + 7) % 89) / 89;
      const seed3 = ((i * 59 + 31) % 83) / 83;
      list.push({
        id: i,
        xPercent: 2 + seed1 * 96,
        size: 3.5 + seed2 * 5.5,
        duration: 6200 + Math.round(seed3 * 5200),
        delay: Math.round(seed1 * 3800),
        swayAmp: 8 + seed2 * 16,
        opacity: 0.35 + seed3 * 0.45,
        isIceBlue: i % 3 === 0,
      });
    }
    return list;
  }, [count]);

  return (
    <View style={[StyleSheet.absoluteFill, styles.container]} pointerEvents="none">
      {flakes.map(flake => (
        <Snowflake
          key={flake.id}
          flake={flake}
          screenWidth={width}
          screenHeight={Math.max(height, 700)}
          isDark={isDark}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    zIndex: 10,
  },
  flake: {
    position: 'absolute',
    top: 0,
  },
});
